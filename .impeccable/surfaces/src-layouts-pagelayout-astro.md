---
version: 1
slug: "src-layouts-pagelayout-astro"
primary_target: "src/layouts/PageLayout.astro"
related_targets: ["src/pages/index.astro"]
---

# Surface brief: The Go Reference, whole site (Read mode)

Scope: every surface, including home, the 11 track indexes, all article pages (code, diagrams, quiz, challenges), review, highlights and glossary, in EN and AR, dark and light.
Mode: Read. Audience: working Go engineers going deeper (PRODUCT.md).
Job: the reader should see that each entry is a level to clear (runs, a bug, a quiz, XP), then read it comfortably.
Constraints: English prose and translation hashes unchanged; page anatomy fixed; XP/levels/ranks, the gopher and the challenge feel kept.
Must not feel like: generic docs, or weak Arabic.
Decision: the decision page went unanswered (the owner was away). Proceeding unattended with the assigned direction, as new-work-world prescribes.

## Direction contract

THESIS: The Go Reference is a pocket field guide to Go. Every page is an entry you go out and tick off, against the category default of a sidebar docs site with one accent colour.

OWN-WORLD: The cover is bound in field-guide cloth green (#16382b). Plates sit on cool coated paper (#f7f8f4) by day and on deep "field at night" green by night. One saturated thumb-index colour per track drives that track's tabs, rules, plate frames and field-marks box. Display type is Archivo, condensed and heavy. Reading text is Literata. Code is JetBrains Mono with ligatures off. Arabic is Noto Kufi Arabic for display and Noto Naskh Arabic for reading. Marks, not hues: a tick, a folded flag, a pin.

STORY: The reader opens an entry and sees which track they are in (the pulled thumb tab) and what the entry holds (field marks: plates to run, a bug, a checkpoint, the XP to clear it). They read in a calm column, run plates, fix the bug and tick the entry. The life list and level climb.

FIRST VIEWPORT: Cloth-green masthead with the naturalist gopher, the wordmark and the life-list chip. The thumb-index of 11 tabs sits on the page edge with the current track pulled out. Title in condensed heavy Archivo, then a meta line (entry n of m, category, difficulty, minutes), then the intent lede, then the field-marks strip ending in a track-coloured "+N XP to clear" cell. The reading column starts at about 66ch.

FORM: Pocket naturalist field guide with thumb-index tabs, numbered plates and a life list. Position 6 of 7 grounded candidates. seed:f37623d970df364e

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Raises kept from declined challengers: one seed per track drives the palette (generative identity); track index mastheads flood with the track colour (pop sleeve); states carry labels and marks, never colour alone (cyclorama); figures are numbered plates (curved crease); tabular numerals for counts and XP (datamatics); progress is a mark: tick, folded flag where you stopped, pin (cutting bench).
