---
name: 03-design-system-setup
description: Foundational design system architecture, 3-tier CSS/Tailwind v4 OKLCH token setup, domain-driven color palettes, brand identity contracts, bilingual Arabic/Latin typography pairing, and component state/sizing tokens. Use during workflow 02-design.md when creating docs/02-design-system.md and tokens.css.
---

# Design System Architecture & Brand Identity Setup

Operationalizes `.agent/workflows/02-design.md` and `.agent/rules/02-human-ui-arabic.md` when establishing `docs/02-design-system.md` and `tokens.css` **before** building screens. Visual slop audits, critique rubrics, and motion/copy craft live in `02-anti-slop-design`; font network loading lives in `05-web-perf-edge`.

## 1. Three-Tier Token Architecture & Single Source of Truth

- **DO** enforce strict 3-layer token indirection:
  1. **Layer 1 — Primitives:** Immutable raw scales (OKLCH color ramps `50..950`, `4px` spacing steps, type sizes, radii, shadows, durations, z-index).
  2. **Layer 2 — Semantics:** Intent/role aliases (`--background`, `--foreground`, `--primary`, `--destructive`, `--muted`, `--border`, `--ring`, `--spacing-section`, `--font-body`).
  3. **Layer 3 — Component Tokens:** Scoped component contracts referencing Layer 2 (`--button-bg`, `--input-border`, `--card-padding`, `--table-row-hover-bg`).
- **DON'T** let UI components reference Layer 1 primitives (`--brand-600`) or raw hex values directly—consume Layer 2/3 tokens exclusively.
- **DO** audit existing CSS entry points (`globals.css`, `index.css`, `@theme`, `tailwind.config.*`) before writing `tokens.css` so you extend or replace **one** source of truth instead of forking a parallel token system.
- **DO** name semantic tokens strictly by **intent**, never appearance (`--destructive` not `--red`, `--muted` not `--gray`), following `--{category}-{item}-{variant}-{state}`.
- **DO** ship every surface, brand, and status token with its contrast-verified foreground twin:
  `background`/`foreground`, `card`/`card-foreground`, `popover`/`popover-foreground`, `primary`/`primary-foreground`, `secondary`/`secondary-foreground`, `muted`/`muted-foreground`, `accent`/`accent-foreground`, `destructive`/`destructive-foreground`, plus `success`/`warning`/`info` + `*-foreground`.

## 2. Tailwind v4 OKLCH Wiring & Dark-Mode Semantic Remapping

- **DO** default to perceptual **OKLCH** values inside `:root` and `.dark`, bridged into Tailwind CSS v4 via **`@theme inline`** (uniform perceptual lightness + native `/50` opacity modifiers without stripped HSL tuples):
  ```css
  @import "tailwindcss";
  :root {
    --brand-600: oklch(0.52 0.21 250);
    --background: oklch(0.99 0.002 250);
    --foreground: oklch(0.18 0.02 255);
    --card: oklch(1 0 0);
    --card-foreground: var(--foreground);
    --primary: var(--brand-600);
    --primary-foreground: oklch(0.99 0 0);
    --muted: oklch(0.95 0.008 250);
    --muted-foreground: oklch(0.46 0.02 255);
    --border: oklch(0.90 0.01 250);
    --ring: oklch(0.60 0.20 250);
    --radius: 0.5rem;
  }
  .dark {
    --background: oklch(0.145 0.015 255);
    --foreground: oklch(0.97 0.005 250);
    --card: oklch(0.19 0.018 255);
    --primary: oklch(0.66 0.18 250);
    --primary-foreground: oklch(0.14 0.02 255);
    --muted: oklch(0.24 0.018 255);
    --muted-foreground: oklch(0.72 0.015 250);
    --border: oklch(0.28 0.018 255);
  }
  @theme inline {
    --color-background: var(--background);
    --color-foreground: var(--foreground);
    --color-card: var(--card);
    --color-card-foreground: var(--card-foreground);
    --color-primary: var(--primary);
    --color-primary-foreground: var(--primary-foreground);
    --color-muted: var(--muted);
    --color-muted-foreground: var(--muted-foreground);
    --color-border: var(--border);
    --color-ring: var(--ring);
    --radius-lg: var(--radius);
    --radius-md: calc(var(--radius) - 2px);
    --radius-sm: calc(var(--radius) - 4px);
    --font-sans: var(--font-body);
    --font-display: var(--font-heading);
    --font-mono: var(--font-code);
  }
  ```
