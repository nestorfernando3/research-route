# Research Route V3 — Design System

**Aesthetic Principle:** *Scholarly Precision Cartography*  
Research Route turns tangled literature, conflicting journal guidelines, and unverified drafts into a calm, defensible, publishable manuscript. Its visual system reflects that exact discipline: warm archival paper, deep editorial ink, calibrated teal wayfinding lines, ochre checkpoint markers, and zero ornamental bloat.

---

## 1. Brand Architecture & Assets

| Asset | File | Dimensions / Aspect | Primary Use |
|---|---|---|---|
| **Primary Logo** | `assets/research-route-logo.png` | `1209×268` (~4.5:1) | Website navbar, slide covers, print/PDF headers |
| **Icon Mark** | `assets/research-route-mark.png` | `572×572` (1:1) | Favicons, GitHub avatar, app icon, compact badges |
| **GitHub / Social Banner** | `assets/research-route-banner.png` | `1344×756` (16:9) | GitHub README header, Open Graph / social preview cards |
| **Web Hero ("Unscramble It")** | `assets/research-route-hero.png` | `1344×756` (16:9) | Landing page hero visual illustrating chaotic research unscrambling into a publishable route |
| **Design Tokens** | `docs/design-tokens.css` | CSS Custom Properties | Landing page, interactive documentation, light & dark themes |

