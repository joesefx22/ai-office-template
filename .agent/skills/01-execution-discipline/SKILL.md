---
name: 01-execution-discipline
description: Spec-driven planning, TDD Red-Green-Refactor, systematic root-cause debugging, evidence-gated verification, anti-sycophancy review handling, and safe branch completion. Use across PRD, architecture specs, atomic task execution, debugging, and QA feedback cycles.
---

# Execution Discipline, Spec Integrity & TDD

Operationalizes `.agent/rules/01..04` (the project constitution) and `.agent/workflows/01..06`. Governs **how** requirements, specs, tasks, code, tests, bug fixes, reviews, and merges are executed without duplicating domain rules in `.agent/rules/`.

## 1. Artifact Alignment Map

| AI Office Artifact | Owning Workflow | Governance Rule Added by This Skill |
|---|---|---|
| `docs/01-prd.md` | `01-prd.md` | Pure WHAT/WHY, P1 MVP slices, max 3 `[NEEDS CLARIFICATION]`, requirement checklists |
| `docs/03-tech-spec.md` | `03-architect.md` | Canonical `Entity.field` schema, cross-task contracts, Top 5 Silent Risks |
| `docs/tasks/T*.md` | `03-architect.md` | Phased tasks, pre-code cross-artifact consistency audit, zero drifted prose |
| `feat/<task-id>` code | `04-build-task.md` | Mandatory TDD, 4-phase root-cause debugging, 3-Fix Stop, fresh evidence gate |
| `handoff/IN_qa.md` | `05-pack-handoff.md` | Anti-sycophancy reception, all-or-nothing clarification, safe branch completion |

## 2. Spec-Driven Planning & Bounded Ambiguity

- **DO** enforce strict **WHAT/WHY vs. HOW** separation in `docs/01-prd.md`: describe user journeys, business rules, and tech-agnostic measurable success criteria (`"95% of searches return in <1s"`).
- **DON'T** leak frameworks, DB engines, cache hit rates, or internal code layout into `docs/01-prd.md`.
- **DO** inspect existing code, ADRs, and docs before asking questions—never ask what the repository already answers or reopen settled decisions.
- **DO** record sensible low-impact defaults under **Assumptions** instead of interrogating stakeholders over routine conventions.
- **DO** cap ambiguity markers strictly:
  - Initial PRD: **max 3** `[NEEDS CLARIFICATION: specific question]` markers, reserved for decisions affecting scope, security/privacy, or UX with no safe default (`scope > security/privacy > UX > technical`).
  - Clarification pass: **max 5** total questions ranked by `Impact × Uncertainty`.
- **DO** ask ONE standalone interrogative question ending in `?` at a time, state *"Why it matters"* in 1 sentence, propose a **Recommended** option, and immediately integrate each answer into the exact affected spec section while removing stale placeholders.
- **DON'T** allow any unresolved `[NEEDS CLARIFICATION]`, `TODO`, `???`, or unquantified adjective (*"fast"*, *"robust"*, *"intuitive"*) to enter `docs/03-tech-spec.md` or `docs/tasks/T*.md`.
- **DO** slice user stories into independent vertical increments (`P1`, `P2`, `P3`...) with `Given / When / Then` acceptance criteria and an explicit **Independent Test** so `P1` alone ships a complete, verifiable MVP.
- **DO** author spec checklists as **"unit tests for requirements"**, never code QA scripts:
  - **DON'T** write *"Verify button clicks"* or *"Test API returns 200"*.
  - **DO** write *"Are timeout and retry outcomes defined for every external call? [Completeness, Gap]"* or *"Is 'prominent' quantified? [Clarity, Spec §FR-4]"*.
- **DON'T** auto-check reviewer-owned pre-code checklists as the builder—if unchecked items remain when entering `04-build-task.md`, **STOP and ask**.

## 3. Atomic Task Decomposition & Pre-Code Consistency Audit