- **DON'T** write `bg-[var(--color-primary)]` when semantic utilities (`bg-primary`, `text-muted-foreground`) are wired.
- **DO** fall back to space-separated HSL channels (`217 91% 60%`) inside `@layer base` mapped via `hsl(var(--primary))` **only** when pinned to legacy Tailwind v3.
- **DO** obey Tailwind v4 mechanics: load legacy JS configs explicitly via `@config`, replace removed `safelist` with static class maps (or `@source inline()`), use native `@container`/`@utility`/`@custom-variant`/`bg-linear-to-*`/`size-*`, and keep `@apply` minimal.
- **DO** switch themes via `.dark` class (`next-themes` with `attribute="class" defaultTheme="system" disableTransitionOnChange` + `suppressHydrationWarning` on `<html>`) and sub-themes via `[data-theme="..."]`—overriding **Layer 2 semantics ONLY**.
- **DON'T** mutate Layer 1 primitives inside `.dark`, mathematically invert light colors, or ship pure `#000000` chrome (use tinted slates `#0F172A`/`#111827`, or neutral `#111318` for media/photo tools so imagery stays color-true).
- **DO** separate dark-mode elevation via progressive surface lightness (`background → card → popover`) + subtle borders (`rgba(255,255,255,0.08)`), and independently verify `>= 4.5:1` contrast for both `foreground` and `muted-foreground` plus hover/focus/scrim parity.

## 3. Domain-Driven Color Palettes & Brand Identity Lock-In

- **DO** enforce the **60–30–10 color budget** (`60–70%` neutral surfaces, `20–30%` secondary structure/tinted containers, `5–10%` primary CTA/active accent), max 2–3 colors per component, zero unintentional warm/cool neutral mixing, and lock all **16 semantic roles** in `docs/02-design-system.md`.
- **DO** filter upstream industry palette templates against `.agent/rules/02-human-ui-arabic.md` (immediately reject purple/blue AI-gradient or neon presets).
- **DO** tune bright raw accents for WCAG AA contrast before locking (`#F97316`, `#F59E0B`, `#10B981`, `#CA8A04` often fail with white text—step down to `#EA580C`/`#D97706`/`#059669`/`#A16207` or pair with dark `#0F172A` foreground).
- **DO** derive palette and style direction from product domain:

| Product Domain | Recommended Palette Direction | Style & Mode Guardrails |
|---|---|---|
| **B2B SaaS / CRM / ERP** | Cool slate (`#F8FAFC`), `#FFFFFF` cards, Trust Blue (`#2563EB`) or Teal (`#0D9488`), AA-safe accent (`#EA580C`/`#059669`) | Light default; compact app-shell (`8–32px`) without heavy blur for dense internal tools |
| **Fintech / Legal / Gov** | Authority Navy/Slate (`#0F172A`/`#1E3A5F`), Trust Blue (`#0369A1`), muted Gold (`#A16207`) or Security Green | High-contrast AA/AAA, crisp 3–4px focus rings, zero playful clay/motion |
| **Ops / DevTools** | Dark slate chrome (`#020617`–`#0F172A`), traffic-light telemetry tokens | Dark default + toggle; monospace tabular KPIs; neutral `#111318` for media viewers |
| **Healthcare / Wellness** | Calm Cyan/Teal (`#0891B2`/`#0F766E`), Health Green (`#059669`), airy `#F0FDFA` canvas | Never use red as brand primary; generous `16–18px+` type, calm motion |
| **E-commerce / Luxury** | Retail: clean white + high-contrast CTA. Luxury: `#1C1917`, `#FAFAF9`, muted Gold (`#A16207`) | Single dominant CTA per view; neutral surfaces so product photography pops |
| **Docs / Education** | Warm paper or cool light canvas, `#1E293B` ink, single link accent | Search-first hierarchy, strict `65ch` measure, print-safe contrast |

