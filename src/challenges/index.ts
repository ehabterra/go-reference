import type { RaceChallengeDef, Difficulty } from './types';
import { DIFFICULTY_ORDER } from './types';
import { CHALLENGES_AR } from '../i18n/challenges-ar';

import raceCounterLostUpdates from './race-counter-lost-updates';
import concurrentMapWrites from './concurrent-map-writes';
import goroutinePanicKillsProcess from './goroutine-panic-kills-process';
import waitgroupMissingDone from './waitgroup-missing-done';
import waitgroupAddInGoroutine from './waitgroup-add-in-goroutine';
import sharedCapturedVariable from './shared-captured-variable';
import mutexCopiedByValue from './mutex-copied-by-value';
import checkThenActCache from './check-then-act-cache';
import closeOfSharedChannel from './close-of-shared-channel';
import workerPoolJobsNeverClosed from './worker-pool-jobs-never-closed';
import lockOrderDeadlock from './lock-order-deadlock';
import goroutineLeakSearch from './goroutine-leak-search';
import contextIgnoredWorkerLeak from './context-ignored-worker-leak';
import fanInClosesTooEarly from './fan-in-closes-too-early';

// Registry for the challenge hub. Order within a tier is the order below;
// tiers themselves are ordered by DIFFICULTY_ORDER. Roughly: state first,
// then goroutine lifecycle, then channel ownership and shutdown.
// Fold the Arabic copy in beside the English.
//
// Hotspot notes and step titles/whys are positional, so a length mismatch would
// silently pair the wrong Arabic with the wrong line — that one corrupts the
// content, so it throws. The wider completeness checks live in
// `scripts/check-challenges.mjs`, deliberately outside the deploy build: a
// translation lint should never be able to take the site down.
function withArabic(c: RaceChallengeDef): RaceChallengeDef {
  const a = CHALLENGES_AR[c.id];
  if (!a) return c;

  if (a.hotspots.length !== c.hotspots.length || a.steps.length !== c.steps.length) {
    throw new Error(
      `Arabic copy for "${c.id}" is out of sync: ${a.hotspots.length}/${a.steps.length} ` +
        `translations for ${c.hotspots.length}/${c.steps.length} hotspots/steps.`
    );
  }

  return {
    ...c,
    nameAr: a.name,
    conceptAr: a.concept,
    blurbAr: a.blurb,
    briefAr: a.brief,
    observeAr: a.observe,
    hintAr: a.hint,
    ruleTitleAr: a.ruleTitle,
    ruleAr: a.rule,
    checklistAr: a.checklist,
    hotspots: c.hotspots.map((h, i) => ({ ...h, noteAr: a.hotspots[i] })),
    steps: c.steps.map((s, i) => ({ ...s, titleAr: a.steps[i].title, whyAr: a.steps[i].why })),
  };
}

const ALL: RaceChallengeDef[] = [
  // Beginner
  raceCounterLostUpdates,
  concurrentMapWrites,
  goroutinePanicKillsProcess,
  waitgroupMissingDone,
  // Intermediate
  waitgroupAddInGoroutine,
  sharedCapturedVariable,
  mutexCopiedByValue,
  checkThenActCache,
  closeOfSharedChannel,
  workerPoolJobsNeverClosed,
  // Advanced
  lockOrderDeadlock,
  goroutineLeakSearch,
  contextIgnoredWorkerLeak,
  fanInClosesTooEarly,
];

export const CHALLENGES: RaceChallengeDef[] = ALL.map(withArabic);

export function byDifficulty(): { difficulty: Difficulty; items: RaceChallengeDef[] }[] {
  return DIFFICULTY_ORDER.map((difficulty) => ({
    difficulty,
    items: CHALLENGES.filter((c) => c.difficulty === difficulty),
  })).filter((g) => g.items.length > 0);
}

export { DIFFICULTY_ORDER };
export type { RaceChallengeDef, Difficulty };
