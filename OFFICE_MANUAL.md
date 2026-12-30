# AI Engineering Office — CEO Quick Manual

## How to Launch a New Project (7 Steps)

1. **Create Repo:** Click **Use this template** on `ai-office-template`, clone it, and open it in **Antigravity**.
2. **Project Brief:** Copy `.office/templates/BRIEF_TEMPLATE.md` to `docs/00-project-brief.md` and fill it in (half a page).
3. **PRD & Human Design:**
   - Open a fresh Antigravity chat and run `/01-prd`.
   - Put 2–3 human UI reference screenshots (Mobbin/Godly) in `design/references/` (or connect Figma MCP).
   - Open a fresh chat and run `/02-design`.
4. **External Architecture (Single-File Handoff):**
   - Run in terminal: `node .office/pack.mjs architect`
   - Upload `handoff/OUT_architect.md` to Claude/ChatGPT.
   - Save the response into `handoff/IN_spec.md`, then run `/03-architect` in Antigravity to split tasks.
   - **CEO Gate #1:** Approve `PRD`, `design-system`, and `SPEC/ADRs` before writing any code.
5. **Daily Build Loop (1 Task = 1 Branch = 1 Fresh Chat):**
   - Checkout a new branch: `git checkout -b feat/T01`
   - Open a fresh Antigravity chat and run `/04-build-task` for `T01`.
6. **Adversarial Review & Cloud Gates:**
   - Run: `node .office/pack.mjs qa`
   - Upload `handoff/OUT_qa.md` to the external model (different from builder) and save the verdict in `handoff/IN_qa.md`.
   - Fix all `[BLOCKER]` items, push branch, and open a PR to `main`.
   - **CEO Gate #2:** Verify GitHub Actions (`pr-hard-gates`) are green + inspect screenshots/preview -> Merge.
7. **Fire Test & Production Launch:**
   - Run `/06-release-audit` in Antigravity to verify the 6 observability eyes and update `tests/load/k6-template.js`.
   - Run **Actions -> Office Release Load Gate** against Staging.
   - **CEO Gate #3:** Verify P95 latency under 500ms, errors under 0.5%, and approve any payment/auth/DB migration -> Deploy.

## Terminal Shortcuts
- Bundle for Architect: `node .office/pack.mjs architect`
- Bundle for Adversarial QA: `node .office/pack.mjs qa`
- Bundle for Design Critique: `node .office/pack.mjs design-review`
- Audit the Office itself: `node .office/pack.mjs office-audit`