create extension if not exists pgcrypto with schema extensions;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  color_hex text default '#2f5bea',
  sort_order integer default 0,
  parent_id uuid references public.categories (id) on delete cascade
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  garmin_activity_id text not null,
  date date not null,
  start_time timestamptz,
  title text,
  sub_sport text,
  category_id uuid references public.categories (id) on delete set null,
  subtype_tag text,
  review_status text default 'Da revisionare',
  total_distance_m real,
  total_time_s real,
  clean_metrics jsonb,
  notes text,
  off_prep boolean not null default false,
  unique (user_id, garmin_activity_id)
);

create table public.activity_laps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  activity_id uuid not null references public.activities (id) on delete cascade,
  lap_index integer,
  distance_m real,
  duration_s real,
  avg_pace_sec_km real,
  avg_hr real,
  max_hr real,
  avg_cadence_spm real,
  ascent_m real,
  trigger text,
  original_intensity text,
  user_role text
);

create table public.daily_metrics (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  vo2_max real,
  resting_hr real,
  daily_avg_hr real,
  daily_max_hr real,
  hrv_ms real,
  stress_avg real,
  sleep_score real,
  daily_min_hr real,
  steps real,
  calories real,
  intensity_min real,
  sleep_h real,
  primary key (user_id, date)
);

create table public.user_garmin_connections (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  connection_mode text,
  encrypted_credentials bytea,
  last_sync_at timestamptz,
  status text default 'Non collegato'
);

create table public.races (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  date date not null,
  distance_m real not null,
  goal_time_s real,
  result_time_s real,
  position integer,
  finishers integer,
  prep_start date,
  splits jsonb,
  gun_time_s real
);

alter table public.categories enable row level security;
alter table public.activities enable row level security;
alter table public.activity_laps enable row level security;
alter table public.daily_metrics enable row level security;
alter table public.user_garmin_connections enable row level security;
alter table public.races enable row level security;

create policy own on public.categories
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy own on public.activities
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (
      activities.category_id is null
      or exists (
        select 1
        from public.categories c
        where c.id = activities.category_id
          and c.user_id = auth.uid()
      )
    )
  );

create policy own on public.activity_laps
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.activities a
      where a.id = activity_laps.activity_id
        and a.user_id = auth.uid()
    )
  );

create policy own on public.daily_metrics
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy own on public.user_garmin_connections
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy own on public.races
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on
  public.categories,
  public.activities,
  public.activity_laps,
  public.daily_metrics,
  public.user_garmin_connections,
  public.races
from anon, authenticated;

grant select, insert, update, delete on
  public.categories,
  public.activities,
  public.activity_laps,
  public.daily_metrics,
  public.races
to authenticated;

grant select (user_id, connection_mode, last_sync_at, status)
  on public.user_garmin_connections to authenticated;

grant update (last_sync_at)
  on public.user_garmin_connections to authenticated;

grant all on
  public.categories,
  public.activities,
  public.activity_laps,
  public.daily_metrics,
  public.user_garmin_connections,
  public.races
to service_role;

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'base64'), 'enc_key')
where not exists (select 1 from vault.secrets where name = 'enc_key');

create function public.save_garmin(mode text, secret text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  insert into public.user_garmin_connections (user_id, connection_mode, encrypted_credentials, status)
  values (
    auth.uid(),
    mode,
    pgp_sym_encrypt(secret, (select decrypted_secret from vault.decrypted_secrets where name = 'enc_key')),
    'Collegato'
  )
  on conflict (user_id) do update
  set
    connection_mode = excluded.connection_mode,
    encrypted_credentials = excluded.encrypted_credentials,
    status = 'Collegato';
end
$$;

create function public.get_garmin_key(uid uuid)
returns text
language sql
security definer
set search_path = public, extensions
as $$
  select pgp_sym_decrypt(
    encrypted_credentials,
    (select decrypted_secret from vault.decrypted_secrets where name = 'enc_key')
  )
  from public.user_garmin_connections
  where user_id = uid
$$;

create function public.delete_me()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid()
$$;

revoke all on function public.save_garmin(text, text) from public, anon;
revoke all on function public.get_garmin_key(uuid) from public, anon, authenticated;
revoke all on function public.delete_me() from public, anon;

grant execute on function public.save_garmin(text, text) to authenticated;
grant execute on function public.get_garmin_key(uuid) to service_role;
grant execute on function public.delete_me() to authenticated;