// Shared shape for concurrency challenges. Challenge source lives in .ts
// modules rather than inline in MDX: MDX dedents multi-line template literals
// passed as JSX attributes (it strips one indent level from every indented
// line), which silently mangles Go indentation.

/** A line to mark as part of the bug, matched by a unique substring. */
export interface Hotspot {
  /** Substring identifying the line. First matching line wins. */
  find: string;
  /** Why this line is part of the race — shown next to the marker. */
  note: string;
  /** Arabic. Go identifiers stay in Latin script. */
  noteAr?: string;
}

/** One applyable step of the guided fix. `find` must be unique in the source. */
export interface FixStep {
  title: string;
  /** What this step does and why it is the right move. */
  why: string;
  find: string;
  replace: string;
  /** Set on the step that actually removes the race, so the UI can say so. */
  decisive?: boolean;
  /** Arabic. `find`/`replace` are code and are never translated. */
  titleAr?: string;
  whyAr?: string;
}

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

/** Order challenges are presented in within a difficulty tier. */
export const DIFFICULTY_ORDER: Difficulty[] = ['Beginner', 'Intermediate', 'Advanced'];

export interface RaceChallengeDef {
  /** Unique across the site — used for the solved record. */
  id: string;
  title: string;
  /** Card heading in the challenge picker. */
  name: string;
  difficulty: Difficulty;
  /** One-line teaser for the picker card — the symptom, not the fix. */
  blurb: string;
  /** The concept this drills, shown as a tag. */
  concept: string;
  brief: string;
  /** Verdict line a correct fix must print. */
  expected: string;
  /** Shown after the first run, explaining what the failure means. */
  observe: string;
  hotspots: Hotspot[];
  steps: FixStep[];
  hint?: string;
  ruleTitle: string;
  rule: string;
  checklist: string[];
  code: string;
  solution: string;

  // Arabic copy. Prose only — the Go source in `code`/`solution` and the
  // `find`/`replace` patterns are code and stay exactly as they are.
  nameAr?: string;
  conceptAr?: string;
  blurbAr?: string;
  briefAr?: string;
  observeAr?: string;
  hintAr?: string;
  ruleTitleAr?: string;
  ruleAr?: string;
  checklistAr?: string[];
}
