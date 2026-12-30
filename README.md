<div align="center">

<img src="icon.png" alt="StrideMetry logo" width="96">

# StrideMetry

**Running trend analysis for people who train with a Garmin watch.**

[Features](#-features) · [Screenshots](#-screenshots) · [Quickstart](#-quickstart) · [Languages](#-translations) · [Contributing](CONTRIBUTING.md)

</div>

---

## 🚀 Overview

StrideMetry syncs your runs and daily health metrics from Garmin Connect, separates work laps from warm-up and recovery, and shows how you are really progressing. It is an installable web app (PWA) with no build step: plain ES modules, Supabase and a single serverless function.

## ✨ Features

- **Today**: recovery estimate, weekly volume, training load and form
- **Runs**: net pace, efficiency factor, cardiac drift, HR recovery and pace/HR trends
- **Calendar**: monthly view, yearly volume and streaks
- **Races**: history, personal records, predictions and training block comparison
- **Compare**: two periods, or several runs of the same category lap by lap
- **Run review**: lap roles, FIT chart, kilometre splits and time in zones
- **English and Italian**, selected from the browser language
- Light, dark and automatic themes; JSON export; account deletion

## 📸 Screenshots

### Mobile

<p align="center">
  <img src="docs/screenshots/mobile-today.svg" alt="Today view on mobile" width="30%">
  <img src="docs/screenshots/mobile-runs.svg" alt="Runs view on mobile" width="30%">
  <img src="docs/screenshots/mobile-races.svg" alt="Races view on mobile" width="30%">
</p>

### Desktop

<p align="center">
  <img src="docs/screenshots/desktop-today.svg" alt="Today view on desktop" width="48%">
  <img src="docs/screenshots/desktop-compare.svg" alt="Compare view on desktop" width="48%">
</p>

## 🧱 Tech stack

| Layer         | Technology                                                           |
| ------------- | -------------------------------------------------------------------- |
| Frontend      | HTML, CSS, JavaScript (ES modules), Chart.js                         |
| Data and auth | Supabase (Postgres, Auth, Row Level Security, Vault)                 |
| Backend       | Vercel serverless function (`api/garmin.js`), read-only Garmin proxy |
| Files         | Garmin FIT SDK, JSZip                                                |

Third-party libraries are loaded from esm.sh and declared in `js/core/vendor.js`.

## ⚡ Quickstart

### Prerequisites

- A [Supabase](https://supabase.com) project
- A [Vercel](https://vercel.com) account
- A Garmin Connect Personal API token
- Node.js 22+ (only for local development tools)

### 1. Clone

```bash
git clone https://github.com/<your-user>/<your-repo>.git
cd <your-repo>
```

### 2. Set up the database

Create these tables in the `public` schema:

| Table                     | Columns                                                                                                                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `categories`              | `id`, `user_id`, `name`, `color_hex`, `parent_id`, `sort_order`                                                                                                                                                    |
| `activities`              | `id`, `user_id`, `garmin_activity_id`, `date`, `start_time`, `title`, `sub_sport`, `total_distance_m`, `total_time_s`, `clean_metrics` (jsonb), `category_id`, `subtype_tag`, `notes`, `review_status`, `off_prep` |
| `activity_laps`           | `id`, `activity_id`, `user_id`, `lap_index`, `distance_m`, `duration_s`, `avg_pace_sec_km`, `avg_hr`, `max_hr`, `avg_cadence_spm`, `ascent_m`, `trigger`, `original_intensity`, `user_role`                        |
| `daily_metrics`           | `user_id`, `date`, `vo2_max`, `hrv_ms`, `sleep_h`, `sleep_score`, `resting_hr`, `daily_max_hr`, `daily_min_hr`, `stress_avg`, `calories`, `intensity_min`                                                          |
| `races`                   | `id`, `user_id` (default `auth.uid()`), `name`, `date`, `prep_start`, `distance_m`, `goal_time_s`, `gun_time_s`, `result_time_s`, `position`, `finishers`, `splits` (jsonb)                                        |
| `user_garmin_connections` | `user_id`, `connection_mode`, `encrypted_credentials`, `status`, `last_sync_at`                                                                                                                                    |

Required unique constraints: `activities (user_id, garmin_activity_id)`, `daily_metrics (user_id, date)`, `user_garmin_connections (user_id)`.

Enable Row Level Security on **every** table, with a policy limited to the owner:

```sql
alter table public.activities enable row level security;

create policy owner on public.activities
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
```

Database functions:

| Function                    | Purpose                                                                      | Who may execute     |
| --------------------------- | ---------------------------------------------------------------------------- | ------------------- |
| `save_garmin(mode, secret)` | Encrypts and stores the caller's Garmin key using the Vault secret `enc_key` | `authenticated`     |
| `get_garmin_key(uid)`       | Returns the decrypted key to the proxy                                       | `service_role` only |
| `delete_me()`               | Deletes the caller's account                                                 | `authenticated`     |

> **Security:** never grant `get_garmin_key` to `anon` or `authenticated`.

### 3. Configure

Set your project URL and **publishable** key in `js/config.js`. Both are meant to be public; data is protected by Row Level Security.

Add these environment variables in Vercel:

| Variable                    | Value                                             |
| --------------------------- | ------------------------------------------------- |
| `SUPABASE_URL`              | Your project URL                                  |
| `SUPABASE_SERVICE_ROLE_KEY` | The secret service role key. **Never commit it.** |

### 4. Run locally

```bash
npx vercel dev
```

A plain static server also works for the interface, but Garmin sync needs the `/api` function.

### 5. Deploy

Import the repository in Vercel (no framework, no build command). Then in Supabase set **Authentication → URL Configuration → Site URL**, create your user, and disable public sign-ups if the instance is private.

### 6. First sync

Open **Settings**, paste your Garmin Personal API token, create the default categories and press **Full history**.

## 🗂️ Project structure

```text
├── api/garmin.js        Serverless Garmin proxy
├── css/                 Theme, base, layout, components, per-view styles
├── js/
│   ├── core/            State, router, Supabase client, vendor imports
│   ├── data/            Loading and filtering
│   ├── domain/          Lap classification, metrics, training rules
│   ├── i18n/            Language detection and translations
│   ├── services/        Garmin sync, FIT parsing, persistence
│   ├── ui/ utils/       Shared components and helpers
│   └── views/           One module or folder per menu entry
├── scripts/             Development checks
├── index.html
├── manifest.json
└── sw.js                Service worker
```

## 🌍 Translations

Available in **English** and **Italian**. The app follows the browser language and falls back to English. To add one, see [Adding a language](CONTRIBUTING.md#-adding-a-language).

## 🔒 Privacy and security

Each user can only read and write their own rows. Garmin keys are encrypted server side. FIT details are read on demand and never stored. Please report vulnerabilities privately to the maintainer, not in a public issue.

## ⚠️ Disclaimer

StrideMetry is not affiliated with Garmin. Its estimates are not medical or coaching advice.
