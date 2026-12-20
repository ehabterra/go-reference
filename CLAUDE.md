# CLAUDE.md — working rules for this repo

Operational guide for an agent editing **The Go Reference**. It documents the
conventions the codebase already follows so you don't have to reverse-engineer
them. `CONTRIBUTING.md` is the human-facing summary; `BLUEPRINT.md` is the
architecture spec. **This file wins on day-to-day authoring detail.**

Read the section you need, then look at the named reference page before writing.

---

## 1. Commands

```bash
pnpm install
pnpm dev              # http://localhost:4321
pnpm build            # astro build + search index  → dist/client
pnpm check:challenges # Arabic challenge copy: complete, aligned, no English left in
pnpm check:i18n       # Arabic page content: every block translated, no orphans (needs pnpm build first)
```

CI runs `pnpm build`, then both checks. Neither check is part of `build` — a
translation lint must never be able to break the deploy (see PR #41). Run them
yourself before opening a PR.

Prerendered HTML lands in **`dist/client/`**, not `dist/`. `.vercel/output/` is a
stale artifact — ignore it.

---

## 2. Repo map (authoring-relevant)

| Path | What |
|---|---|
| `src/content/<track>/<id>.mdx` | One page = one file. `id` is the filename without extension. |
| `src/content.config.ts` | Frontmatter schema (`refSchema`) + one collection per track. |
| `src/lib/consts.ts` | Category lists per track (`DSA_CATEGORIES`, …) + site metadata. |
| `src/components/` | `Callout`, `Mermaid`, `Tradeoffs`, `QuizBlock`, `Related`, `Pager`, … |
| `src/components/islands/` | React islands: `Playground`, `Challenge`, `RaceChallenge`, … |
| `src/i18n/ar.json` | UI strings, keyed (`nav.*`, `dsa.*`, `ui.*`). |
| `src/i18n/content/<id>.json` | Per-page Arabic, `[{en, ar}]` pairs. |
| `src/i18n/blocks.js` | **Single definition** of what a translatable block is + its key. |
| `src/i18n/challenges-ar.ts` | Arabic for the concurrency-challenge hub. |
| `src/challenges/` | Registry for the `/concurrency/challenges/` hub only. |
| `books/` | Source PDFs used as research input. Never shipped, never linked. |

> **`src/i18n/content/` is a flat namespace.** The translation file is
> `<page-id>.json` with no track prefix, so **page ids must be unique across all
> tracks**. `dsa/graphs.mdx` and `web/graphs.mdx` would collide silently.

---

## 3. Frontmatter

Schema: `src/content.config.ts`. Required: `title`, `category`, `order`,
`difficulty`, `intent`.

```yaml
---
title: "Graphs: BFS & DFS"        # shown in nav, cards, <title>
category: trees-graphs            # MUST be a key in the track's list in consts.ts
kind: topic                       # topic | guide | pattern  (patterns track uses `pattern`)
order: 10                         # sort within the track; fractional is fine (10.5)
difficulty: "Intermediate"        # Start here | Beginner | Intermediate | Advanced | Reference
status: ready                     # ready | stub — `stub` renders a DraftScaffold placeholder
intent: "One sentence, ~15–25 words, no trailing period style varies — the card blurb and meta description."
related:                          # ids in the SAME collection; renders the Related cards
  - binary-trees
  - stacks-and-queues
when_use:                         # optional; both lists render the Trade-offs block
  - "…"
when_avoid:
  - "…"
quiz:                             # see §5
  - q: "…"
    options: [...]
    explain: "…"
---
```

Rules that bite:

- **`category` must already exist** in the track's list in `src/lib/consts.ts`
  *and* in the `category` enum in `src/content.config.ts`. Adding a new category
  means editing both, plus a `data-i18n` string for its title.
- **`order` is the reading order** and drives the Pager ("Previous / Next").
  Inserting **one** page between two others: use a fraction (`10.5`) and touch
  nothing else. Inserting a **run** of pages: renumber the tail of the track to
  keep integers, rather than stacking up `10.6, 10.7, 10.75, 10.8, …`. Renumbering
  is safe — `order` is build-time metadata only, nothing persists it, and progress
  and highlights key off slugs — but keep the *relative* order of existing pages
  identical, or you must also rewrite the `Next:` line at the foot of each page
  whose successor changed.
- **`related` entries are collection ids.** A typo silently renders nothing.
- `status: stub` replaces the body with a scaffold — only for deliberate placeholders.
- `aka` is used on pattern pages for alternative names. `nutshell`, `source`,
  `playground`, `gof` exist in the schema; only `gof` (Gang-of-Four flag) is used,
  on the patterns track.

---

## 4. Page body: the house rhythm

Every finished page follows the same shape. **Reference page: `src/content/dsa/graphs.mdx`.**
Deviating makes a page feel foreign — match it.

````mdx
import Callout from '../../components/Callout.astro';
import Mermaid from '../../components/Mermaid.astro';
import Playground from '../../components/islands/Playground.tsx';

<Callout type="analogy" title="🗺️ Analogy">
A concrete, non-technical image that carries the whole mental model. **Bold** the
terms the analogy maps onto.
</Callout>

## First concept

Prose that defines terms, then shows. Bold a term the first time it's defined.

<Mermaid code={String.raw`graph LR
  0 --- 1`} />

```go
// short, non-runnable illustration
```

## Second concept

<Playground client:visible title="bfs.go" code={String.raw`package main
…`} />

<Callout type="gotcha" title="⚠️ The thing that catches people out">
The subtle failure, and what to do instead.
</Callout>

## 🐞 Fix the bug            ← optional but strongly encouraged

One paragraph framing the bug, ending: `Edit until **Run & check** matches.`

<Challenge client:visible id="unique-id" … />

## See also

- [union-find](/dsa/union-find/) — one clause on why you'd go there.
- [heaps](/dsa/heaps/) — …

Next: connectivity without traversal — [union-find](/dsa/union-find/).
````

Conventions inside that shape:

- **Headings start at `##`.** The `<h1>` comes from `title`. Only `h2`/`h3`/`h4`
  become translatable blocks and TOC entries.
- **Analogy Callout is first**, before any prose, on every topic page.
- **"See also" is a `##` section of links with an em-dash clause**, then a final
  single-line `Next: …` paragraph pointing at the next page by `order`. Both are
  plain Markdown, not components.
- Internal links are absolute with a trailing slash: `/dsa/union-find/`.
- Prefer a runnable example over a paragraph. Show, then tell.
- Go-first: idiomatic Go, not another language transliterated.

---

## 5. Components

All imports are relative from `src/content/<track>/`, i.e. `../../components/…`.

### `<Callout type title>`

`type`: `analogy` | `gotcha` | `tip` | `go` | `problem` | `intent`.
Title carries an emoji by convention (`🗺️ Analogy`, `⚠️ …`, `💡 …`).

### `<Mermaid code={String.raw`…`} />`

Server-rendered into `.dp-mermaid`, hydrated lazily. **Excluded from translation**
— don't put prose that needs translating inside a diagram.

### `<Playground client:visible title="x.go" code={String.raw`…`} predict />`

Runnable via the Go Playground proxy (`src/pages/api/run.ts`).

- `client:visible` is **required** — it's a React island.
- Wrap code in `` String.raw`…` `` so `\n`, `\t` and backslashes survive MDX.
- **Indent Go with tabs**, gofmt style.
- The code must be a complete, compiling `package main` with a `func main()`.
- Sort map/adjacency iteration before printing — Go map order is random and a
  reader running it twice must see the same output.
- `predict` turns on predict-the-output mode (ask before reveal). Use it where the
  answer is surprising.

### `<Challenge client:visible id … />`

Inline "Fix the bug": broken Go the reader repairs until output matches.

```mdx
<Challenge client:visible id="maps-nil-write" title="nil-map.go"
  brief="What's wrong and what to aim for."
  expected="13"
  hint="A nudge toward the mechanism, not the fix."
  code={String.raw`…broken…`}
  solution={String.raw`…fixed…`} />
```

- **`id` must be unique across the whole site** — it's the solved-state record key.
  Prefix with the page: `slices-append-alias`, `maps-nil-write`.
- `expected` must equal the fixed program's stdout **exactly** (trailing newline
  trimmed). Verify by running the solution in a Playground first.
