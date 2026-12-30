// Language detection and translation helpers
import en from './en.js';
import it from './it.js';

// Register new languages here
const LOCALES = { en, it };
const FALLBACK = 'en';

const preferred = navigator.languages?.length ? navigator.languages : [navigator.language || FALLBACK];
const match = preferred.find((tag) => Object.hasOwn(LOCALES, tag.split('-')[0].toLowerCase()));

export const lang = match ? match.split('-')[0].toLowerCase() : FALLBACK;
// Full browser tag (e.g. en-US), used to format dates
export const locale = match || 'en-GB';

document.documentElement.lang = lang;

export const t = (key, values = {}) =>
  (LOCALES[lang].messages[key] ?? key).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);

// Values saved in the database (default categories, statuses)
export const dbText = (value) => LOCALES[lang].stored[value] ?? value;

// Imported runs are titled "Corsa YYYY-MM-DD"
export const runTitle = (title) => String(title ?? '').replace(/^Corsa (?=\d{4}-)/, `${t('Run')} `);

const day = (iso) => new Date(`${iso}T00:00`);

export const weekday = (iso, style) => day(iso).toLocaleDateString(locale, { weekday: style });

export const weekdayNames = () =>
  Array.from({ length: 7 }, (_, i) => {
    const name = weekday(`2024-01-0${i + 1}`, 'short');
    return name.charAt(0).toUpperCase() + name.slice(1);
  });

export const monthInitials = () =>
  Array.from({ length: 12 }, (_, i) => new Date(2024, i, 1).toLocaleDateString(locale, { month: 'narrow' }));
