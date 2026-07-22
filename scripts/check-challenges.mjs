// Build-time guard: every challenge must have complete Arabic copy, the
// positional arrays must line up, and no Arabic may leak into anything the
// grader compares byte-for-byte against real Go output.
//
// The challenge modules are TypeScript with extensionless relative imports,
// which bare `node` cannot resolve, so bundle them with the esbuild binary
// that ships inside node_modules first, then import the result.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const esbuild = join(root, 'node_modules', '.bin', 'esbuild');
const dir = mkdtempSync(join(tmpdir(), 'chal-check-'));
const bundle = join(dir, 'challenges.mjs');

try {
  execFileSync(esbuild, [
    join(root, 'src/challenges/index.ts'),
    '--bundle', '--platform=node', '--format=esm', '--log-level=error',
    `--outfile=${bundle}`,
  ]);

  const { CHALLENGES } = await import(pathToFileURL(bundle).href);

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

    // Code is never translated: the verdict is compared byte-for-byte against
    // real playground output, and find/replace must still match the source.
    if (ARABIC.test(c.code) || ARABIC.test(c.solution) || ARABIC.test(c.expected)) {
      fail(c.id, 'Arabic found in code/solution/expected — those are never translated');
    }
    for (const s of c.steps) {
      if (ARABIC.test(s.find) || ARABIC.test(s.replace)) fail(c.id, 'Arabic in a step find/replace pattern');
    }
    // And the Arabic prose must actually be Arabic, not a copy of the English.
    if (c.nameAr && !ARABIC.test(c.nameAr)) fail(c.id, 'nameAr contains no Arabic');
  }

  if (bad) { console.error(`\n${bad} challenge i18n problem(s)\n`); process.exit(1); }
  console.log(`✓ ${CHALLENGES.length} challenges: Arabic copy complete, aligned, and kept out of the code`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
