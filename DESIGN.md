---
name: The Go Reference
description: A pocket field guide to Go. Every page is an entry you run, fix, recall and tick off.
colors:
  masthead-ink: "#0f1b2d"
  masthead-ink-raised: "#1a2a42"
  on-ink: "#e8eef6"
  flag-orange: "#ff6b1f"
  flag-ink: "#1a0b02"
  night-ground: "#0e141b"
  night-surface: "#151d27"
  night-ink: "#d6dde6"
  night-muted: "#9ba7b5"
  plate-ground: "#f3f5f8"
  plate-surface: "#fcfdfe"
  plate-ink: "#222d39"
  plate-muted: "#4e5b6a"
  tab-fundamentals: "#2f6fd6"
  tab-stdlib: "#0e9f8a"
  tab-dsa: "#6b4fd6"
  tab-concurrency: "#00a5c8"
  tab-patterns: "#c8407a"
  tab-web: "#5a9e2c"
  tab-systems: "#7d8f1c"
  tab-security: "#d8382c"
  tab-cloud: "#e2a614"
  tab-architecture: "#9a4fb5"
  tab-internals: "#4b6075"
  ok-night: "#7fd99b"
  bad-night: "#ff8f7a"
  heart-night: "#ff8fa3"
  heart-day: "#c0264a"
  warn-night: "#f2c14e"
  warn-day: "#855600"
  good-night: "#5fd39a"
  good-day: "#15784a"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 6.4vw, 4.6rem)"
    fontWeight: 850
    lineHeight: 0.96
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 72"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.85rem"
    fontWeight: 850
    fontVariation: "'wdth' 80"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.28rem"
    fontWeight: 800
  body:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "1.06rem"
    fontWeight: 400
    lineHeight: 1.72
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.74rem"
    fontWeight: 700
    letterSpacing: "0.06em"
  code:
    fontFamily: "JetBrains Mono, ui-monospace, Menlo, monospace"
    fontSize: "0.84em"
    fontFeature: "'liga' 0, 'calt' 0"
  arabic-ui:
    fontFamily: "Noto Kufi Arabic, Segoe UI, Tahoma, sans-serif"
  arabic-body:
    fontFamily: "Noto Naskh Arabic, Noto Kufi Arabic, serif"
    lineHeight: 1.95
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.flag-orange}"
    textColor: "{colors.flag-ink}"
    rounded: "9px"
  masthead:
    backgroundColor: "{colors.masthead-ink}"
    textColor: "{colors.on-ink}"
  life-chip:
    backgroundColor: "{colors.on-ink}"
    textColor: "{colors.masthead-ink}"
    rounded: "{rounded.pill}"
  field-mark-clear:
    textColor: "{colors.flag-ink}"
    rounded: "{rounded.md}"
---

# Design System: The Go Reference

<!-- Written by Impeccable's documenter pass (run inline) from src/styles/fieldguide.css after the 2026-12-20 build. The north star and colour names were inferred from the brief while the owner was away; confirm or rename them. -->

## Overview
**Creative North Star: "The Pocket Field Guide"**

The site is a naturalist's pocket guide to Go. The masthead is a slim ink bar. The page edge carries a thumb index of eleven coloured tabs, one per track. Every article is an entry: its title is set like a species name, and its field marks say what it holds (runnable plates, a bug to fix, a checkpoint) and what clearing it is worth. Figures are numbered plates. Your progress is a life list you tick off.

The guide's world owns the frame: masthead, thumb index, titles, plates, callouts and the quiz. The reading column stays calm, in a reading serif at a real measure. The game layer (XP, levels, ranks) lives in the frame as marks and chips and never crowds the column.

**Key Characteristics:**
- One seed colour per track drives its tab, rules, plate labels, the field-marks box and the masthead flood on its index page.
- Marks, not hues: a tick for learned, a flag-orange box for XP, a labelled plate. Colour is never the only signal.
- Condensed heavy display type against a calm serif reading column.
- Flat surfaces with hairline-to-1.5px borders. Depth comes from tone, not shadow.

## Colors
An ink-navy masthead, Go cyan-blue for links, and one flag orange for rewards over cool neutral greys, with eleven saturated tab colours that each own one track. No green tints: green means success only.