### Logo Construction Rules
- **Symbol Motif:** A calibrated geometric route line with **three checkpoint nodes** (symbolizing V3's 3 checkpoints: *Scope & Venue*, *Argument Skeleton*, *Clean-Room Referee*) resolving cleanly into an open scholarly folio.
- **Clear Space:** Maintain minimum padding equal to the height of the capital **R** in *Research* on all four sides.
- **Don'ts:** Never stretch, add neon glows/gradients, place dark navy ink directly on dark backgrounds without switching to the ivory ink variant, or crowd the lockup with badges.

---

## 2. Color System

Designed around WCAG AA/AAA contrast on both **Editorial Paper (Light)** and **Night Study (Dark)** surfaces.

### Core Brand Palette

| Role | Token | Light Hex | Dark Hex | Usage |
|---|---|---|---|---|
| **Canvas** | `--rr-bg-canvas` | `#FAF8F4` | `#081221` | Page background, warm archival paper / midnight study |
| **Surface** | `--rr-bg-surface` | `#FFFFFF` | `#0E1B30` | Elevated cards, code panels, manuscript preview blocks |
| **Subtle Surface** | `--rr-bg-subtle` | `#F2EEE6` | `#142540` | Table headers, secondary panels, pill backgrounds |
| **Primary Ink** | `--rr-ink-primary` | `#0A1D37` | `#F5F2EB` | Headlines, body prose, primary logo ink |
| **Secondary Ink** | `--rr-ink-secondary` | `#475569` | `#A6B5C9` | Subheadings, captions, metadata labels |
| **Muted Ink** | `--rr-ink-muted` | `#7B8798` | `#6E819B` | Timestamps, line numbers, quiet annotations |
| **Hairline Rule** | `--rr-border-hairline` | `#E4DFD5` | `#1D314F` | Grid lines, dividers, card borders (`1px solid`) |
| **Route Accent (Teal)** | `--rr-accent-route` | `#1B7F79` | `#34B8B0` | Primary CTAs, verified states, active route segments |
| **Checkpoint Accent (Ochre)** | `--rr-accent-checkpoint` | `#D98A1C` | `#F0A83B` | Checkpoints, `[PLACEHOLDER]` warnings, citation highlights |
| **Referee Error (Crimson)** | `--rr-status-error` | `#C0392B` | `#F06A5E` | Blocking linter errors, retracted DOIs, failed gates |

### Color Ratio Discipline
- **85%** neutral canvas & surface (`#FAF8F4` / `#FFFFFF`)
- **10%** deep scholarly navy ink (`#0A1D37`)
- **4%** cartography teal (`#1B7F79`) for actions and verified paths
- **1%** signal ochre (`#D98A1C`) strictly for high-signal checkpoints and focus nodes

---

## 3. Typography

Three deliberate voices — never mix decorative display scripts or generic system defaults.

| Role | Font Stack | Weight | Scale / Line-Height | Usage |
|---|---|---|---|---|
| **Display & Editorial** | `Newsreader`, `Source Serif 4`, Georgia | 500 / 600 (italic for emphasis) | `clamp(2.75rem, 5vw, 4.25rem)` / `1.08` | Hero headline, section titles, pull quotes, brand wordmark |
| **Interface & Body** | `Inter`, system-ui | 400 / 500 / 600 | `1rem` (16px) / `1.62` | Body copy, navigation, buttons, feature cards |
| **Technical / CLI** | `JetBrains Mono`, ui-monospace | 400 / 500 | `0.875rem` (14px) / `1.55` | `npx skills add`, `check.py`, `VENUE.json`, citekeys, ORCIDs |

### Typographic Craft Rules
- Keep Display headlines tight (`letter-spacing: -0.025em`) and limit hero copy to 1–2 short lines (e.g., *"Unscramble academic research into a publishable paper."*).
- Use `tabular-nums` (`font-variant-numeric: tabular-nums`) on word counts, reference medians, and audit counters.
- Eyebrow labels (`VERSION 3.0 · OPEN AGENT SKILL`) use `Inter` 12px uppercase with `0.12em` tracking in `--rr-accent-route`.

---

## 4. Layout Grid & Spacing

- **Container Max Width:** `1200px` (`--rr-max-width: 75rem`) with `24px` mobile / `48px` desktop horizontal gutters.
- **Desktop Grid:** 12 columns, `24px` gutter, hairline architectural vertical/horizontal dividers (`1px solid var(--rr-border-hairline)`) inspired by academic monograph grids.
- **Prose Measure:** Cap long-form documentation at `67ch` (`42rem`) for effortless scholarly reading.
- **Spacing Rhythm:** Strict 4px base (`4, 8, 12, 16, 24, 32, 48, 64, 96px`). Sections breathe with `96px` vertical rhythm on desktop (`64px` mobile).

---

## 5. Core UI Components

### Primary CTA & Install Command Pill
- **Primary Button:** Background `--rr-ink-primary` (`#0A1D37`), text `#FAF8F4`, `8px` radius, `12px 20px` padding, subtle hover shift to `--rr-accent-route` (`#1B7F79`).
- **Secondary Button:** `1px solid var(--rr-border-strong)`, transparent background, `--rr-ink-primary` text, hover fill `--rr-bg-subtle`.
- **CLI Copy Pill:** `--rr-bg-code` surface with `1px solid var(--rr-border-hairline)`, `JetBrains Mono` text (`npx skills add nestorfernando3/research-route`), teal `$` prompt prefix, and one-click copy icon.

### Checkpoint Stepper (3-Node Wayfinding Bar)
- Horizontal 3-node timeline connected by a `1.5px` hairline rail:
  - Completed node: solid `--rr-accent-route` (`#1B7F79`)
  - Active checkpoint: solid `--rr-accent-checkpoint` (`#D98A1C`) with a soft `4px` ochre halo (`--rr-accent-checkpoint-soft`)
  - Upcoming node: hollow `#FFFFFF` center with `1.5px` `--rr-border-strong` stroke

### Verification Status Badges
- **Verified (`PASS`):** `--rr-accent-route-soft` bg, `--rr-accent-route` text (`6px` dot + `JetBrains Mono` 12px)
- **Draft / Placeholder (`WARN`):** `--rr-accent-checkpoint-soft` bg, `--rr-accent-checkpoint` text
- **Blocked / Referee Gate (`ERROR`):** `--rr-status-error-soft` bg, `--rr-status-error` text

---

## 6. Web Hero Direction — "Unscramble It"

The landing page hero translates Research Route's core value proposition into a single immediate visual story:

- **Left Zone (Copy & Install CTA — 5 columns):**
  - Eyebrow: `RESEARCH ROUTE V3 · SKILLS.SH`
  - Headline (`Newsreader` 64px): *Unscramble research into a publishable paper.*
  - Lead (`Inter` 18px): Live journal guidelines, citation-graph depth, deterministic scientific linting, and a clean-room referee pass — in 6 files instead of 115.
  - Actions: Primary install pill (`npx skills add nestorfernando3/research-route`) + secondary link to GitHub / documentation.
- **Right / Full-Bleed Visual Zone (`assets/research-route-hero.png` — 7 columns or full-bleed split):**
  - Visual narrative flowing left → right: **tangled academic chaos** (overlapping citation strings, scattered archival fragments, rough margin marks) passes through a **precision teal-and-navy calibration route** and **unscrambles** into crisp, serene, publication-ready folios anchored by warm ochre checkpoint nodes.
  - Subtle parallax / scroll motion (`cubic-bezier(0.22, 1, 0.36, 1)`) keeps foreground manuscript sheets calm and authoritative — zero bouncy gimmicks.

### Unscrambled Full-Canvas RGBA Layer Stack (`assets/layers/`)

All three brand visuals are decomposed into true RGBA transparent PNG layers ready for Figma, CSS/JS parallax, or motion choreography:

| Group | Layer File | Size | Alpha | Role |
|---|---|---|---|---|
| **Hero** | `assets/layers/hero/00-background-grid.png` | `1344×756` | Opaque | Warm archival ivory `#FAF8F4` grid base plate |
| **Hero** | `assets/layers/hero/01-chaos-threads.png` | `1344×756` | RGBA | Left tangled index cards, citation threads, scatter plot & brackets |
| **Hero** | `assets/layers/hero/02-prism-route.png` | `1344×756` | RGBA | Translucent center glass prism, teal route, 3 ochre checkpoints & 5 branches |
| **Hero** | `assets/layers/hero/03-manuscript-folios.png` | `1344×756` | RGBA | Right aligned manuscript folios, soft shadows & verified teal seal |
| **Banner** | `assets/layers/banner/00-night-study-grid-bg.png` | `1344×756` | Opaque | Midnight Ink `#0A1D37` architectural grid + radial teal glow |
| **Banner** | `assets/layers/banner/01-blueprint-unscramble.png` | `1344×756` | RGBA | Dark-mode blueprint unscramble illustration (right side) |
| **Logo** | `assets/layers/logo/logo-full-transparent.png` | `1209×268` | RGBA | Light-surface horizontal lockup |
| **Logo** | `assets/layers/logo/logo-full-dark-transparent.png` | `1209×268` | RGBA | Dark-surface (*Night Study*) horizontal lockup |
| **Logo** | `assets/layers/logo/logo-emblem-transparent.png` | Cropped | RGBA | Route + folio emblem only (light surface) |
| **Logo** | `assets/layers/logo/logo-emblem-dark-transparent.png` | Cropped | RGBA | Route + folio emblem only (dark surface) |
| **Logo** | `assets/layers/logo/logo-wordmark-transparent.png` | Cropped | RGBA | `"Research Route"` serif wordmark only (light surface) |
| **Logo** | `assets/layers/logo/logo-wordmark-dark-transparent.png` | Cropped | RGBA | `"Research Route"` serif wordmark only (dark surface) |
| **Logo** | `assets/layers/logo/mark-square-transparent.png` | `572×572` | RGBA | Square avatar / favicon mark (light surface) |
| **Logo** | `assets/layers/logo/mark-square-dark-transparent.png` | `572×572` | RGBA | Square avatar / favicon mark (dark surface) |

#### Drop-in Layered Hero Stack (HTML + CSS)

```html
<div class="rr-hero-stage" aria-hidden="true">
  <img class="rr-layer rr-l0" src="assets/layers/hero/00-background-grid.png" alt="">
  <img class="rr-layer rr-l1" src="assets/layers/hero/01-chaos-threads.png" alt="">
  <img class="rr-layer rr-l2" src="assets/layers/hero/02-prism-route.png" alt="">
  <img class="rr-layer rr-l3" src="assets/layers/hero/03-manuscript-folios.png" alt="">
</div>
```

```css
.rr-hero-stage { position: relative; aspect-ratio: 16 / 9; overflow: hidden; }
.rr-layer { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
```

---

## 7. Accessibility & Motion Hygiene

- **Contrast:** All text tokens meet or exceed WCAG 2.1 AA (`#0A1D37` on `#FAF8F4` = **16.1:1**; `#1B7F79` on `#FAF8F4` = **4.7:1** for UI/large text, use `#13635E` for small body links at **6.8:1**).
- **Reduced Motion:** Wrap all hero transitions and node pulses in `@media (prefers-reduced-motion: reduce)` so the experience remains instantaneously legible.
- **Zero Visual Bloat:** Never use stock 3D glossy blobs, neon purple-pink gradients, or fake dashboard chrome. Every line on the page must carry scholarly or structural meaning.
