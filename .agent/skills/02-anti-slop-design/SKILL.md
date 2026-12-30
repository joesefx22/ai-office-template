---
name: 02-anti-slop-design
description: Visual craft audit, anti-AI-slop detection, surface-mode calibration, subtraction-first distillation, motion/microcopy craft, and two-pass UX critique rubrics. Use when reviewing, critiquing, polishing, or hardening UI screens after tokens are locked.
---

# Anti-AI-Slop Design Craft & Visual Critique

Extends `.agent/rules/02-human-ui-arabic.md` (which owns reference-first token locking, basic purple/neon/emoji/cliché bans, WCAG AA 4.5:1, 44px touch targets, 5 UI states, and core Arabic RTL). Upfront token/palette/type-system setup lives in `03-design-system-setup`; this skill governs **visual critique, slop eradication, distillation, motion/copy craft, and UI hardening**.

## 1. Surface-Mode Calibration & Saturated AI Priors

- **DO** classify design ambition **per surface**, not per product (a dev tool's landing page is **Persuade**; a luxury brand's docs are **Read**; an admin dashboard is **Operate**):

| Surface Mode | Primary Failure Mode | Craft Mandate |
|---|---|---|
| **Persuade / Experience** | Safe templates, saturated AI defaults, generic mood fluff | Open viewport 1 with a concrete product thesis/mechanism; earn one distinct visual move |
| **Operate (App / SaaS)** | *Strangeness without purpose* (display fonts in labels, slow choreography) | Predictable fixed `rem` scale, instant entry into work, zero decorative chrome |
| **Read (Docs / Editorial)** | Ornament leaking into prose columns, ragged measure | Strict `45–75ch` measure, calm hierarchy, scannable anchors |

- **DON'T** default to saturated AI rendition priors unless explicitly pinned by brief/references:
  1. *Tasteful AI default*: warm cream/ivory ground + high-contrast serif display with italic accent + terracotta/signal-red accent + pill buttons.
  2. *Editorial cliché*: broadsheet hairlines + italic display serif + small tracked monospace labels.
  3. *Faux neobrutalism*: flat saturated ink + black boxes + hard offset shadows (`4px 4px 0`) + heavy condensed type.
  4. *Generic quiet*: plain gray text on white + uniform-weight sans + equal card grids (*quiet ≠ featureless*).
  5. *Theme by category habit*: picking dark/light by industry cliché instead of physical use environment and ambient light.
- **DON'T** smuggle an unrequested visual-world replacement into a polish/layout pass—and never merely polish a discarded look during an explicit redesign.

## 2. Structural, Layout & Surface Craft Anti-Patterns

- **DON'T** nest cards inside cards—ever. Establish grouping via proximity, alignment, and typographic hierarchy before reaching for card boxes.
- **DON'T** place eyebrow/kicker labels above headings—delete the eyebrow and let the heading carry itself.
- **DON'T** add decorative section numbers (`01 / 02 / 03`) unless sequence carries actual functional meaning.
- **DON'T** ship template skeletons wearing a fresh skin (split hero: copy left / mockup right / badge row below; hero-metric template: big number + small label + accent stripe; centered headline over equal cards).
- **DON'T** repeat one uniform spacing value across every boundary or combine vertical paragraph spacing with first-line indentation.
- **DO** enforce deliberate spacing cadence: tight intra-group spacing, generous inter-group separation, and **more space above a heading than below it**.
- **DON'T** add **side-stripe accents** (colored bar down one edge via border, inset shadow, or pseudo-element) on rounded boxes—use a full border, subtle surface tint, or leading icon/label.
- **DON'T** **double-declare elevation** by stacking a `1px` border under a wide soft shadow—declare depth once (border *or* shadow, not both).
- **DON'T** use zero-offset colored glow halos, hard offset shadows outside true neobrutalism, over-rounded cards (`12–16px` max; reserve pills for small tags/controls), or gradient text.
- **DON'T** substitute decorative chrome for real product evidence: ban fake sparklines, meaningless progress rings, placeholder rectangles, CSS bevel/emboss/chalk faked physicality, clip-art SVG sketches, `feTurbulence` grain, 2-axis grid backgrounds without a real canvas/map, and rasters buried at near-zero opacity.
- **DO** style native browser surfaces intentionally (`::selection`, `caret-color`, focus rings, `text-underline-offset`, and `font-variant-numeric: tabular-nums` on aligned data).

