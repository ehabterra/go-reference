// Validates the Arabic challenge copy: complete, positionally aligned, and kept
// out of anything the grader compares byte-for-byte against real Go output.
//
// Deliberately NOT part of `pnpm build`. An earlier version was, and it broke a
// deploy by shelling out to an esbuild binary that only existed locally — a
// translation lint must never be able to take the site down. Run it directly,
// or from CI:  pnpm check:challenges
//
// Zero dependencies: Node strips the TypeScript, and ts-resolve-hook.mjs
// supplies the `.ts` extension the project's imports leave off.
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

register('./ts-resolve-hook.mjs', import.meta.url);

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { CHALLENGES } = await import(pathToFileURL(resolve(root, 'src/challenges/index.ts')).href);

const TEXT = ['name', 'concept', 'blurb', 'brief', 'observe', 'hint', 'ruleTitle', 'rule'];
const ARABIC = /[؀-ۿ]/;

// Every translated field must actually contain Arabic, so an English string
// pasted into an *Ar slot is caught rather than silently shipped.
//
// `concept` is deliberately excluded: it holds a single term, and the house
// style keeps Go terms in Latin script, so `conceptAr: 'WaitGroup'` is correct
// and identical to the English on purpose. Everywhere else, prose that is
// byte-identical to the English is an untranslated copy.
const MUST_BE_ARABIC = TEXT.filter((f) => f !== 'concept');

let bad = 0;
const fail = (id, msg) => { bad++; console.error(`  ✗ ${id}: ${msg}`); };

for (const c of CHALLENGES) {
  for (const f of TEXT) if (c[f] && !c[`${f}Ar`]) fail(c.id, `missing ${f}Ar`);

  if (c.checklist.length !== (c.checklistAr?.length ?? -1)) {
    fail(c.id, `checklistAr has ${c.checklistAr?.length ?? 0} of ${c.checklist.length} items`);
  }
  c.hotspots.forEach((h, i) => { if (!h.noteAr) fail(c.id, `hotspot ${i + 1} has no noteAr`); });
  c.steps.forEach((s, i) => {
    if (!s.titleAr) fail(c.id, `step ${i + 1} has no titleAr`);
    if (!s.whyAr) fail(c.id, `step ${i + 1} has no whyAr`);
  });

  // Code is never translated: `expected` is matched byte-for-byte against real
  // playground output, and `find` must still match the Go source.
  if (ARABIC.test(c.code) || ARABIC.test(c.solution) || ARABIC.test(c.expected)) {
    fail(c.id, 'Arabic found in code/solution/expected — those are never translated');
  }
  for (const s of c.steps) {
    if (ARABIC.test(s.find) || ARABIC.test(s.replace)) fail(c.id, 'Arabic in a step find/replace pattern');
  }
  // ...and the prose must actually be translated, not an English copy.
  for (const f of MUST_BE_ARABIC) {
    const ar = c[`${f}Ar`];
    if (!ar) continue;
    if (!ARABIC.test(ar)) fail(c.id, `${f}Ar contains no Arabic characters`);
    else if (ar === c[f]) fail(c.id, `${f}Ar is identical to the English`);
  }
  (c.checklistAr ?? []).forEach((v, i) => {
    if (!ARABIC.test(v)) fail(c.id, `checklistAr[${i}] contains no Arabic characters`);
  });
  c.hotspots.forEach((h, i) => {
    if (h.noteAr && !ARABIC.test(h.noteAr)) fail(c.id, `hotspot ${i + 1} noteAr contains no Arabic`);
  });
  c.steps.forEach((s, i) => {
    if (s.titleAr && !ARABIC.test(s.titleAr)) fail(c.id, `step ${i + 1} titleAr contains no Arabic`);
    if (s.whyAr && !ARABIC.test(s.whyAr)) fail(c.id, `step ${i + 1} whyAr contains no Arabic`);
  });
}

if (bad) {
  console.error(`\n${bad} challenge i18n problem(s)\n`);
  process.exit(1);
}
console.log(`✓ ${CHALLENGES.length} challenges: Arabic copy complete, aligned, and kept out of the code`);
