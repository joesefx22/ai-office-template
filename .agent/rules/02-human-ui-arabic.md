# Rule 02: Human-Grade UI, Anti-AI-Slop & Arabic RTL

## 1. Reference-First & Locked Tokens
- NEVER design screens from generic prompts. Always inspect human references in `design/references/` (or Figma MCP when provided) and lock colors, typography, spacing, and radii in `tokens.css` before building pages.
- NEVER hardcode random Hex colors, ad-hoc spacing, or arbitrary font sizes outside the design system tokens.

## 2. Anti-AI-Slop Banlist (Strict)
- BANNED: purple/blue AI gradients, neon glows, generic glassmorphism overuse, and repeating identical "3-column icon-in-a-circle cards" across sections.
- BANNED: using Emojis as UI icons. Use a single consistent icon library (e.g., Lucide/Phosphor) with uniform stroke weight.
- BANNED: cliché AI marketing copy ("Unleash the power of...", "Elevate your experience...", "اكتشف قوة..."). Write concrete, specific, human copy.
- Hierarchy via weight, contrast, and whitespace—not heavy borders around every element. Maintain WCAG 2.2 AA contrast (at least 4.5:1 for body text) and 44x44px minimum touch targets.

## 3. Mandatory 5 UI States
Every screen and data-driven component MUST implement all 5 states before sign-off:
1. **Ideal:** clean normal data.
2. **Empty:** helpful message + clear primary CTA.
3. **Loading:** layout-matched Skeletons (avoid blocking full-screen spinners).
4. **Error:** human-readable message + explicit Retry action.
5. **Partial / Overflow:** very long names/Arabic text, missing images, zero values—no layout breakage.

## 4. Arabic & RTL Discipline
- NEVER apply `letter-spacing` to Arabic text (breaks connected glyphs).
- Use intentional Arabic typefaces (`IBM Plex Sans Arabic`, `Readex Pro`, `Alexandria`, `Cairo`) with comfortable `line-height` (`1.6` to `1.8`).
- Use logical CSS properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start`, `end`) instead of `left`/`right`.
- Mirror directional icons (arrows, chevrons, back buttons) in RTL while keeping numbers, phone numbers, dates, and code snippets LTR-safe (`dir="ltr"` where needed).