---
description: Design Director - Extract human design system from references
---
1. Inspect all reference screenshots in `design/references/` (or linked Figma file via MCP).
2. Read `docs/01-prd.md`, `.agent/rules/02-human-ui-arabic.md`, and relevant design skills in `.agent/skills/`.
3. Generate `docs/02-design-system.md` (color palette, Arabic/English typography scale, spacing rhythm, component rules, explicit anti-patterns).
4. Generate locked CSS variables in `tokens.css` (or Tailwind theme config).
5. Stop and ask CEO to visually approve the tokens before building screens.