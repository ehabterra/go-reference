import { useEffect, useMemo, useRef, useState } from 'react';
import { preLines } from '../../lib/pre-lines';
import EditorImport from 'react-simple-code-editor';
import { loadGo, highlightGo } from '../../lib/prism-go';
import { isSolved, markSolved } from '../../lib/challenge-store';
import { touchStreak } from '../../lib/streak-store';
import { pushState, chalItem, streakItem } from '../../lib/state-sync';
import type { RaceChallengeDef } from '../../challenges/types';
import { useLang, pick, pickList } from '../../lib/use-lang';
import { ui } from '../../i18n/challenge-ui';

// A concurrency challenge: the racy lines are marked in the editor, and a
// guided fix can be applied one step at a time, each step explaining itself.
//
// Grading concurrency needs three things plain output-matching can't do:
//
//  1. TRIALS, NOT ONE RUN. The Go Playground caches by exact source text, so
//     "run it again and watch it change" is impossible — an unchanged program
//     replays a cached result forever. So the program runs its own N trials
//     in-process and prints a verdict. The racy version then fails 100/100
//     instead of the ~60% a single run manages, which keeps a broken program
//     from being graded correct by luck.
//  2. VET AS A SIGNAL. /api/run already asks for `withVet` and returns
//     `vetErrors`; Challenge.tsx drops it. Vet catches a class of concurrency
//     misuse deterministically, so a vet complaint blocks a pass.
//  3. AN UNEDITABLE HARNESS. The verdict only means something if the reader
//     didn't weaken the test, so everything below the harness marker is
//     compared against the original and a pass is refused if it moved.

const Editor = ((EditorImport as any)?.default ?? EditorImport) as typeof EditorImport;

const editorStyle = { fontFamily: 'var(--font-mono)', fontSize: '.86rem', lineHeight: 1.55 };
const normalize = (s: string) => s.replace(/\r\n/g, '\n').trimEnd();
// Collapse whitespace so reindenting the harness isn't mistaken for editing it.
const canon = (s: string) => s.replace(/\s+/g, ' ').trim();

const HARNESS_MARK = '// ---- test harness: do not edit below this line ----';

// Generous ceiling: a 100-trial run is a few seconds, deadlock detection is
// faster still. This exists to bound a hung request, not to police slow ones.
const RUN_TIMEOUT_MS = 45_000;

type Props = RaceChallengeDef & { harnessMark?: string };