- **DO** isolate data-visualization ramps from UI chrome (neutral chrome + single UI accent; sequential/diverging colorblind-safe ramps, never rainbow palettes).
- **DO** triage visual-style **RTL compatibility** before locking `docs/02-design-system.md`:
  - `full` (clean mirror): Minimalism/Swiss, Flat, Soft UI, Bento Grid, Accessible/Ethical, E-Ink/Paper.
  - `partial` (audit directional icons, charts, carousels, swipe motion): Data-Dense/Executive Dashboards, Motion-Driven, AI-Native UI.
  - `caveats` (encodes reading direction—avoid or substitute for Arabic-first builds): Kinetic Typography, Parallax Storytelling, Editorial Magazine Grids, Terminal CLI.
- **DO** lock 4 brand identity artifacts inside `docs/02-design-system.md` (Master + explicit per-page overrides without mutating global `tokens.css`):
  1. **3 Calibration Dials (1–10):** *Layout Variance* (1–3 Swiss → 8–10 asymmetric/bento), *Information Density* (1–3 marketing `24–96px` → 8–10 dense ERP `8–32px`), *Motion Intensity* (1–3 `150ms` micro → 8–10 choreography).
  2. **Logo Contract:** 4 structural variants (Horizontal, Stacked, Icon-Only, Wordmark) × 4 color variants (Full, Reversed White, Mono Dark, Mono Light); clear space `>= 1×` mark height; digital floor `120px` full (`80px` compact) / `24–32px` icon; SVG only, zero stretching/shadows/recoloring.
  3. **Icon & Imagery Contract:** 1 vector icon library (uniform `1.5px` or `2px` stroke; never mix filled + outline siblings), tokenized sizes (`--icon-sm: 16px`, `--icon-md: 20/24px`, `--icon-lg: 28/32px`), explicit `width`/`height` + `aria-hidden="true"` when decorative, plus photography/illustration rules.
  4. **Voice Matrix:** 3 `We Are / We Are Not` traits, context-specific tone (Marketing, Onboarding, Errors, Success), and domain banned terms.

## 4. Typography Scale & Bilingual Arabic/Latin Pairing Setup

- **DO** lock a structured type scale from a `16px` (`1rem`) base:
  - *Operate / App UI:* Fixed `rem` scale with tight `1.125–1.2` ratio (`12 / 14 / 16 / 18 / 20 / 24 / 30px`) so sidebars/panels stay predictable (aligns with `02-anti-slop-design`).
  - *Persuade / Marketing:* Major Third (`1.25`) or breakpoint step-down (`H1 32→48px`, `H2 24→36px`, `H3 20→28px`); keep mobile body `>= 16px`, weights `600–700` headings / `500–600` labels / `400` body (no `< 400` thin weights at small sizes), and `tabular-nums` on prices/KPIs/tables.
- **DO** pair Arabic and Latin fonts by **shared foundry, stroke contrast, and x-height** (cross-check `02-anti-slop-design` before choosing Persuade display faces):