- This is *not* the `/concurrency/challenges/` hub. That hub has its own registry
  in `src/challenges/` with graded 100×-run semantics and Arabic in
  `src/i18n/challenges-ar.ts`; adding to it is a different job (see §8).

### Automatic components

`Tradeoffs` (from `when_use`/`when_avoid`), `Related` (from `related`),
`QuizBlock` (from `quiz`), `Pager` (from `order`) and `Comments` are rendered by
`PageLayout.astro`. Never add them to MDX by hand.

---

## 6. Quizzes

In frontmatter. 4–5 questions per page, **4 options each**, `explain` on every one.

```yaml
quiz:
  - q: "On an unweighted graph, what does BFS from a start vertex compute?"
    options:
      - text: "The shortest path in number of hops to every reachable vertex"
        correct: true          # ← the correct option goes FIRST in source
      - text: "The shortest path by edge weight"
        correct: false
      …
    explain: "Why the right answer is right AND why the tempting wrong one is wrong."
```

- **Author the correct option first.** `initQuizShuffle()` in `src/scripts/ui.js`
  randomizes option order at runtime, so source order is purely for authoring.
- Exactly one `correct: true`.
- Distractors must be *plausible* — a wrong answer someone could actually hold.
  Joke options waste the question.
- `explain` teaches; it doesn't just restate the answer.
- Question text may use backticks for code (`` `append` ``); options are plain text.

