# Contributing to RunLab

Thanks for helping. Bug reports, ideas, translations and pull requests are all welcome.

## 🐛 Reporting issues

Include what you did, what you expected, what happened, your browser and device, and console errors. Remove personal or health data, keys and tokens from logs and screenshots. Report security problems privately to the maintainer.

For larger features, open an issue before writing code.

## 🛠️ Development

Follow the [Quickstart](README.md#-quickstart), using your own Supabase project. Never develop against someone else's data.

1. Fork and create a branch: `feat/short-name` or `fix/short-name`.
2. Make one focused change.
3. Run the checks below.
4. Open a pull request.

```bash
npx prettier --write .
node scripts/check-i18n.mjs
```

## 📐 Code guidelines

- Prettier style (`.prettierrc`), 2 spaces, no tabs.
- Plain ES modules, no build step. Add third-party imports only in `js/core/vendor.js`.
- Views render the UI; calculations belong in `js/domain/`, network and persistence in `js/services/`.
- Escape user content with `esc()` before inserting it in HTML.
- Every visible string goes through `t()`.
- Use theme variables for colours and test light, dark, mobile and desktop.
- When you add, rename or remove a file, update the list in `sw.js` and bump the cache version.
- Some code comments are in Italian; write new ones in English.

## 🌍 How translations work

- `js/i18n/index.js` picks the first supported language from `navigator.languages`.
- English is the source language: the English sentence is the key, so `t('Save race')` shows as is in English.
- Other locales map each key to a translation. A missing key falls back to English.
- Variables use braces: `t('Days updated: {n}', { n: rows.length })`.
- `stored` translates values saved in the database (default category names and statuses). Do not rename the stored values: classification depends on them.

## ➕ Adding a language

Example for French:

1. Copy `js/i18n/it.js` to `js/i18n/fr.js`.
2. Translate the **values** in `messages`. Keep keys and `{placeholders}` unchanged.
3. Fill `stored` using the keys in `js/i18n/en.js`, with French values.
4. Register it in `js/i18n/index.js`:

   ```js
   import fr from './fr.js';

   const LOCALES = { en, it, fr };
   ```

5. Add `js/i18n/fr.js` to `sw.js` and bump the cache version.
6. Run `node scripts/check-i18n.mjs`.
7. Set your browser language to French and check every view, especially narrow screens.

## ✅ Pull request checklist

- [ ] Code formatted
- [ ] Translation check passes
- [ ] Tested on mobile and desktop widths
- [ ] `sw.js` updated if files changed
- [ ] Screenshots attached for visual changes
- [ ] No keys, exports, FIT files or personal data committed
