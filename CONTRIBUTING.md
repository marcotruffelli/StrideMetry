# Contributing to StrideMetry

Thank you for your interest in contributing to **StrideMetry**! Bug reports, feature ideas, translations, documentation improvements, and pull requests are all welcome.

By participating in this project, you agree to keep discussions respectful, constructive, and focused on improving the app for everyone.

---

## 🐛 Reporting Issues

Before opening a new issue, please search existing issues to avoid duplicates. When submitting a bug report, include:

* **Steps to reproduce** what you did
* **Expected vs. actual behavior**
* **Browser and device** (e.g., Chrome on Android, Safari on iOS, Firefox on desktop)
* **Console errors**, if any

> **Privacy & security:** Always remove personal or health data, API keys, and tokens from logs, exports, and screenshots. **Do not** report security vulnerabilities in public issues—contact the maintainer privately.

For larger features or architectural changes, please open an issue first to discuss the approach before writing code.

---

## 🛠️ Local Development Workflow

Follow the [Quickstart guide](README.md#-quickstart-self-hosting) to run StrideMetry against **your own** Supabase project. Never develop or test against someone else's data or production credentials.

1. **Fork** the repository and create a descriptive branch from `main`:
   * `feat/short-name` for new features
   * `fix/short-name` for bug fixes
   * `docs/short-name` for documentation
   * `i18n/lang-code` for translations
2. **Keep changes focused** — one logical change per pull request makes review much faster.
3. **Run local checks** before pushing:

   ```bash
   npx prettier --write .
   node scripts/check-i18n.mjs
   ```
4. **Open a Pull Request** targeting `main` with a clear summary of what changed and why.

---

## 📐 Code Guidelines

* **Formatting:** Prettier style (`.prettierrc`), 2 spaces, no tabs.
* **No build step:** Use plain ES modules. Add third-party imports only in `js/core/vendor.js`.
* **Separation of concerns:**
  * `js/views/` renders the UI
  * `js/domain/` holds calculations, lap classification, and training rules
  * `js/services/` handles network calls, FIT parsing, and persistence
* **Security:** Always escape user-supplied content with `esc()` before inserting it into HTML.
* **Internationalization:** Every visible UI string must go through `t()`.
* **Styling & responsiveness:** Use theme CSS variables for colors and test both **light/dark** themes across **mobile and desktop** widths.
* **Service Worker (`sw.js`):** Whenever you add, rename, or remove a file, update the asset list in `sw.js` and bump the cache version.
* **Comments:** Some legacy comments are in Italian; please write all new code comments in **English**.

---

## 🤖 AI / LLM Usage

You are welcome to use AI or LLM tools to assist with code, documentation, or issue drafting. However:

* **You are responsible** for every line you submit.
* Do not submit unreviewed, auto-generated PRs or walls of text without testing the actual app.
* Verify that generated code follows the repository's no-build ES modules structure and passes `node scripts/check-i18n.mjs`.

---

## 🌍 How Translations Work

* `js/i18n/index.js` selects the first supported language from `navigator.languages` (falling back to English).
* **English is the source language:** the English phrase itself is the key, so `t('Save race')` renders as-is in English.
* Other locale files map each English key to its translation. Any missing key falls back to English.
* Placeholders use curly braces: `t('Days updated: {n}', { n: rows.length })`.
* `stored` translates values persisted in the database (such as default category names and statuses). **Do not rename the stored database values**, as workout classification depends on them.

---

## ➕ Adding a Language

Example for adding French (`fr`):

1. Copy `js/i18n/it.js` to `js/i18n/fr.js`.

2. Translate the **values** in `messages`. Keep all keys and `{placeholders}` unchanged.

3. Fill `stored` using the keys in `js/i18n/en.js`, with French values.

4. Register the new locale in `js/i18n/index.js`:

   ```js
   import fr from './fr.js';
   
   const LOCALES = { en, it, fr };
   ```

5. Add `js/i18n/fr.js` to `sw.js` and bump the cache version.

6. Run `node scripts/check-i18n.mjs` and resolve any missing keys.

7. Set your browser language to French and inspect every view, especially on narrow mobile screens.

---

## ✅ Pull Request Checklist

Before requesting a review, make sure:

* \[ \] Code is formatted (`npx prettier --write .`)
* \[ \] Translation check passes (`node scripts/check-i18n.mjs`)
* \[ \] Tested on both **mobile** and **desktop** widths (light & dark themes)
* \[ \] `sw.js` asset list and cache version updated if files were added, renamed, or removed
* \[ \] Screenshots attached for any visual/UI changes (using non-personal data)
* \[ \] No API keys, JSON exports, FIT/ZIP files, or personal data committed

---

## 📄 License

By contributing to StrideMetry, you agree that your contributions will be licensed under the **Apache License 2.0**.