- **DO** phase every implementation plan in strict order:
  1. `Phase 1: Setup` (project/config scaffolding only if needed).
  2. `Phase 2: Foundational` (**hard blocking checkpoint**—no story task starts until shared foundations pass).
  3. `Phase 3+: User Stories` in priority order (`Failing Tests → Models → Services → Endpoints/UI → Integration → Independent Story Checkpoint`).
  4. `Final Phase: Polish` (cross-cutting hardening).
- **DO** lock in each `docs/tasks/T*.md` ONLY decisions an implementer cannot make alone:
  - Exact file paths to create/modify.
  - Exact cross-task `Consumes` / `Produces` TypeScript signatures.
  - Exact canonical `Entity.field` citations pointing to `docs/03-tech-spec.md`.
  - Pinned test names/assertions and exact verification commands with `Expected:` outputs.
- **DON'T** copy field-constraint prose (min/max, nullability, enums) across task files—copied prose drifts. Tasks may explicitly narrow a canonical `Entity.field` rule, never contradict it.
- **DON'T** paste full implementation bodies longer than the spec into task files, and **DON'T** leave vague fillers (*"handle edge cases"*, *"add appropriate validation"*).
- **DO** define a **Review Focus (Top 5 Silent Risks)** before coding: *"Spec silence on an input is not permission to break."* Identify the 5 likeliest omitted edge inputs (`0`, `""`, `null`, malformed payload, boundary overflow) and pin a test for each in its owning task.
- **DO** mark tasks parallel (`[P]`) **only** when they touch disjoint files with zero dependency on unfinished tasks; tasks editing the same file always run sequentially.
- **DO** run a read-only **Pre-Code Cross-Artifact Consistency Audit** across `docs/01-prd.md`, `docs/03-tech-spec.md`, `docs/tasks/T*.md`, and `.agent/rules/01..04` checking 6 classes:
  1. Near-duplicate requirements to consolidate.
  2. Ambiguous adjectives or lingering placeholders.
  3. Underspecified tasks referencing undefined files or contracts.
  4. Any violation of `.agent/rules/01..04` (auto-`[BLOCKER]` unless justified in a **Complexity Tracking** table + ADR).
  5. Coverage gaps (requirements or constrained `Entity.field`s with zero implementing tasks, or orphan tasks).
  6. Terminology, entity, or task-order contradictions.
  - Block `04-build-task.md` until zero `[BLOCKER]` findings remain.

## 4. Iron Law #1 — Mandatory TDD & Honest Tests

Overrides any template treating tests as optional: TDD + real integration tests (Rule 03) are mandatory on every task.

- **IRON LAW:** **NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST.**
- **DON'T** keep production code written before its test as *"reference"* or *"adapt it"*—delete it and re-implement fresh from the failing test.
- **DO** execute Red-Green-Refactor in strict sequence:
  1. **RED:** Write one minimal test for one behavior (no `"and"` in the test name) against real code.
  2. **Verify RED:** Run it and confirm it fails for the **expected** missing behavior (not a syntax/import typo). If it passes immediately, fix the test.
  3. **GREEN:** Write the simplest code that passes (strict YAGNI—no speculative flags or bundled refactors).
  4. **Verify GREEN:** Run the **entire project test suite**, not just the single file. Any failing test—even pre-existing—must be named explicitly in your report.
  5. **REFACTOR:** Clean up strictly while green; add zero new behavior.
- **DON'T** fall for TDD rationalizations—every one of these signals a hard stop:

| Rationalization | Why It Fails | Mandatory Action |
|---|---|---|
| *"Too simple to test"* | Simple code breaks on `0`/`null`/edge inputs | Write a 5-line failing test first |
| *"I'll write tests right after"* | Tests-after validate what code *does*, not what it *must do* | Delete code; write RED test first |
| *"Already manually tested"* | Ad-hoc runs aren't repeatable or regression-safe | Codify the exact check as an automated test |
| *"Deleting prior code is wasteful"* | Sunk-cost fallacy preserves biased code | Delete unverified code; re-implement via TDD |
| *"Keep it as reference"* | Adapting pre-written code bypasses RED verification | Delete completely; start clean from RED |