| Brand Archetype | Latin Family | Matched Arabic Counterpart | Mono / Data Font |
|---|---|---|---|
| **Enterprise / Fintech / DevTools** | `IBM Plex Sans` | `IBM Plex Sans Arabic` (native sibling) | `IBM Plex Mono` / `JetBrains Mono` |
| **Gov / Healthcare / High-A11y** | `Lexend` + `Source Sans 3` | `Readex Pro` (Lexend's Arabic sibling) | `JetBrains Mono` |
| **Modern SaaS / Product** | Geometric/neo-grotesque Latin | `Alexandria`, `Cairo`, or `Vazirmatn` | `JetBrains Mono` |
| **Editorial / Cultural** | Transitional/serif Latin | `Amiri` / `Noto Naskh Arabic` (prose) + `IBM Plex Sans Arabic` (UI) | `JetBrains Mono` |
| **Single-Family Bilingual** | `Rubik` or `Noto Sans` | `Rubik` or `Noto Sans Arabic` | `Cascadia Mono` (Arabic+Latin) |

- **DO** order bilingual CSS font stacks **Latin first, matched Arabic second, `system-ui, sans-serif` last** (Latin lacks Arabic Unicode ranges, so Latin/numerals stay in the Latin face and Arabic falls through cleanly), and **isolate tracking tokens** so Latin display/overline tracking never leaks onto Arabic glyphs:
  ```css
  :root {
    --font-body: 'IBM Plex Sans', 'IBM Plex Sans Arabic', system-ui, sans-serif;
    --tracking-display: -0.025em;
    --tracking-overline: 0.05em;
    --leading-body: 1.5;
  }
  [dir="rtl"], :lang(ar) {
    --tracking-display: 0;
    --tracking-overline: 0;
    --leading-body: 1.7;
  }
  ```
- **DON'T** depend on `text-transform: uppercase` for hierarchy in Arabic (Arabic is unicameral—encode hierarchy via weight `600–700`, scale, or subtle container pills).

## 5. Spacing, Radii, Elevation, Z-Index & Component State Tokens

- **DO** anchor spacing on a **`4px` (`0.25rem`) base** with 3 semantic tiers (`--spacing-component-{xs..lg}: 4/8/12/16px`, `--spacing-section-{sm..lg}: 32/48/64px`, `--spacing-page-{x,y}: 16/24px`), responsive gutters (`px-4 sm:px-6 lg:px-8`), `min-h-dvh` over `100vh`, and grid `gap-*` over per-child margins.
- **DO** derive radii from one `--radius` anchor (`lg = var(--radius)`, `md = calc(var(--radius) - 2px)`, `sm = calc(var(--radius) - 4px)`) matching style geometry (`0–2px` Swiss, `6–8px` SaaS, `10–12px` Soft UI, max `12–16px` cards).
- **DO** lock one dual-layer shadow scale (`--shadow-sm`..`xl`, low-alpha `rgb(0 0 0 / 0.05–0.25)`) and declare card elevation **once** (`outline` border-only OR `elevated` shadow-only—never stack `1px` borders under wide shadows).
- **DO** lock a single **Z-Index registry** in `tokens.css` (ban arbitrary `z-[9999]`): `-10` bg, `z-10` sticky, `z-20` dropdown, `z-30` overlay, `z-40` drawer, `z-50` modal/toast, verifying fixed bars never obscure keyboard focus (WCAG 2.2 Focus Not Obscured).
- **DO** tokenize motion slots (`--duration-fast: 150ms`, `--duration-normal: 200ms`, `--duration-slow: 300ms`, `--ease-out`) with `prefers-reduced-motion` hooks (leaving motion choreography craft to `02-anti-slop-design`).
- **DO** lock **Interactive State Precedence** (`1. disabled > 2. loading > 3. active > 4. focus-visible > 5. hover > 6. default`):

| State | Token / Visual Contract | Accessibility & Layout Rule |
|---|---|---|
| **Focus** | `:focus-visible` `2px` ring + `2px` offset (`--ring`), `:focus-within` on composites | `>= 3:1` ring contrast; never strip `outline` without token replacement |
| **Disabled** | `--opacity-disabled: 0.5`, `muted` bg, `pointer-events: none`, `cursor: not-allowed` | Native `disabled` + `aria-disabled`; keep `read-only` distinct & focusable |
| **Loading** | Inline spinner, inner content `opacity: 0.7`, `pointer-events: none` | `aria-busy="true"`; preserve control width; lock submit only while in-flight |
| **Error** | `--destructive` border + error ring + helper message/icon below field | `aria-invalid="true"`, `aria-describedby`, `role="alert"`; validate on blur/submit |

- **DO** define component variants via `cva` + `cn()` with strict HTML semantics (`<button>` for actions, `<a>` for links) and **reconcile desktop heights with Rule 02's `44×44px` touch floor**:
  - Desktop buttons/inputs (`sm: 32px`, `default: 40px`, `lg: 48px`, `icon: 40×40px`) MUST expand hit-areas to `min-h-11 min-w-11` (`44×44px`) with `>= 8px` spacing on coarse pointers (`@media (pointer: coarse)`).
  - Lock Dialog width tiers (`384 / 512 / 640 / 768px`, scrim `rgb(0 0 0 / 0.5)` verified for legibility), wrapping Badge rows (`flex-wrap gap-2`), and Table row heights (`40 / 48 / 56px`, text `start`, numbers `end` + `tabular-nums`, `aria-sort`).
