// Extract the translatable prose blocks of built pages, ready for translation.
//
// Output per page is the src/i18n/content/<slug>.json shape — an ordered list
// of {en, ar} pairs — with `ar` carried over from the existing file wherever
// the English still matches, so a re-extraction after a content edit only
// leaves the genuinely new or changed blocks blank. Blocks are matched by their
// English text, never by position (see src/i18n/blocks.js).
//
// Needs a build first. Usage:
//   pnpm build && node scripts/extract-i18n.mjs [dist/client] [--write]
// Without --write it prints what would change and leaves the files alone;
// with --write it updates them in place, leaving `ar: ""` for anything new
// (which check-i18n.mjs will then report until it is translated).
import fs from 'node:fs';
import path from 'node:path';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import {
  BLOCK_SELECTOR,
  BLOCK_EXCLUDE_SELECTOR,
  BLOCK_EXCLUDE_CLASS,
  normalizeBlockText,
} from '../src/i18n/blocks.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const write = args.includes('--write');
const dist = resolve(root, args.find((a) => !a.startsWith('--')) ?? 'dist/client');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name === 'index.html') out.push(p);
  }
  return out;
}

/** The page's prose blocks, in document order — mirrors collectProseBlocks(). */
function pageBlocks(html) {
  const $ = cheerio.load(html);
  const body = $('.dp-article__body').first();
  if (!body.length) return null;
  const out = [];
  body.find(BLOCK_SELECTOR).each((_, el) => {
    const $el = $(el);
    if ($el.closest(BLOCK_EXCLUDE_SELECTOR).length) return;
    if ($el.hasClass(BLOCK_EXCLUDE_CLASS)) return;
    if (!$el.text().trim()) return;
    out.push(normalizeBlockText($el.text()));
  });
  return out;
}

let touched = 0;
let untranslated = 0;

for (const file of walk(dist)) {
  const html = fs.readFileSync(file, 'utf8');
  if (!html.includes('dp-article__body')) continue;
  const en = pageBlocks(html);
  if (!en?.length) continue;

  const slug = path.relative(dist, file).replace(/\/index\.html$/, '');
  const src = resolve(root, `src/i18n/content/${slug.split('/').pop()}.json`);

  const kept = new Map();
  if (fs.existsSync(src)) {
    try {
      for (const e of JSON.parse(fs.readFileSync(src, 'utf8'))) {
        if (e?.en && e?.ar) kept.set(normalizeBlockText(e.en), e.ar);
      }
    } catch { /* unreadable: treat as untranslated */ }
  }

  const pairs = en.map((text) => ({ en: text, ar: kept.get(text) ?? '' }));
  const blank = pairs.filter((p) => !p.ar);
  const dropped = [...kept.keys()].filter((t) => !en.includes(t));
  const next = JSON.stringify(pairs, null, 1) + '\n';
  const changed = !fs.existsSync(src) || fs.readFileSync(src, 'utf8') !== next;

  if (blank.length || dropped.length) {
    console.log(`${slug}: ${blank.length} to translate, ${dropped.length} no longer on the page`);
    for (const p of blank) console.log(`  + ${p.en.slice(0, 90)}`);
    for (const t of dropped) console.log(`  - ${t.slice(0, 90)}`);
  }
  untranslated += blank.length;
  if (changed) { touched++; if (write) fs.writeFileSync(src, next); }
}

console.log(
  write
    ? `wrote ${touched} file(s); ${untranslated} block(s) still need Arabic`
    : `${touched} file(s) would change; ${untranslated} block(s) need Arabic (re-run with --write)`,
);