- **DO** enforce honest test craft (deepening Rule 03 Attack Vector #5):
  - **Name the Break first:** State the exact production bug that makes the test fail before writing assertions.
  - **Independent expectations:** Use hand-derived literal fixtures—never compute `expected` using production helpers under test (mirror assertions always pass).
  - **Behavior over change-detectors:** Assert observable contracts/outcomes, not internal constants, exact UI prose, or mock call counts.
  - **Complete mock schemas:** Understand every side effect of a real dependency before mocking; mock only the slow/external boundary below it, mirroring its **complete** response schema. Keep test-only helpers out of production classes.
  - **Mutation check:** Mentally mutate new code (wrong constant, flipped branch, dropped side effect, missing guard on `0`/`""`/`null`/unauthorized)—verify at least one test fails for each.
- **DON'T** use arbitrary `setTimeout`/`sleep` in async tests—poll the real state condition instead (fixed delays are allowed ONLY when testing explicit debounce/throttle timing, after awaiting the trigger, with an explanatory comment):
  ```ts
  async function waitFor<T>(predicate: () => T | null | undefined, label: string, timeoutMs = 5000): Promise<T> {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const value = predicate();
      if (value) return value;
      await new Promise((r) => setTimeout(r, 10));
    }
    throw new Error(`Timed out after ${timeoutMs}ms waiting for ${label}`);
  }
  ```

## 5. Iron Law #2 — Systematic Root-Cause Debugging & 3-Fix Stop

- **IRON LAW:** **NO FIXES WITHOUT ROOT-CAUSE INVESTIGATION FIRST.** Symptom patches are failure.
- **DO** complete all 4 phases in order, even under deadline pressure:
  1. **Investigate:** Read full stack traces and errors; reproduce deterministically; inspect recent `git diff`, env, and config; in multi-layer flows (`API → service → DB → queue`), instrument **every boundary** to prove which layer fails; trace bad values backward up the call stack to their origin.
  2. **Compare Patterns:** Read a working reference in the same codebase completely (never skim); list every difference and hidden assumption.
  3. **Single-Variable Hypothesis:** State ONE explicit hypothesis (*"X fails because Y"*); test the smallest isolated edit; never bundle multiple speculative fixes; state *"I don't understand X"* instead of guessing.
  4. **Targeted Fix + 4-Layer Defense-in-Depth:** Write a failing reproduction test first, apply ONE root-cause fix (zero unrelated refactors), then make recurrence structurally impossible across all 4 layers:
     - *Layer 1 — Entry validation:* Reject malformed/empty inputs at the API/handler boundary.
     - *Layer 2 — Domain invariant:* Assert preconditions inside the owning service/domain function.
     - *Layer 3 — Environment guard:* Refuse destructive FS/DB ops outside temp/test targets when `NODE_ENV=test`.
     - *Layer 4 — Forensic logging:* Log structured context + stack trace immediately before high-risk mutations.
- **DO** enforce the **3-Fix Architectural Stop**: track failed fix attempts.
  - `< 3` failed attempts → return to Phase 1 with fresh evidence.
  - **`>= 3` failed attempts** (especially when each fix creates symptoms elsewhere or demands sprawling workarounds) → **STOP. Do NOT attempt Fix #4.** Escalate to reassess the underlying architecture with the CEO.

## 6. Plan Adherence, Rulings & Iron Law #3 (Fresh Evidence Gate)

- **DO** run a pre-flight `Produces` vs. `Consumes` interface check and switch to `feat/<task-id>` before the first edit—**NEVER** implement on `main`/`master`.
- **DO** keep throwaway spikes explicitly isolated/labeled; never promote spike code into production without returning through design and TDD gates.
- **DO** apply **Rulings, not stalls** inside an approved atomic task: pause only for (1) irreversible/destructive ops, (2) high-risk security/auth/payment changes (Rule 04 CEO sign-off), (3) external side effects (push/merge/publish), or (4) a broken plan where every path is a guess.
- **DO** resolve minor plan defects against `docs/03-tech-spec.md` and log every deviation explicitly—an unrecorded deviation is a secret decision:
  ```text
  Ruling: <decision> — <why> — <cost if wrong>
  ```
- **DO** honor all office approval gates (`01-prd`, `02-design`, `03-architect` Gate #1, `06-release-audit` Gate #3, and Rule 04 manual sign-off).
- **IRON LAW #3:** **NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE.**
- **DO** run the 5-step gate before every completion claim, commit, or QA handoff:
  1. **IDENTIFY** the exact commands proving the claim (`tsc --noEmit`, lint, full test suite, build).
  2. **RUN** them fresh in the current turn (never cite earlier runs).
  3. **READ** full output, exit code, and failure count.
  4. **VERIFY** output proves the exact claim (otherwise report actual failing state).
  5. **REPORT** strictly what fresh output proves.
- **DON'T** substitute proxy evidence or emit speculative phrases (*"should work"*, *"probably fixed"*, *"seems right"*, *"Done!"*) before fresh command output:

| Invalid Proxy | Why It Fails | Required Fresh Proof |
|---|---|---|
| Lint passes | Linter ≠ compiler or runtime | `tsc --noEmit` + full build exit 0 |
| Single test file passes | Misses cross-module regressions | Full project test suite exit 0 |
| Code edited | Edit ≠ verified bug fix | Re-run original failing symptom (RED → GREEN) |
| Subagent says "done" | Unverified self-report | Inspect `git diff` + run verification commands |
| Tests green | Tests ≠ full spec coverage | Line-by-line check against `docs/tasks/T*.md` |

## 7. Anti-Sycophancy Review Reception & Safe Branch Completion

- **DO** process external QA (`handoff/IN_qa.md`) and PR feedback through 6 factual steps:
  `READ completely → UNDERSTAND → VERIFY against repo reality → EVALUATE for this stack → RESPOND factually → IMPLEMENT one item at a time with fresh tests`.
- **DON'T** emit performative agreement (*"You're absolutely right!"*, *"Great catch!"*, *"Thanks for pointing that out!"*). State fixes factually (*"Fixed: guarded null cursor in `src/modules/orders/repo.ts:42`"*), or push back with code/test evidence if a suggestion breaks invariants or YAGNI. If pushback proves wrong, state the correction in one factual sentence.
- **DO** enforce **All-or-Nothing Clarification**: if any items in a multi-item review are unclear, STOP and clarify them before implementing the clearer items (fixes may be coupled).
- **DO** execute review fixes in strict order: `Clarify → [BLOCKER] → Simple fixes → Complex refactors`, testing each individually.
- **DON'T** downgrade a user-facing break to `[NIT]` because the spec was silent—grade by user impact, fix all `[BLOCKER]`/`[WARN]` items in one TDD-verified pass, and log deferred `[NIT]`s into the PR description.
- **DO** finish `feat/<task-id>` in strict sequence:
  1. Verify full test suite passes first (never offer merge/PR on red tests).
  2. Inspect `git status --porcelain -uall` for uncommitted/untracked files.
  3. Confirm the exact base branch (never assume `main` blindly).
  4. Present explicit integration options (Merge locally / Push & PR / Keep branch; Discard ONLY after explicit typed confirmation `discard`).
  5. On local merge, re-run the full test suite on the merged tree **before** deleting the feature branch.
- **DON'T** delete uncommitted or untracked files (`rm`, `git clean`, `git stash`, `git checkout`/`restore`, `git worktree remove --force`)—list them and ask; no answer means **keep them**.
- **DON'T** force-push without explicit human instruction—a rejected push signals remote divergence that must be inspected first.
