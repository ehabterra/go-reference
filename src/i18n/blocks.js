// What counts as a translatable prose block, and how a block is identified.
//
// Arabic page content used to be matched to the DOM by ordinal position: the
// nth block on the page took the nth string of src/i18n/content/<slug>.json.
// That made every translation downstream of an edit silently wrong — inserting
// a single paragraph re-pointed every later block at its neighbour's Arabic
// (issue #44: a quiz question rendered an answer option's translation).
//
// Blocks are now keyed by their English text, so a block carries its own
// identity: content can be added, removed or reordered and each translation
// still lands on the paragraph it was written for. A block whose English text
// changed just falls back to English until it is retranslated, and
// scripts/check-i18n.mjs fails the build when that happens.
//
// This module is the single definition shared by the build (PageLayout.astro),
// the browser runtime (scripts/ui.js, scripts/highlights.js) and the tooling
// (scripts/extract-i18n.mjs, scripts/check-i18n.mjs). Nothing here may use DOM
// or Node built-ins — it is imported by all three.

/** Elements that can hold translatable prose. */
export const BLOCK_SELECTOR = 'h2,h3,h4,p,li,.dp-opt';

/**
 * Containers whose text is not page content: code samples and diagrams, the
 * playground/grid chrome, the pager, tables (translated in place), and the
 * giscus comments section (static UI, translated via the data-i18n dictionary).
 */
export const BLOCK_EXCLUDE_SELECTOR = 'pre, .dp-mermaid, .dp-pg, .dp-grid, .dp-pager, table, .dp-comments';

/** Individually skipped: the card intent line is rendered from frontmatter. */
export const BLOCK_EXCLUDE_CLASS = 'dp-card__intent';

/** Collapse the incidental whitespace differences between source and DOM text. */
export function normalizeBlockText(text) {
  return String(text == null ? '' : text)
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** FNV-1a (32-bit), base36. Short enough to keep the shipped map small. */
export function blockKey(text) {
  const s = normalizeBlockText(text);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** The prose blocks under `root`, in document order. Browser only. */
export function collectProseBlocks(root) {
  if (!root) return [];
  return Array.from(root.querySelectorAll(BLOCK_SELECTOR)).filter(
    (el) =>
      !el.closest(BLOCK_EXCLUDE_SELECTOR) &&
      !el.classList.contains(BLOCK_EXCLUDE_CLASS) &&
      (el.textContent || '').trim().length > 0,
  );
}
