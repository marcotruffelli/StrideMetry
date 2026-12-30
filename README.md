<div align="center">

<img src="icon.png" alt="StrideMetry logo" width="110">

# StrideMetry

**Running trend analysis for athletes who train with a Garmin watch.**

*Sync runs and daily health metrics from Garmin Connect, isolate work laps from warm-up and recovery, and track real physiological progress — no build step required.*

<p> <a href="#-screenshots">Screenshots</a> • <a href="#-key-features">Features</a> • <a href="#-tech-stack">Tech Stack</a> • <a href="#-quickstart-self-hosting">Quickstart</a> • <a href="#-security--privacy">Security</a> • <a href="#-roadmap">Roadmap</a> • <a href="#-contributing">Contributing</a> • <a href="#-license">License</a> </p>

</div>

---

## Overview

**StrideMetry** is a lightweight, self-hostable Progressive Web App (PWA) built for runners who want deeper insights than standard activity summaries. It connects to Garmin Connect via a read-only serverless proxy, separates structured workout laps from warm-ups and recoveries, and visualizes long-term trends in pace, heart rate, efficiency, and recovery.

Because it uses plain **ES modules**, **Supabase**, and a **single Vercel serverless function**, there is no bundler, no framework lock-in, and no complex CI pipeline.

---

## Why StrideMetry?

I initially built this app purely for personal use. I wanted a dedicated tool to analyze my runs in detail using the metrics I actually cared about — something Garmin Connect didn't fully offer. Now I can break down every single lap, both individually and over the long term.

As soon as the official Garmin API was released, I started coding right away. Along the way, I also integrated a more insightful analysis of daily health and recovery metrics compared to the standard Garmin view. My hope is that this project will help me become not only a better runner, but a better developer as well.

---

## 📸 Screenshots

### Mobile

<p align="center"> <img src="docs/screenshots/mobile1.jpeg" alt="Today view on mobile" width="30%"> <img src="docs/screenshots/mobile2.jpeg" alt="Runs view on mobile" width="30%"> <img src="docs/screenshots/mobile3.jpeg" alt="Races view on mobile" width="30%"> </p>

### Desktop

<p align="center"> <img src="docs/screenshots/desktop1.png" alt="Today view on desktop" width="48%"> <img src="docs/screenshots/desktop2.png" alt="Compare view on desktop" width="48%"> <br> <img src="docs/screenshots/desktop3.png" alt="Run analysis view on desktop" width="48%"> <img src="docs/screenshots/desktop4.png" alt="Progress view on desktop" width="48%"> </p>

---

## ✨ Key Features

* **Today Dashboard** — At-a-glance recovery estimate, weekly volume, training load, and current form.
* **Run Analysis** — Net pace (excluding warm-up/recovery), efficiency factor (EF), VO2max, cardiac drift, HR recovery, and long-term pace/HR trends.
* **Interactive Run Review** — Assign lap roles, inspect FIT charts on demand, review kilometre splits, and analyze time in heart-rate zones.
* **Calendar & Streaks** — Monthly training grid, yearly volume totals, and consistency streaks.
* **Races & Predictions** — Race history, personal records (PRs), performance predictions, and training-block comparisons.
* **Compare View** — Compare two time periods side by side, or compare multiple runs of the same category lap by lap.
* **Installable PWA** — Add it to your mobile home screen directly from the browser for an app-like experience.
* **Multi-language (EN / IT)** — Automatically adapts to your browser language (English fallback).
* **Privacy Controls** — Light, dark, and auto themes; one-click JSON export; full account deletion (`delete_me()`).

---

## 🧱 Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JS (ES Modules), Chart.js |
| **Database & Auth** | Supabase (PostgreSQL, Auth, Row Level Security, Vault) |
| **Backend Proxy** | Vercel Serverless Function (`api/garmin.js`) — read-only Garmin proxy |
| **File Parsing** | Garmin FIT SDK, JSZip |
| **Hosting & PWA** | Vercel + Service Worker (`sw.js`) |

Third-party libraries are loaded via `esm.sh` and centralized in `js/core/vendor.js`.

---

## ⚡ Quickstart (Self-Hosting)

### Prerequisites

