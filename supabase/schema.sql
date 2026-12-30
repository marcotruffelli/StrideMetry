-- Esegui nello SQL Editor di Supabase
create extension if not exists pgcrypto;
create table categories(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,name text not null,color_hex text default '#2f5bea',is_quality_work bool default false,sort_order int default 0);
create table activities(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,garmin_activity_id text not null,date date not null,start_time timestamptz,title text,sub_sport text,category_id uuid references categories on delete set null,subtype_tag text,review_status text default 'Da revisionare',total_distance_m real,total_time_s real,clean_metrics jsonb,notes text,unique(user_id,garmin_activity_id));
create table activity_laps(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,activity_id uuid not null references activities on delete cascade,lap_index int,distance_m real,duration_s real,avg_pace_sec_km real,avg_hr real,max_hr real,avg_cadence_spm real,ascent_m real,trigger text,original_intensity text,user_role text);
create table daily_metrics(user_id uuid not null default auth.uid() references auth.users on delete cascade,date date not null,vo2_max real,resting_hr real,daily_avg_hr real,daily_max_hr real,hrv_ms real,stress_avg real,body_battery_max real,sleep_score real,primary key(user_id,date));
create table user_garmin_connections(user_id uuid primary key default auth.uid() references auth.users on delete cascade,connection_mode text,encrypted_credentials bytea,last_sync_at timestamptz,status text default 'Non collegato');
do $$ declare t text; begin foreach t in array array['categories','activities','activity_laps','daily_metrics','user_garmin_connections'] loop
execute format('alter table %I enable row level security',t);
execute format('create policy own on %I for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid())',t); end loop; end $$;
-- le credenziali cifrate non sono mai leggibili dal frontend
revoke select(encrypted_credentials) on user_garmin_connections from authenticated,anon;
-- Chiave: alter database postgres set app.enc_key='UNA-CHIAVE-LUNGA-SEGRETA';
create function save_garmin(mode text,secret text) returns void language plpgsql security definer set search_path=public,extensions as $$
begin insert into user_garmin_connections(user_id,connection_mode,encrypted_credentials,status) values(auth.uid(),mode,pgp_sym_encrypt(secret,current_setting('app.enc_key')),'Collegato')
on conflict(user_id) do update set connection_mode=excluded.connection_mode,encrypted_credentials=excluded.encrypted_credentials,status='Collegato'; end $$;
create function delete_me() returns void language sql security definer set search_path=auth as $$ delete from auth.users where id=auth.uid() $$;
-- v1.1: lettura chiave Garmin SOLO dalla Edge Function (service_role)
create function get_garmin_key(uid uuid) returns text language sql security definer set search_path=public,extensions as $$
select pgp_sym_decrypt(encrypted_credentials,current_setting('app.enc_key')) from user_garmin_connections where user_id=uid $$;
revoke all on function get_garmin_key(uuid) from public,anon,authenticated;
grant execute on function get_garmin_key(uuid) to service_role;