// Reports missing and unused translation keys. Usage: node scripts/check-i18n.mjs
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../js/', import.meta.url);
const keys = new Set();

for (const file of readdirSync(root, { recursive: true })) {
  if (!file.endsWith('.js') || file.startsWith('i18n')) continue;
  const source = readFileSync(new URL(file.replaceAll('\\', '/'), root), 'utf8');
  for (const [, key] of source.matchAll(/(?<![\w$.])t\(\s*'((?:\\.|[^'\\])*)'/g)) {
    keys.add(key.replace(/\\(.)/g, '$1'));
  }
}

let failed = false;

for (const file of readdirSync(new URL('i18n/', root))) {
  if (file === 'index.js' || file === 'en.js') continue;
  const { messages } = (await import(new URL(`i18n/${file}`, root))).default;
  const missing = [...keys].filter((key) => !(key in messages));
  const unused = Object.keys(messages).filter((key) => !keys.has(key));
  console.log(`${file}: ${missing.length} missing, ${unused.length} unused`);
  missing.forEach((key) => console.log(`  missing: ${key}`));
  unused.forEach((key) => console.log(`  unused: ${key}`));
  failed ||= missing.length > 0;
}

process.exit(failed ? 1 : 0);