* A [Supabase](https://supabase.com) project
* A [Vercel](https://vercel.com) account
* A **Garmin Connect Personal API Key**
* Node.js 22+ *(optional, only for local dev checks)*

> **NOTE:** I used these services because they offer a free plan that is more than sufficient for one person's data — even for a lifetime. You are, however, free to use whichever services you prefer.

### 1. Clone the repository

```bash
git clone https://github.com/marcotruffelli/StrideMetry.git
cd StrideMetry
```

### 2. Set up the Supabase database

1. Open your Supabase project's **SQL Editor**.
2. Run the schema located in **`supabase/schema.sql`** to create all required tables (`categories`, `activities`, `activity_laps`, `daily_metrics`, `races`, `user_garmin_connections`), unique constraints, **Row Level Security (RLS)** policies, and RPC functions (`save_garmin`, `get_garmin_key`, `delete_me`).
3. Create a secret named `enc_key` in **Supabase Vault** (used by `save_garmin` to encrypt user Garmin credentials).

> **Security check:** Ensure `get_garmin_key` is executable **only** by `service_role` (never grant `execute` to `anon` or `authenticated`).

### 3. Configure Environment Variables

Update `js/config.js` with your Supabase Project URL and **publishable** (`anon`) key. Both are safe to expose in the browser because all tables are protected by RLS.

Add these variables in **Vercel → Project Settings → Environment Variables**:

| Variable | Description |
| :--- | :--- |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret service role key (**never commit this**) |

### 4. Run locally

```bash
npx vercel dev
```

*(A plain static server works for the UI, but Garmin syncing requires the `/api/garmin` serverless function.)*

### 5. Deploy to Vercel

1. Import the repository into Vercel (**Framework Preset**: *Other*, no build command).
2. In Supabase, go to **Authentication → URL Configuration** and set your Vercel **Site URL**.
3. Create your user account manually in Supabase Auth, then disable **Allow new users to sign up** if your instance is private.

### 6. First Sync

Open the app, go to **Settings**, paste your Garmin Personal API Key (stored encrypted via `save_garmin` with mode `personal_api_key`), create the default categories, and click **Full history**.

---

## 🗂️ Project Structure

```text
├── api/garmin.js         Read-only serverless Garmin proxy
├── css/                  Theme, layout, components, and per-view styles
├── docs/screenshots/     Mobile and desktop previews
├── js/
│   ├── core/             State, router, Supabase client, vendor imports
│   ├── data/             Data loading and filtering
│   ├── domain/           Lap classification, metrics, training rules
│   ├── i18n/             Language detection and translations (en, it)
│   ├── services/         Garmin sync, FIT parsing, persistence
│   ├── ui/ & utils/      Shared UI components and helpers
│   └── views/            One module/folder per app view
├── scripts/              Development checks (e.g. i18n validation)
├── supabase/schema.sql   Database schema, RLS policies, and RPC functions
├── index.html
├── manifest.json         PWA manifest
└── sw.js                 Service worker
```

---

## 🌍 Translations

StrideMetry supports **English** and **Italian** out of the box. The language is detected automatically from the browser, with English as the fallback.

To add a new language, see [Adding a language](CONTRIBUTING.md#-adding-a-language).

---

## 🔒 Security & Privacy

* **Strict Data Isolation:** Row Level Security (RLS) is enabled on all 6 tables so users can only access rows where `user_id = auth.uid()`.
* **Encrypted Credentials:** Garmin Personal API keys are never stored in plain text or in client code; they are encrypted server-side via Supabase Vault (`save_garmin`) and decrypted only by the backend proxy (`get_garmin_key`).
* **On-Demand FIT Parsing:** Raw FIT details are read when reviewing a run and are not permanently stored.
* **Vulnerability Reporting:** If you discover a security issue, please report it privately to the maintainer rather than opening a public issue.

---

## 🗺️ Roadmap

* \[ \] **UI/UX refresh** — Redesign the interface with a cleaner layout, improved mobile experience, and more engaging data visualizations.
* \[ \] **Deeper run analytics** — Expand per-lap and long-term performance metrics to provide even more actionable training insights.
* \[ \] **Multi-language support** — Extend localization beyond English and Italian to make the app accessible to more runners.
* \[ \] **Smart training load & shoe tracking** — Add automated mileage tracking for running shoes and weekly/monthly training load trends.
* \[ \] **Race & goal planner** — Build target race tracking with custom pace strategies and readiness countdowns.
* \[ \] **Integrated LLM coach** — Add an AI assistant to summarize runs, spot patterns, and suggest training adjustments using your data.
* \[ \] **Strength training integration** — Merge my private gym-tracking app into StrideMetry to track volume, RIR, and workload per muscle group alongside running.

---

## 🤝 Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a Pull Request.

* Keep pull requests focused and follow the existing no-build ES modules structure.
* If you modify or add UI text, update translations and run `node scripts/check-i18n.mjs`.
* If you use AI/LLM tools to assist with code or issues, please review and test all changes thoroughly before submitting.

---

## 📄 License

This project is licensed under the **Apache License 2.0** — see the [LICENSE](LICENSE) file for details.

---

## ⚠️ Disclaimer

StrideMetry is an independent open-source project and is **not affiliated with, endorsed by, or sponsored by Garmin**. Its training estimates and metrics are for informational purposes only and do not constitute medical or professional coaching advice.