## 3. Typography, Color & Motion Craft Tells

### Typography Craft
- **DON'T** reach by reflex for saturated AI display faces on Persuade/Experience surfaces (`Fraunces`, `Playfair Display`, `Cormorant`, `Lora`, `Crimson`, `Newsreader`, `Syne`, `Space Grotesk`, `Space Mono`, `Inter`-as-display, `DM Sans/Serif`, `Outfit`, `Plus Jakarta Sans`, `Instrument Sans`) or system display voices (`Impact`, `Arial Black`).
- **DON'T** justify typography by subject stereotype (*"books → serif"*, *"tech → mono"*), and **DON'T** wear monospace as "technical costume" in body copy, headings, or eyebrows (reserve monospace strictly for code, parameters, and measurements).
- **DON'T** use fluid `clamp()` headings inside Operate app shells—product UI requires a **fixed `rem` scale** (`1.125–1.2` ratio) so sidebars and panels stay scannable.
- **DO** enforce hard typographic bounds:
  - Web body floor: `>= 16px` (inputs `< 16px` trigger iOS Safari forced auto-zoom).
  - Display ceiling: `<= 6rem`; Latin tracking floor: `>= -0.04em` (`-0.02em` to `-0.03em` optimal).
  - Prose measure: `45–75ch` (`65–75ch` body ideal; tables may span `120ch+`).
  - Line wrapping: `text-wrap: balance` on headings, `text-wrap: pretty` on body copy.
- **DO** perceptually compensate light text on dark surfaces across 3 axes: slightly more `line-height`, slightly looser non-Arabic tracking, and `+1` weight step when needed.
- **DO** verify optical vertical centering in buttons: wrap label text inside a `display: block` `<span>` when using `text-box: trim-both cap alphabetic` (inline-flex anonymous text is ignored).

### Color Craft
- **DON'T** place neutral gray secondary text on a colored surface—derive secondary ink by tinting from the surface hue or foreground.
- **DON'T** stack semi-transparent alpha overlays across nested containers (contrast degrades unpredictably across contexts), mechanically invert light palettes for dark mode, or spend primary CTA color on decoration/inactive states.
- **DO** taper OKLCH chroma near white and black extremes, add a second neutral surface layer for dark-mode sidebars/toolbars, and always pair color encoding with text, shape, icon, or pattern.

### Motion Craft
- **DON'T** slap identical fade-and-rise scroll animations onto every section, default to bounce/elastic easing, run page-load entrance choreography on Operate/Read screens, or ship content at `opacity: 0` waiting on JS observers to reveal it.
- **DON'T** translate the hovered hit box itself (causes edge-pointer flicker). Keep the hit area stationary, animate a child surface, and put `transition-delay` on `:hover` only so mouse-leave is instant:
  ```css
  .card:hover .card-surface { transform: translateY(-2px); transition-delay: 40ms; }
  .card-surface { transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1); }
  ```
- **DO** use natural deceleration (`cubic-bezier(0.16, 1, 0.3, 1)` or `ease-out-quart`) with **exits faster than entrances**:

| Interaction Tier | Duration Window | Permitted Scope |
|---|---|---|
| **Immediate feedback** | `100–150ms` | Press, toggle, hover reveal, tooltip |
| **Routine state change** | `150–300ms` (`150–250ms` Operate) | Tab switch, accordion, inline validation |
| **Layout / overlay transition** | `300–500ms` | Drawer, modal, sheet, view transition |
| **Authored focal entrance** | `500–800ms` | **One** purposeful hero moment (never repeated per section) |

- **DON'T** nuke `prefers-reduced-motion` with a global `0.01ms` duration override—remove or reduce **spatial travel** while keeping opacity/color state transitions legible:
  ```css
  @media (prefers-reduced-motion: reduce) {
    .panel { transform: none !important; transition-property: opacity, background-color, border-color; }
  }
  ```
- **DO** apply `will-change` only during active animation (never permanently at rest), stop offscreen animation loops, and catch all **5 Motion Continuity Failure Shapes**:
  1. `entrance-replay` — already-visible content replaying its entry animation.
  2. `crossfade-dip` — outgoing + incoming opacity sum `< 0.95` or `> 1.05` causing a brightness dip/flash.
  3. `orphan-linger` — a stray label or badge outlasting the surrounding transition.
  4. `end-paint-swap` — top z-layer abruptly swapping right as the transition finishes.
  5. `start-jump` / `end-jump` — `box-shadow` snapping off or on at animation boundaries.

