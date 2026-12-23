---
name: Pinansyus
description: A calm, exact, local-first expense tracker sized for one thumb.
colors:
  ube: "#4b3590"
  ube-on: "#ffffff"
  ube-soft: "#ece8f7"
  ripe-mango: "#e89b00"
  paper: "#faf9fc"
  surface: "#ffffff"
  ink: "#231d33"
  ink-muted: "#5d5670"
  line: "#878096"
  money-out: "#9b3018"
  money-in: "#1b6b3f"
  warn-bg: "#fbeed2"
  warn-ink: "#6b4a00"
  toast-bg: "#2c2540"
  toast-ink: "#ffffff"
  ube-dark: "#b9a6ff"
  ube-on-dark: "#170f33"
  ube-soft-dark: "#2b2445"
  ripe-mango-dark: "#ffb627"
  paper-dark: "#14121b"
  surface-dark: "#1e1b29"
  ink-dark: "#f0eef7"
  ink-muted-dark: "#aaa4bd"
  line-dark: "#746d8c"
  money-out-dark: "#ff9d88"
  money-in-dark: "#86d9a6"
  warn-bg-dark: "#3a2f12"
  warn-ink-dark: "#f3d78a"
  toast-bg-dark: "#f0eef7"
  toast-ink-dark: "#14121b"
  pandan: "#1f6b46"
  pandan-soft: "#e3efe7"
  pandan-paper: "#faf8f4"
  pandan-ink: "#1f2a24"
  pandan-ink-muted: "#55625a"
  pandan-line: "#8a8478"
  pandan-toast-bg: "#26332b"
  pandan-dark: "#6fcf9b"
  pandan-on-dark: "#0c1a12"
  pandan-soft-dark: "#1f3328"
  pandan-paper-dark: "#131815"
  pandan-surface-dark: "#1c231f"
  pandan-ink-dark: "#edf2ee"
  pandan-ink-muted-dark: "#a3b0a8"
  pandan-line-dark: "#6f8076"
typography:
  display:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 750
    lineHeight: 1.05
    letterSpacing: "-0.025em"
    fontFeature: "tnum"
  headline:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  title:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.5
    fontFeature: "tnum"
  amount:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 600
    lineHeight: 1.25
    fontFeature: "tnum"
  label:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.35
  badge:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
rounded:
  bar: "5px"
  control: "12px"
  card: "14px"
  hero: "16px"
  chip: "22px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "18px"
  "2xl": "24px"
  tap: "48px"
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-primary:
    backgroundColor: "{colors.ube}"
    textColor: "{colors.ube-on}"
    rounded: "{rounded.control}"
    height: "52px"
  button-disabled:
    backgroundColor: "{colors.ube-soft}"
    textColor: "{colors.ink-muted}"
  fab:
    backgroundColor: "{colors.ube}"
    textColor: "{colors.ube-on}"
    rounded: "50%"
    size: "60px"
  keypad-key:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "52px"
  keypad-operator:
    backgroundColor: "{colors.ube-soft}"
    textColor: "{colors.ube}"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "0 14px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.ube}"
    textColor: "{colors.ube-on}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "48px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "16px"
  hero:
    backgroundColor: "{colors.ube}"
    textColor: "{colors.ube-on}"
    rounded: "{rounded.hero}"
    padding: "18px"
  tab-active:
    textColor: "{colors.ube}"
    height: "48px"
  badge:
    backgroundColor: "{colors.warn-bg}"
    textColor: "{colors.warn-ink}"
    rounded: "{rounded.pill}"
    padding: "1px 8px"
---

# Design System: Pinansyus

## Overview

**Creative North Star: "Pinansyus"**

The system is named for the product itself: a personal money record that lives on one phone, is entered in seconds with one thumb, and is trusted because it is exact. The voice is calm and precise. Figures are the content; everything else is a quiet frame of flat surfaces, thin rules and one confident brand color taken from the app icon.

The anti-reference is a bank or fintech dashboard. There are no stacked stat tiles, gradient balance cards, upsells or nudges. State is reported honestly and plainly: pending, excluded from totals, not in reports, never backed up.

**Key Characteristics:**
- One column, phone first, with 48px tap targets and primary actions within thumb reach.
- Flat, bordered surfaces; only the add button lifts.
- One typeface (Manrope) with tabular figures everywhere.
- Four color modes (Ube or Pandan, light or dark) sharing one structure.
- Sturdy, thumb-sized controls.

## Colors

A single saturated brand color over quiet, faintly tinted neutrals, with semantic colors reserved for money and state.

### Primary
- **Ube** (`ube`): the default brand, matching the app icon. Hero block, primary buttons, add button, selected segments and chips, card titles, app title and focus ring.
- **Ube Cream** (`ube-soft`): tonal fill for totals, operator keys, progress tracks, "Not in reports" badges and disabled controls.

### Secondary
- **Ripe Mango** (`ripe-mango`): a marker, not a surface. The bar over the active tab and the current month's report bar.
- **Pandan** (`pandan`): the user-selectable alternative brand, labelled **Green** in Settings (`data-color="green"`). It replaces both Ube and Ripe Mango and shifts the neutrals toward green and warm paper.

### Neutral
- **Paper** (`paper`): app background.
- **Surface** (`surface`): cards, inputs, keys, tab bar, sheet footer.
- **Ink** (`ink`) and **Muted Ink** (`ink-muted`): primary text; labels, metadata and section headings.
- **Line** (`line`): every border and divider.

