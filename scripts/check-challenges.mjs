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
  if (c.nameAr && !ARABIC.test(c.nameAr)) fail(c.id, 'nameAr contains no Arabic characters');
}

if (bad) {
  console.error(`\n${bad} challenge i18n problem(s)\n`);
  process.exit(1);
}
console.log(`✓ ${CHALLENGES.length} challenges: Arabic copy complete, aligned, and kept out of the code`);
