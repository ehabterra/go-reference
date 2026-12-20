# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: working Go engineers who already write Go and want to go deeper. They come for
concurrency, internals, systems, security and architecture, and they want those to be
solid, not familiar-sounding. They read on their own time, often one page per sitting,
and come back over days and weeks. (Confirmed 2026-12-20.)

Secondary, from repository evidence: Arabic-speaking developers. Every page and UI
string ships in Arabic (RTL) alongside English.

## Product Purpose
A visual, Go-first reference spanning the whole stack, from the language itself down to
the runtime, plus systems, security, cloud and architecture. It turns passive reading
into an active loop: orient → read → predict → practice → recall → return tomorrow.
Success means a reader finishes a track and can explain and apply what is in it,
rather than having skimmed it.

## Positioning
Every concept is taught in idiomatic Go and can be run in place. Pages pair diagrams
with editable code that compiles against the real Go toolchain through the Playground
proxy. Each page has "fix the bug" challenges graded on the program's real output and a
checkpoint quiz, and spaced-repetition review brings pages back. Everything is fully
bilingual, English and Arabic. There is no login: progress is kept in the browser, with
optional sync keyed to an email whose hash is the only thing the server sees.

## Operating Context
Read on desktop in the evening or at weekends, and on phones in short sessions. Readers
switch between the site, their editor and the Go docs. Tracks: Fundamentals, Standard
Library & Tooling, DSA, Concurrency, Design Patterns, Networking & Web, Systems,
Security, Cloud-Native, Architecture, Internals (204 pages today). Utility surfaces:
daily review, highlights, glossary, ⌘K search, the concurrency challenge hub.

## Capabilities and Constraints
- Astro 7 + MDX, React islands (Playground, Challenge), Mermaid diagrams, Cloudflare Workers.
- Static-first with progressive enhancement; most pages ship little JS.
- Translation is keyed by a hash of each block's English text (`src/i18n/blocks.js`).
  Changing English copy unpairs the Arabic, so design work must not rewrite page prose.
- Page anatomy is fixed by CLAUDE.md: analogy callout first, sections, playground,
  gotcha, optional fix-the-bug, See also, a Next line, then automatic Trade-offs,
  Related, Quiz, Pager, Comments.
- Progress, challenges, streaks, likes and highlights live in localStorage
  (`dp-progress`, `dp-chal`, `dp-streak`, …) and sync optionally.
- Dark and light themes, plus RTL Arabic, are required on every surface.

## Brand Commitments
- Name: "The Go Reference".
- A gopher mascot stays part of the identity. It may be redrawn, but it is always an
  original drawing. The Go gopher was designed by Renée French (CC BY 4.0) and is
  credited in the footer.
- The game layer stays: XP for learned pages (10) and fixed bugs (25), levels, rank
  names, and level-up moments (`src/scripts/game.js`).
- The challenge feel stays visible: fix-the-bug, predict-the-output and quizzes are
  the core of the experience, not extras.
- Owner's brief (verbatim): "gopher mixed with attractive learning website UI maybe will
  need things to seem like a game or challenge but at the end it should be unique."

## Evidence on Hand
- 204 real pages across 11 tracks (`src/content/`), with diagrams, runnable code,
  quizzes and 14 hub challenges plus inline Challenge blocks.
- An original miner-gopher SVG (`src/components/Gopher.astro`).
- No testimonials, user counts or press. Do not invent any.

## Product Principles
1. Show, then tell: a runnable example or a diagram beats a paragraph.
2. Earn it: progress is something the reader does (runs, fixes, recalls), not something
   they scroll past.
3. Depth without intimidation: advanced material should feel reachable one page at a time.
4. Two languages, one product: Arabic is a first-class reading experience, not a mirror.
5. Nothing hard-breaks: every feature degrades gracefully without JS, sync or a network.

## Accessibility & Inclusion
WCAG AA contrast in both themes; full keyboard use; `prefers-reduced-motion` respected;
correct RTL layout and Arabic typography; readable measure for long-form technical prose.