### Semantic
- **Money Out** (`money-out`) and **Money In** (`money-in`): signed amounts, deltas, errors and destructive actions (`money-out`).
- **Warning** (`warn-bg`, `warn-ink`): backup reminder and pending badge.

Each role has a dark value (`-dark` suffix); Pandan overrides the tokens prefixed `pandan-`. The canonical source is `src/index.css`.

**The Role Token Rule.** Components use CSS role variables, never hex, so all four modes work without per-component overrides.

**The Sign Before Color Rule.** Red and green reinforce a minus sign or a label; they never carry the meaning alone.

**The Neutral Disc Rule.** User category colors are data, not theme. Charts place them on a `surface` disc so no theme color can swallow a slice.

## Typography

**Display, Body and Label Font:** Manrope Variable (with system-ui, sans-serif), self-hosted so it works offline.

**Character:** One rounded geometric sans doing every job. Hierarchy comes from weight and size, not from a second family.

### Hierarchy
- **Display** (`display`): the month's spent total and the amount being entered (700 there). Long totals shrink to fit instead of wrapping.
- **Headline** (`headline`): app title, in the brand color.
- **Title** (`title`): card headings and the settings heading.
- **Body** (`body`): all running text. Weight 500 because Manrope's regular is thin in small grey text.
- **Amount** (`amount`): right-aligned list amounts that never wrap.
- **Label** (`label`): field labels, deltas, secondary rows.
- **Badge** (`badge`): status pills.

**The Tabular Figures Rule.** Every number uses tabular figures so columns align and totals don't jitter.

## Layout

A single column capped at 560px, centered on wider screens, with 16px side padding (24px from 600px). A sticky title bar sits above, a fixed three-tab bar below, and the add button floats at the bottom right above the tabs. Toasts sit above the add button so they never cover it. All fixed elements respect safe-area insets.

Editing happens in full-screen sheets: a header with Cancel and title, a scrolling body with 16px gaps, and a footer pinned to the bottom holding the keypad or Save. In landscape under 500px tall, form and keypad sit side by side.

Rhythm is compact inside groups (4 to 12px) and open between them (16 to 24px). Transaction lists use sticky day headings, spacing between rows and one rule closing each day.

## Elevation & Depth

Flat by default. Depth comes from 1px `line` borders and the step from `paper` to `surface` to `ube-soft`. Sheets cover the whole screen instead of floating.

### Shadow Vocabulary
- **Add button lift** (`box-shadow: 0 6px 16px rgba(0,0,0,.22), 0 2px 4px rgba(0,0,0,.14)`): the floating add button only.

**The One Lift Rule.** Nothing except the add button casts a shadow. Inset shadows used as selection markers are not elevation.

## Shapes

Gently rounded throughout: 12px controls, 14px cards, banners and toasts, 16px for the hero. Chips are 22px, badges are full pills, and the add button, color swatches and dots are circles. Segmented controls share one outer border with square inner divisions. Borders are 1px and always `line`.

## Components

Sturdy and thumb-sized: solid borders, clear fills, generous targets.

### Buttons
- **Shape:** 12px radius, at least 44px tall.
- **Default:** `surface` fill, 1px `line` border.
- **Primary:** brand fill, 600 weight; 52px and full width in sheet footers.
- **Disabled:** `ube-soft` fill, muted text.
- **Focus:** 3px brand outline, 2px offset; inset on tabs and segments, `ube-on` over brand surfaces.

### Chips
- **Style:** 22px radius, bordered `surface`. Selected chips fill with the brand and go bold. Inside the hero the colors invert.

### Cards / Containers
- **Cards:** `surface`, 1px border, 14px radius, 16px padding, brand-colored title. A linked card makes its whole area tappable.
- **Net worth:** opened by tapping a total on Accounts. One card per currency with a large total and plain Assets and Debts rows.
- **Hero:** solid brand block holding the category donut, "Spent" label, total and currency chips.

### Inputs / Fields
- **Style:** 48px tall, `surface`, 1px border, 12px radius, muted label above.
- **Amount:** a 72px right-aligned display button that opens the keypad.
- **Error:** `money-out` text below.

### Navigation
- Three equal tabs, muted when inactive. The active tab is brand-colored, bold, with a 3px Ripe Mango bar on top (Pandan's own color in that theme).
- Period segmented control and previous/next buttons sit above lists.

### Keypad
A four-column grid of 52px keys at 1.3rem. Operators use `ube-soft` with brand symbols; Done spans three columns as a primary button. Keys drop to 44px in short landscape.

### Add Button
A 60px brand circle, fixed bottom right above the tabs. The only elevated element.

### Status
Badges are small pills (warning fill for pending, `ube-soft` for not in reports). Pending rows are also italic. Accounts left out of totals render muted.

### Motion
Sheets rise 24px and fade in over 180ms with an ease-out curve. The progress bar loops while working. Both stop under reduced motion.

## Do's and Don'ts

### Do:
- **Do** keep primary actions in the lower half of the screen and targets at 48px where possible, never below 44px.
- **Do** verify every change in all four color modes.
- **Do** use tabular figures and keep amounts on one line.
- **Do** say plainly when something is pending, excluded or not backed up.
- **Do** disable motion under `prefers-reduced-motion`.

### Don't:
- **Don't** make it look like a bank or fintech dashboard: no gradient balance cards, stat-tile grids or promotional banners.
- **Don't** add shadows to cards, rows, inputs or keys.
- **Don't** hard-code hex values in components.
- **Don't** use Ripe Mango as a text color or large fill.
- **Don't** rely on color alone to convey sign or status.