## 4. Microcopy, Cognitive Load & Resilience Hardening

- **DON'T** ship AI editorial filler (`load-bearing`, `highest-leverage`, `seamless(ly)`, `robust`, `empower`, `pivotal`, `tapestry`, `delve`, `data-driven`, `in today's...`, `let's dive in`, `moreover`, `furthermore`), metronome uniform sentence lengths, intro paragraphs restating the heading, or literary synonym drift across UI terms (keep one strict noun/verb glossary).
- **DON'T** use generic dialog buttons (`Yes`/`No`/`OK`/`Submit`), placeholders as persistent labels, dishonest determinate progress bars, or unlabelled synthetic stats/testimonials.
- **DO** name the exact verb + object + consequence on destructive confirmations, and prefer safe **Undo** over blocking modals.
- **DO** write every error message with all **3 parts**: (1) what failed, (2) why (when useful), (3) exact recovery/alternative—preserving user input, exposing zero internal codes as primary copy, and banning jokes on payment, privacy, or deletion errors.
- **DO** enforce Miller/Cowan cognitive limits: **<= 4 simultaneous items** at any decision point (`<= 5` top-level nav items). Eliminate *Walls of Options*, *Cross-Screen Memory Bridges*, and *Modals by Reflex* (prefer inline editing and progressive disclosure).
- **DO** differentiate all **5 Empty-State subtypes** (deepening Rule 02):
  1. *First-use*: explain what/why + primary CTA + starter example/template.
  2. *User-cleared*: quiet acknowledgment, zero clutter.
  3. *No search/filter results*: one-click clear/broaden filters.
  4. *No permissions*: explain why + clear path to request access.
  5. *Error*: 3-part failure copy + explicit retry.
- **DO** harden layout, pointer, and i18n edge cases:
  - Set `min-width: 0` / `min-height: 0` on flex/grid children; ban fixed-width text buttons that clip under 30–40% translation expansion or 200% zoom.
  - Render dropdowns/popovers via `<dialog>`, Popover API, or portals so `overflow: hidden` ancestors never clip them.
  - Gate hover styles with `@media (hover: hover)`, respect `env(safe-area-inset-*)`, prevent async double-submit, and reset custom drag/slider state on `pointercancel`, `lostpointercapture`, second finger, and window `blur`.
  - **RTL centering trap (extending Rule 02):** **NEVER** replace `left: 50%; transform: translateX(-50%)` with `inset-inline-start: 50%` (physical `translateX` does not mirror and breaks RTL centering). Preserve ZWNJ (`U+200C`), normalize Arabic/Persian Yeh (`ي`/`ی`) & Kaf (`ك`/`ک`) in search/filters, and use `Intl.NumberFormat`/`Intl.DateTimeFormat` instead of string `+ 's'` plural hacks.

## 5. Two-Pass Unanchored Critique, Distillation & Remediation

### Step 1: 5 Fast Diagnostic Tests (Before Touching Code)
1. **Squint Test:** Blur detail—do Primary → Secondary → Major Groups still read in clear order?
2. **Skeleton Test:** Strip all copy—does bare structure still announce section purpose?
3. **Memory Test:** Close viewport 1—an hour later, would a visitor recall a concrete mechanism, or only a vague mood?
4. **Cover-the-Name Test:** Hide the brand—could an unrelated competitor ship this screen unchanged?
5. **Removal Test:** Remove an effect/animation—does comprehension or character drop, or does nobody notice?

### Step 2: Unanchored Two-Pass Audit
Run **Pass A (Design Review)** *before* **Pass B (Mechanical Audit)** so lint output never anchors UX judgment. Verify interactive failure paths in source code—never judge behavior from screenshots alone.

| Pass | Dimensions & Scoring | Rating Bands & Hard Cap |
|---|---|---|
| **Pass A: Holistic UX** | Specificity Verdict; Cognitive Load 8-pt check (`0–1` Good, `2–3` Mod, `4+` Crit); Peak-End Journey; **Nielsen's 10 Heuristics** (`0–4` each, max 40; name exact fix for every `<4`); **2–3 Persona Walks** (*Power User*, *First-Timer*, *A11y-Dependent*, *Stress Tester*, *Mobile*) | `90%+` Excellent · `70%+` Good · `50%+` Acceptable · `<50%` Poor/Critical |
| **Pass B: Technical Craft** | 5 × `0–4` (max 20): Accessibility, Performance/CWV, Token/Dark-Mode Theming, Responsive/Touch/RTL, Implementation Integrity | `18–20` Excellent · `14–17` Good · `10–13` Acceptable · `<10` Poor/Critical |
| **Hard Cap Rule** | **Any open P0 (blocking) or P1 (major friction / WCAG AA violation)** | **Caps overall health at `Acceptable`** regardless of numeric score |