### Primary
- **Masthead Ink** (#0f1b2d): the masthead in both themes, the home cover block and the level-up banner.
- **Go Blue** (night #5cc8e6, day #00758f): links and the accent.
- **Flag Orange** (#ff6b1f): XP, the primary action, the level badge, "to clear" values. Text on it is Flag Ink (#1a0b02).

### Tertiary: the thumb index
- **Track tabs**: Fundamentals #2f6fd6, Stdlib #0e9f8a, DSA #6b4fd6, Concurrency #00a5c8, Patterns #c8407a, Web #5a9e2c, Systems #7d8f1c, Security #d8382c, Cloud #e2a614, Architecture #9a4fb5, Internals #4b6075. Each has a paired on-colour (`--t-on`), white or near-black, chosen for AA.

### Neutral
- **Night Ground** (#0e141b) / **Night Surface** (#151d27) / **Night Ink** (#d6dde6): the dark theme. Ink sits at ~13.5:1, not pure white on near-black, to avoid halation in long reading.
- **Plate Ground** (#f3f5f8) / **Plate Surface** (#fcfdfe) / **Plate Ink** (#222d39): the light theme. A cool, neutral, low-glare grey-white, never cream, with ink at ~12.8:1.

### Named Rules
**The Comfort Rule.** Body ink stays between 12:1 and 14:1 against its ground in both themes (AAA, without glare), and the theme follows the reader's OS setting until they choose one.
**The One Seed Rule.** A page inside a track takes that track's colour through `--t` (set by `<html data-track>`). Never hard-code a track colour in a component.
**The Flag Rule.** Flag Orange means "you earn this" (XP, clear value, level, primary action) and nothing else.

## Typography
**Display Font:** Archivo (variable width), set condensed (wdth 68–82) and heavy (800–850) for titles and section heads.
**Body Font:** Literata, the reading serif for prose, ledes, callouts and quiz options.
**Code Font:** JetBrains Mono with ligatures off, so `!=` shows as typed. Used for code only, never as a label costume.
**Arabic:** Noto Kufi Arabic for the frame and Noto Naskh Arabic for reading, with no tracking and no capitals.

### Hierarchy
- **Display** (850, clamp 2.6–4.6rem, 0.96): entry titles. Mixed case, because Go identifiers must keep their case.
- **Headline** (850, 1.85rem, wdth 80): `##` section heads, with more space above (3rem) than below.
- **Title** (800, 1.28rem): `###`, card and row titles.
- **Body** (400, 1.06rem, 1.72; measure 66ch): the reading column.
- **Label** (700, 0.74rem, 0.06em caps): sidebar labels and plate tags. Never set above a heading as an eyebrow.

## Layout
- 1180px container. Articles use a reading column plus a 240px progress/contents rail above 1024px.
- The thumb index is fixed on the inline-end edge at 1280px and wider. Below that it becomes a 6px strip of the same colours under the masthead.
- The home page is a cover and life-list pair, then the contents list.
- Breakpoints observed: 1280, 1080, 900, 860, 760, 560, 520px.

## Elevation & Depth
Flat and tonal. Surfaces separate by a step of ground tone and a 1.5px border.

**Shadow Vocabulary:**
- `0 18px 40px -22px rgba(0,0,0,.75)`: menus and the search panel only.
- `0 20px 40px -18px rgba(0,0,0,.6)` with an inset 3px flag rule: the level-up banner.

**The No Offset Rule.** No hard offset shadows and no glows.

## Shapes
Corners are 8px (code, small controls), 12px (cards, plates, callouts) and 16px (cover, life list, quiz), plus pills for chips. Thumb tabs are rounded on the inner edge only. Borders are 1.5px, or 2px where the track colour frames something (field marks, quiz).

## Components
- **Masthead:** a 60px translucent ink bar with a 2px track-colour rule; sentence-case brand on one line with the naturalist gopher; one family of 36px controls (10px radius). Below 1040px the bar keeps brand, level, search and menu; links, the track grid (tab order, colour dot each) and theme/sync/language move into a sheet on the page surface.
- **Thumb index (signature):** eleven tabs. The current track is pulled out to 150px with its name; the others open on hover or focus.
- **Field marks (signature):** a 2px track-colour box listing runnable plates, bugs (+25 XP each) and the checkpoint, ending in a track-filled "+N XP to clear" cell that takes a tick when the entry is learned.
- **Plates:** diagrams, playgrounds and challenges get an auto-numbered "Plate N" tag. Challenges carry "Fix the bug · +25 XP" in the bad colour, and turn the ok colour when solved.
- **Life list:** the track index shows entries as ruled rows with a tick box. The home contents list shows one tick per entry.
- **Buttons:** 9px radius, 1.5px border. Primary is flag orange. "Mark as learned" shows an empty box until ticked.
- **Callouts:** a full 1.5px tinted border and tint, with the title as a coloured line. No side stripe.
- **Quiz:** a 2px track-colour frame with lettered options. The correct one turns green with ✓, a wrong one red with ✕.

## Do's and Don'ts
### Do:
- **Do** route every track-specific colour through `--t` / `--t-on` / `--t-text`.
- **Do** keep running text in Literata (Naskh in Arabic) at 66ch or less.
- **Do** show state with a mark and a label (tick, plate tag, "+N XP"), not colour alone.
- **Do** draw icons as inline SVG with a 2px stroke.

### Don't:
- **Don't** put a label or eyebrow above a heading.
- **Don't** use hard offset shadows, glows or gradient text.
- **Don't** use emoji as interface icons. (Article content still contains emoji in callout titles. That is authored content, not part of the system.)
- **Don't** uppercase entry titles. Go identifiers like `sync.Mutex` must keep their case.
- **Don't** use a cream or parchment ground. Light mode is cool plate paper (#f3f5f8).
- **Don't** hard-code a state colour for one theme; use `--fg-heart`, `--fg-warn`, `--fg-good`, which carry a day and a night value.
