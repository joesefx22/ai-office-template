---
description: Builder - Implement ONE atomic task cleanly with tests and browser verification
---
1. Confirm the exact task ID (e.g., `T01`) and ensure we are on a dedicated git branch (`feat/<task-id>`).
2. Read ONLY: the task file, relevant section of `docs/03-tech-spec.md`, `docs/02-design-system.md`, and `.agent/rules/`.
3. Use `context7` MCP to verify latest library APIs before coding—never guess APIs.
4. Implement the task strictly within module boundaries + write real Integration/Unit tests.
5. Run local typecheck (`tsc --noEmit`), lint, and tests. Fix all errors.
6. If UI changed: open the app in the browser at `375px` and `1440px`, check console/network errors, verify all 5 UI states and RTL, and save screenshots.
7. Summarize changes and prompt CEO to run `node .office/pack.mjs qa` for external adversarial review.