- **DO** score **Nielsen's 10 Usability Heuristics** strictly (`0` broken, `1` major gaps, `2` partial, `3` good, `4` genuinely excellent; most UIs land `20–32/40`; mark H7/H10 `n/a` on pure Persuade pages and renormalize):
  - **H1** Visibility of system status · **H2** Match between system and real world · **H3** User control & freedom (undo/exit) · **H4** Consistency & standards · **H5** Error prevention.
  - **H6** Recognition rather than recall · **H7** Flexibility & efficiency · **H8** Aesthetic & minimalist design · **H9** Error diagnosis & recovery · **H10** Help & documentation.
- **DO** match **Persona Stress Walks** to the surface being reviewed and cite exact failing elements:
  - *Impatient Power User* (dashboards/analytics): keyboard shortcuts, batching, skippable onboarding, zero slow entrance delays.
  - *Confused First-Timer* (landing/onboarding/checkout/forms): 5-second clarity, labeled icons, zero jargon, safe back/undo.
  - *Accessibility-Dependent* (dashboards/forms/analytics): keyboard-only completion, visible focus rings, ARIA live announcements, 200% zoom.
  - *Deliberate Stress Tester* (landing/checkout): `0` and `1000` items, 100-char unbroken strings, mid-flow refresh, silent failures.
  - *Distracted Mobile User* (landing/checkout/forms): thumb-zone actions, state survival across interruptions, 3G load, 44px targets.
- **DO** audit the **8-Point Cognitive Load Checklist** during Pass A (`0–1` failed = Good, `2–3` = Moderate, `4+` = Critical):
  1. Single focal goal per screen · 2. Chunking (`<= 4` items/group) · 3. Clear visual grouping · 4. Unambiguous hierarchy.
  5. One decision at a time · 6. Minimal choices (`<= 4` options; `<= 5` top-level nav) · 7. Zero cross-screen memory bridges · 8. Progressive disclosure.
- **DO** classify drift before editing—missing reusable token vs. one-off duplicating a shared component vs. conceptual mismatch vs. local defect—and fix at the narrowest correct layer.

### Step 3: Subtract First, Then Triage & Dispose
- **DO** **Distill before adding** along 6 axes: (1) IA (one goal, one primary CTA), (2) Visual (strip borders/shadows/cards not serving hierarchy), (3) Layout (collapse unnecessary grids/sidebars), (4) Interaction (`<= 4` choices, inline over modal, smart defaults), (5) Copy (cut filler/redundant intros), (6) Code (collapse excess variants; extract shared component only at **3+ same-intent repetitions**).
- **DO** calibrate intentionally without breaking the system:
  - *Bolder:* Make **one** decisive move within existing tokens, then **quiet everything around it** so the move reads.
  - *Quieter:* Desaturate to `70–85%`, tint neutrals, step down weights (`900→600`, `700→500`), cut animation travel (`40px→10–20px`), and preserve focal anchors.
- **DO** remediate strictly in order (never polish corners while core flows fail):
  1. Broken/blocked tasks, data loss, misleading states, inaccessible paths (`P0`).
  2. Missing states (loading, empty subtypes, error, disabled, permission) (`P1`).
  3. Flow, hierarchy, responsive breakage, and token/component drift (`P1/P2`).
  4. Visual, optical, and motion polish (`P2/P3`).
  5. Dead CSS and one-off consolidation (`P3`).
- **DO** pass the **Ship Verification Gate** before concluding with one unambiguous disposition (`recapture` | `rebuild` | `fix` | `ship`):
  - Rendered desktop + mobile viewports and `200%` browser zoom with zero horizontal overflow or clipping.
  - Light + dark themes verified independently for surface separation and text/control contrast.
  - Keyboard-only tab flow + coarse touch/interrupted drag flows verified in source and browser.
  - Extreme data stress passed: `0` items, `1000` items, 100+ char unbroken strings, 3G slow network, rapid double-click.
  - **NEVER** soften any open `P0` or `P1` defect into `ship`.