---

## 7. Translation (Arabic) — read this before touching `src/i18n/`

### 7.1 How it works

Every page ships a map of **content hash → Arabic**. At runtime `initLang()`
collects the page's prose blocks, hashes each block's *English text*, and swaps in
the Arabic. **Nothing is matched by position.**

This matters: translations used to be a positional array, so inserting one
paragraph silently shifted every later translation onto its neighbour (issue #44 —
a quiz question rendered an answer option's Arabic). Content-keying makes that
impossible. A block whose English changed simply loses its match and renders in
English until retranslated, and `pnpm check:i18n` reports it.

Definitions live in **`src/i18n/blocks.js`** — selector, exclusions, normalization
and the hash. The build (`PageLayout.astro`), the runtime (`ui.js`,
`highlights.js`) and the tooling all import it. **Never fork that logic.**

A **block** is `h2, h3, h4, p, li, .dp-opt` inside `.dp-article__body`, excluding
anything inside `pre, .dp-mermaid, .dp-pg, .dp-grid, .dp-pager, table, .dp-comments`
and any `.dp-card__intent`. So: headings, paragraphs, list items, quiz prompts,
quiz options and quiz explanations — **not** code, diagrams, or the comments section.

### 7.2 File format

`src/i18n/content/<page-id>.json` — an ordered array of pairs:

```json
[
 {
  "en": "A graph is a set of vertices (V) joined by edges (E).",
  "ar": "الـ graph مجموعة من الرؤوس (V) تصل بينها حواف (E)."
 }
]
```

- **`en` is generated, never hand-written.** It is the block's normalized visible
  text (entities decoded, whitespace collapsed). Retyping it breaks the hash.
- **`ar` is HTML** — it replaces the block's `innerHTML`. Mirror the English
  markup: keep `<code>`, `<strong>`, `<em>`, and `<a href>` with the *same* targets.
- Array order is for human readability only; it has no runtime meaning.

### 7.3 Workflow for a new or edited page

```bash
pnpm build
node scripts/extract-i18n.mjs            # dry run: what's new/changed
node scripts/extract-i18n.mjs --write    # writes pairs, ar:"" for anything new
#  … fill in every empty "ar" …
pnpm build && pnpm check:i18n            # must print ✓
```

The extractor carries existing Arabic forward by matching English, so re-running
it after a content edit only blanks the blocks that genuinely changed.

**If you change an English sentence on a translated page, you own its Arabic.**
`check:i18n` will fail the PR otherwise.

### 7.4 Arabic style rules

The house style keeps Go vocabulary in Latin script and writes Arabic around it.

1. **Go identifiers, types, package names, pattern names and CLI invocations stay
   in Latin** — `goroutine`, `nil`, `sync.Mutex`, `Singleton`, `go build --static`.
   Do not transliterate them.
   **Programming concepts stay in Latin too**, not only identifiers: compile /
   compiler, interface, pointer, slice, map, struct, channel, mutex / lock,
   stack, heap, queue (priority / message / run queue), thread, data race /
   race, deadlock, hash / hashing, array, cache, package, module, method,
   receiver (value / pointer receiver), scheduler / scheduling, runtime,
   garbage collector, closure, generics. Write `الـ interface`, `الـ compiler`,
   `ينجح الـ compile` / `يفشل فيه الـ compile` — never `واجهة`, `مُصرِّف`,
   `يُصرَّف`, `قفل`, `مؤشّر`, `حزمة`, `وقت التشغيل`. Keep the component and
   the phase apart: *the runtime* is `الـ runtime`, while *at runtime* is
   `وقت الـ runtime`, matching `وقت الـ compile`. When you swap a term, fix
   agreement too: `package`, `heap`, `channel`, `interface` and `API` are
   masculine, so `الـ heap ليس…` and `يوجد الـ package ‏sync`. Everyday words stay Arabic:
   function `دالة`, type `نوع`, error `خطأ`, variable `متغيّر`, request `طلب`,
   server `خادم`, test `اختبار`, tree `شجرة`. Figurative uses stay Arabic too
   (`خريطة من صفحة واحدة` is a one-page overview, not a Go map).
2. **Never attach Arabic morphology to a Latin-script word.** `goroutineان`,
   `fieldsه`, `Pها`, `Loadت` are not words in either language. Carry number and
   possession in Arabic words *around* the term:

   | ✗ Wrong | ✓ Right |
   |---|---|
   | `goroutineان` / `goroutineين` | `اثنتان من الـ goroutines` / `اثنتين من الـ goroutines` |
   | `mutexين` | `اثنين من الـ mutexes` |
   | `fieldsه` / `fieldsها` | `الـ fields الخاصة به` / `الخاصة بها` |
   | `Pها` / `Mه` | `الـ P الخاص بها` / `الـ M التابع له` |
   | `Loadت` | `استخدمت Load` |

   Watch for a bidi mark (U+200F) hiding between the word and the suffix —
   `function‏تان` looks fine and is the same error.
3. **Definite article is `الـ ` + space** before a Latin term: `الـ slice`.
4. **Gender follows the term's established gender in this content**: `goroutine`,
   `slice`, `map`, `function`, `method`, `closure`, `array` are feminine
   (`اثنتان`, `تقرأ`, `كلتاهما`); `mutex`, `lock`, `struct`, `package`, `module`,
   `interface`, `channel`, `pointer`, `compiler`, `scheduler`, `runtime`,
   `stack`, `heap`, `queue`, `thread`, `cache`, `receiver`, `deadlock`, `race`
   are masculine (`اثنان`, `يقرأ`, `كلاهما`). Be consistent within a page.
5. **Keep the question mark**: an English `?` becomes `؟`.
6. Short Latin-only strings (`SIGKILL`, `404 Not Found`, `nil`, `Singleton`) are
   legitimately left as-is — `check:i18n` only flags a copied English *sentence*
   (>120 chars identical to the English).
7. Preserve the English's inline emphasis and links; don't add or drop them.

### 7.5 UI strings (not page content)

Anything outside `.dp-article__body` — nav, hero, buttons, section titles — is
translated by key:

```astro
<h2 data-i18n="dsa.revise">Revise</h2>
<p data-i18n-html="dsa.lede">… with <code>markup</code> …</p>
```

Add the key to `src/i18n/ar.json`. `data-i18n` swaps `textContent`,
`data-i18n-html` swaps `innerHTML`.

### 7.6 Challenge hub Arabic

`src/i18n/challenges-ar.ts` is **positional** — `hotspots` and `steps` arrays must
match the English definition's lengths exactly, or `src/challenges/index.ts`
throws at build time. `pnpm check:challenges` enforces completeness and that no
`*Ar` field is still English.

---

## 8. Adding a page — checklist

1. `src/content/<track>/<id>.mdx`, id unique **across all tracks** (§2).
2. Frontmatter complete; `category` exists in `consts.ts`; `order` slots it in.
3. Body follows the §4 rhythm: analogy Callout → sections → Playground → gotcha →
   optional Fix-the-bug → See also → `Next:` line.
4. Every Go sample compiles and its output is deterministic.
5. 4–5 quiz questions, correct option first, `explain` on each.
6. Update the **neighbouring page's** `Next:` line and `See also` if you inserted
   into the middle of a track.
7. Add `related` both ways where it makes sense.
8. `pnpm build` clean.
9. Translate: `node scripts/extract-i18n.mjs --write`, fill every `ar`, then
   `pnpm build && pnpm check:i18n` → ✓.
10. `pnpm check:challenges` if you touched `src/challenges/` or `challenges-ar.ts`.

---

## 9. Things that break silently

- **Editing English on a translated page** without updating `src/i18n/content/`.
  The block falls back to English — safe, but wrong-looking. `check:i18n` catches it.
- **A duplicate English string on one page with two different Arabic renderings.**
  Content-keying can only show one. Make them identical or reword one
  (`patterns/strategy.json` hit this).
- **Reusing a `Challenge` `id`** — solved-state collides across pages.
- **A page id colliding across tracks** — the two pages share one translation file.
- **`related` / `category` typos** — render as nothing rather than erroring.
- **Non-deterministic Go output** (map iteration, goroutine scheduling, time) in a
  `Playground` or, worse, a `Challenge` `expected`.
- **Prose inside `<Mermaid>` or a code block** — it is excluded from translation and
  will stay English forever.

---

## 10. Git

- Branch off `main`: `fix/…`, `feat/…`, `chore/…`.
- Never commit `dist/` or `.vercel/` (both gitignored).
- Run `pnpm build`, `pnpm check:i18n` and `pnpm check:challenges` before pushing.
- Large mechanical changes (a format migration, a bulk retranslation) belong in
  their own commit, separate from hand-written prose, so review stays possible.
