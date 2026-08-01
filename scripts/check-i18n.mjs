// Validates the Arabic page content in src/i18n/content/<slug>.json against the
// blocks that actually exist on each built page.
//
// This is the guard for issue #44. Translations used to be matched to the page
// by ordinal position, so adding one paragraph mid-article silently re-pointed
// every later translation at its neighbour's text — a quiz question rendered an
// answer option's Arabic, and nothing anywhere failed. Blocks are now keyed by
// their English text (src/i18n/blocks.js), which makes that class of bug
// impossible; this check closes the remaining gap by making the *coverage*
// visible: a block whose English changed loses its translation and falls back
// to English, which is safe but silent unless something says so.
//
// Needs a build first — it reads dist/client. Deliberately NOT part of
// `pnpm build`, for the same reason check-challenges.mjs isn't: a translation
// lint must never be able to take the site down. Run it directly, or from CI:
//   pnpm build && pnpm check:i18n
import fs from 'node:fs';
import path from 'node:path';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import {
  BLOCK_SELECTOR,
  BLOCK_EXCLUDE_SELECTOR,
  BLOCK_EXCLUDE_CLASS,
  blockKey,
  normalizeBlockText,
} from '../src/i18n/blocks.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist/client');

// Arabic that is byte-identical to its English is usually deliberate: the house
// style keeps Go identifiers, pattern names and shell invocations in Latin
// script, so `"Singleton"`, `"nil"` and `"go build --static"` are correct as-is.
// Past sentence length that stops being plausible — nobody carries a paragraph
// over on purpose — so a copy that long is an English string parked in an `ar`
// slot. Deliberately coarse: this check exists for coverage (issue #44), and a
// stricter script test would only fire on the mixed-script prose the site is
// written in.
const COPIED_PROSE_CHARS = 120;

if (!fs.existsSync(dist)) {
  console.error(`✗ ${path.relative(root, dist)} not found — run \`pnpm build\` first`);
  process.exit(1);
}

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

const clip = (s, n = 72) => (s.length > n ? s.slice(0, n) + '…' : s);

/** An Arabic entry's rendered text, for comparison against the English. */
const plainText = (html) => normalizeBlockText(cheerio.load(`<div>${html}</div>`)('div').text());

let bad = 0;
let pages = 0;
let blocks = 0;
const fail = (slug, msg) => { bad++; console.error(`  ✗ ${slug}: ${msg}`); };

for (const file of walk(dist)) {
  const html = fs.readFileSync(file, 'utf8');
  if (!html.includes('dp-content-ar')) continue;

  const slug = path.relative(dist, file).replace(/\/index\.html$/, '');
  const name = slug.split('/').pop();
  const src = resolve(root, `src/i18n/content/${name}.json`);
  if (!fs.existsSync(src)) continue; // page has no Arabic yet — not this check's business

  let entries;
  try {
    entries = JSON.parse(fs.readFileSync(src, 'utf8'));
  } catch (e) {
    fail(slug, `${name}.json is not valid JSON: ${e.message}`);
    continue;
  }
  if (!Array.isArray(entries)) {
    fail(slug, `${name}.json must be an array of {en, ar} — found ${typeof entries}. See src/i18n/blocks.js`);
    continue;
  }

  const onPage = pageBlocks(html);
  if (!onPage) continue;
  pages++;
  blocks += onPage.length;

  // Shape, and the two ways a key can be ambiguous.
  const byKey = new Map();
  for (const [i, e] of entries.entries()) {
    if (!e || typeof e.en !== 'string' || typeof e.ar !== 'string') {
      fail(slug, `entry ${i} is not {en, ar}`);
      continue;
    }
    if (!e.en.trim()) { fail(slug, `entry ${i} has an empty "en"`); continue; }
    if (!e.ar.trim()) { fail(slug, `entry ${i} has an empty "ar": ${clip(e.en)}`); continue; }
    if (e.en.length > COPIED_PROSE_CHARS && plainText(e.ar) === e.en) {
      fail(slug, `entry ${i} "ar" is a copy of the English: ${clip(e.en)}`);
    }
    if (e.en !== normalizeBlockText(e.en)) fail(slug, `entry ${i} "en" is not normalized — rerun the extractor: ${clip(e.en)}`);

    const key = blockKey(e.en);
    const prev = byKey.get(key);
    if (prev && prev.en !== e.en) fail(slug, `hash collision between "${clip(prev.en, 40)}" and "${clip(e.en, 40)}" — reword one`);
    else if (prev && prev.ar !== e.ar) fail(slug, `"${clip(e.en)}" appears twice with different Arabic — the page can only show one, so make them identical`);
    byKey.set(key, e);
  }

  // Coverage both ways. An untranslated block renders English; a stale entry is
  // Arabic that no longer has a home and will never be shown again.
  const pageKeys = new Set(onPage.map(blockKey));
  const missing = onPage.filter((t) => !byKey.has(blockKey(t)));
  const stale = entries.filter((e) => e?.en && !pageKeys.has(blockKey(e.en)));

  for (const t of missing) fail(slug, `no translation for: ${clip(t)}`);
  for (const e of stale) fail(slug, `translation no longer matches any block (English text changed?): ${clip(e.en)}`);
}

if (bad) {
  console.error(`\n${bad} page i18n problem(s) across ${pages} pages`);
  console.error('Each entry in src/i18n/content/<slug>.json pairs a block\'s English text with its Arabic;');
  console.error('when the English changes, update the "en" side and retranslate.\n');
  process.exit(1);
}
console.log(`✓ ${pages} pages, ${blocks} blocks: every block has Arabic, and every translation has a block`);