export default function RaceChallenge({
  id,
  title,
  brief,
  code,
  expected,
  observe,
  hotspots,
  steps,
  hint,
  ruleTitle,
  rule,
  checklist,
  briefAr,
  observeAr,
  hintAr,
  ruleTitleAr,
  ruleAr,
  checklistAr,
  harnessMark = HARNESS_MARK,
}: Props) {
  const lang = useLang();
  const t = ui(lang);
  const initial = code.trim() + '\n';
  const originalHarness = useMemo(() => {
    const i = initial.indexOf(harnessMark);
    return i === -1 ? null : canon(initial.slice(i));
  }, [initial, harnessMark]);

  const [src, setSrc] = useState(initial);
  const [out, setOut] = useState('');
  const [status, setStatus] = useState<'idle' | 'pass' | 'fail' | 'err'>('idle');
  const [running, setRunning] = useState(false);
  const [ran, setRan] = useState(false);
  const [applied, setApplied] = useState<number[]>([]);
  const [flash, setFlash] = useState<Set<number>>(new Set());
  const [showFix, setShowFix] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [solved, setSolved] = useState(false);
  const [mounted, setMounted] = useState(false);
  const flashTimer = useRef<number | undefined>(undefined);
  // A run is only allowed to write state if it is still the current one.
  // Reset and Apply change `src` under an in-flight request, and without this
  // the stale reply would overwrite the verdict — including calling
  // recordSolved() for code the reader is no longer looking at.
  const runId = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // Mount even if the grammar fails — highlightGo degrades to plain text.
    loadGo().then(() => setMounted(true)).catch(() => setMounted(true));
    if (isSolved(id)) setSolved(true);
    return () => {
      window.clearTimeout(flashTimer.current);
      abortRef.current?.abort();
    };
  }, [id]);

  // Hotspots describe the bug *as shipped*, so they'd go stale the moment the
  // code is synchronized: wrapping these lines in a lock leaves their text
  // unchanged, and leaving them red would claim a correct program is racy.
  // Drop the marking once a fix step lands or the trials pass; Reset restores it.
  const showHot = status !== 'pass' && applied.length === 0;
  const hotLines = useMemo(() => {
    const marks = new Map<number, string>();
    if (!showHot) return marks;
    const lines = src.split('\n');
    for (const h of hotspots) {
      const i = lines.findIndex((l, n) => l.includes(h.find) && !marks.has(n));
      if (i !== -1) marks.set(i, pick(lang, h.note, h.noteAr));
    }
    return marks;
  }, [src, hotspots, showHot, lang]);

  // Wrap whole lines in a marker span after Prism has tokenised them. Splitting
  // highlighted HTML on newlines is only safe while no token spans lines, so
  // fall back to plain highlighting if the line counts disagree.
  const highlight = useMemo(() => {
    return (input: string) => {
      const html = highlightGo(input);
      const htmlLines = html.split('\n');
      if (htmlLines.length !== input.split('\n').length) return html;
      return htmlLines
        .map((h, i) => {
          const cls = flash.has(i)
            ? 'dp-race__line dp-race__line--new'
            : hotLines.has(i)
              ? 'dp-race__line dp-race__line--hot'
              : '';
          return cls ? `<span class="${cls}">${h || ' '}</span>` : h;
        })
        .join('\n');
    };
  }, [hotLines, flash]);

  function recordSolved() {
    const rec = markSolved(id);
    const streak = touchStreak();
    pushState([chalItem(id, rec), streakItem(streak)]);
    setSolved(true);
  }

  async function post(body: string, signal: AbortSignal) {
    const res = await fetch('/api/run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: body }),
      signal,
    });
    return res.json();
  }

  // Abandon whatever is in flight: bump the token so its reply is ignored, drop
  // the connection, and re-enable Run. Without the re-enable, a request nobody
  // is waiting for any more would leave the button disabled until a reload.
  function abandonRun() {
    runId.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setRunning(false);
  }

  function flashLines(before: string, after: string) {
    // Mark the lines the step introduced, so the change is visible at a glance.
    const b = before.split('\n');
    const a = after.split('\n');
    let head = 0;
    while (head < b.length && head < a.length && b[head] === a[head]) head++;
    let tail = 0;
    while (tail < b.length - head && tail < a.length - head && b[b.length - 1 - tail] === a[a.length - 1 - tail]) tail++;
    const set = new Set<number>();
    for (let i = head; i < a.length - tail; i++) set.add(i);
    setFlash(set);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(new Set()), 2600);
  }

  function applyStep(i: number) {
    const step = steps[i];
    if (!src.includes(step.find)) return;
    abandonRun();
    const next = src.replace(step.find, step.replace);
    flashLines(src, next);
    setSrc(next);
    setApplied((a) => (a.includes(i) ? a : [...a, i]));
    setStatus('idle');
    setOut('');
  }

  async function check() {
    if (originalHarness && canon(src.slice(src.indexOf(harnessMark))) !== originalHarness) {
      setStatus('err');
      setOut(t.harnessEdited);
      return;
    }
    // Claim this run, and bound it: a hung compile would otherwise leave the
    // button disabled on "Compiling…" forever, with a reload the only way out.
    const myRun = ++runId.current;
    const controller = new AbortController();
    abortRef.current = controller;
    const timer = window.setTimeout(() => controller.abort(), RUN_TIMEOUT_MS);

    setRunning(true);
    setStatus('idle');
    setOut(t.compiling);
    try {
      const data = await post(src, controller.signal);
      if (myRun !== runId.current) return; // src moved on — this verdict is stale
      const vet = (data.vetErrors || '').trim();
      if (data.errors) {
        setStatus('err');
        setOut(data.errors);
      } else if (vet) {
        // Vet is deterministic where the race is not — never pass past it.
        setStatus('err');
        setOut(`${t.vetFlagged}\n\n${vet}`);
      } else if (normalize(data.output || '') === normalize(expected)) {
        setStatus('pass');
        setOut(normalize(data.output || ''));
        recordSolved();
      } else {
        setStatus('fail');
        setOut(data.output || t.noOutput);
        setShowFix(true); // struggling — offer the guided fix unprompted
      }
      setRan(true);
    } catch {
      if (myRun !== runId.current) return; // abandoned on purpose, not a failure
      setStatus('err');
      setOut(controller.signal.aborted ? t.timedOut : t.unreachable);
    } finally {
      window.clearTimeout(timer);
      // Only the current run owns the button; a stale one must not re-enable it.
      if (myRun === runId.current) {
        setRunning(false);
        abortRef.current = null;
      }
    }
  }

  function reset() {
    abandonRun();
    setSrc(initial);
    setStatus('idle');
    setOut('');
    setApplied([]);
    setFlash(new Set());
  }

  const notes = [...hotLines.entries()].sort((a, b) => a[0] - b[0]);
  const allApplied = applied.length === steps.length;

  return (
    <div className={`dp-pg dp-chal dp-race${solved ? ' is-solved' : ''}`}>
      <div className="dp-pg__bar">
        <span className="dp-pg__title">🏁 {title} — {t.titleSuffix}</span>
        <div className="dp-pg__actions">
          {solved && <span className="dp-chal__solved">{t.solved}</span>}
          {hint && (
            <button className="dp-btn dp-btn--sm dp-btn--ghost" onClick={() => setShowHint((s) => !s)}>
              {showHint ? t.hideHint : t.hint}
            </button>
          )}
          <button className="dp-btn dp-btn--sm dp-btn--ghost" onClick={reset}>{t.reset}</button>
          <button className="dp-btn dp-btn--sm dp-btn--primary" onClick={check} disabled={running}>
            {running ? t.running : ran ? t.runCheck : t.runTrials}
          </button>
        </div>
      </div>

      <p className="dp-chal__brief">{pick(lang, brief, briefAr)}</p>

      <div className="dp-chal__expected">
        <span>{t.passingVerdict}</span>
        <pre>{preLines(expected)}</pre>
      </div>

      {mounted ? (
        <Editor
          value={src}
          onValueChange={setSrc}
          highlight={highlight}
          padding={16}
          tabSize={4}
          insertSpaces={false}
          textareaId={`race-${id}`}
          className="dp-pg__editor language-go"
          textareaClassName="dp-pg__ta"
          preClassName="dp-pg__pre"
          style={editorStyle}
        />
      ) : (
        <pre
          className="dp-pg__editor dp-pg__pre language-go"
          style={{ ...editorStyle, margin: 0, padding: 16 }}
          suppressHydrationWarning
        >
          {preLines(src)}
        </pre>
      )}

      <p className="dp-race__editnote">{t.editOnly}</p>

      {notes.length > 0 && (
        <ul className="dp-race__notes">
          {notes.map(([line, note]) => (
            <li key={line}>
              <span className="dp-race__ln">{t.line} {line + 1}</span>
              {note}
            </li>
          ))}
        </ul>
      )}

      {showHint && hint && <div className="dp-chal__hint">💡 {pick(lang, hint, hintAr)}</div>}

      {out && status !== 'pass' && (
        <div className={`dp-pg__out ${status === 'err' ? 'dp-pg__out--err' : ''}`}>{out}</div>
      )}
      {status === 'fail' && ran && (
        <div className="dp-chal__nomatch">{applied.length ? t.moreToDo : pick(lang, observe, observeAr)}</div>
      )}

      {/* Guided fix — offered on request, and automatically after a failed run. */}
      <div className="dp-race__fix">
        {!showFix ? (
          <button className="dp-btn dp-btn--sm dp-btn--ghost" onClick={() => setShowFix(true)}>
            {t.showFix}
          </button>
        ) : (
          <>
            <div className="dp-race__fixhead">
              <strong>{t.guidedFix}</strong>
              <span>{t.guidedFixNote}</span>
            </div>
            <ol className="dp-race__steps">
              {steps.map((s, i) => {
                const done = applied.includes(i);
                const canApply = !done && src.includes(s.find);
                return (
                  <li key={i} className={`dp-race__step${done ? ' is-done' : ''}`}>
                    <div className="dp-race__steptop">
                      <span className="dp-race__num">{done ? '✓' : i + 1}</span>
                      <span className="dp-race__steptitle">
                        {pick(lang, s.title, s.titleAr)}
                        {s.decisive && <em className="dp-race__tag">{t.decisiveTag}</em>}
                      </span>
                      <button
                        className="dp-btn dp-btn--sm dp-btn--primary"
                        onClick={() => applyStep(i)}
                        disabled={!canApply}
                        title={
                          done
                            ? t.alreadyApplied
                            : canApply
                              ? t.applyThis
                              : t.doesNotMatch
                        }
                      >
                        {done ? t.applied : t.apply}
                      </button>
                    </div>
                    {done && <p className="dp-race__why">{pick(lang, s.why, s.whyAr)}</p>}
                  </li>
                );
              })}
            </ol>
            {allApplied && status !== 'pass' && (
              <p className="dp-race__runnow">{t.allApplied}</p>
            )}
          </>
        )}
      </div>

      {status === 'pass' && (
        <div className="dp-race__rule">
          <div className="dp-chal__pass">{t.passed}</div>
          <h4>{pick(lang, ruleTitle, ruleTitleAr)}</h4>
          <p>{pick(lang, rule, ruleAr)}</p>
          <ul>
            {pickList(lang, checklist, checklistAr).map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
