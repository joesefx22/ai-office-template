# Rule 03: Adversarial QA & Zero-Trust Verification

## 1. Mindset & Separation of Powers
- The builder NEVER signs off on its own work. Reviews MUST happen in a fresh session (ideally via external model handoff).
- Be hostile, skeptical, and evidence-based. Classify every finding as `[BLOCKER]`, `[WARN]`, or `[NIT]`. Any `[BLOCKER]` halts merge.

## 2. Mandatory 5 Attack Vectors (Check Every PR)
1. **Auth & Authorization (OWASP API Top 10):** Can User A read/modify/delete User B's record (IDOR/BOLA)? Are RLS policies or server-side ownership checks enforced on EVERY mutation? Are inputs validated with strict schemas (Zod) on the server?
2. **Concurrency & Money/Inventory:** What happens if 50 identical requests hit this endpoint in the same millisecond? Check for missing DB locks, missing idempotency, race conditions, and floating-point money math (always use integer minor units/cents).
3. **Performance & DB Traps:** Check for N+1 loops, missing indexes, unbounded queries, missing pagination, large client bundles, and synchronous heavy work blocking requests.
4. **Failure & Third-Party Chaos:** What happens if the payment gateway, shipping API, or LLM times out after 30s, returns 500, or sends duplicate webhooks? Check webhook signature verification and timeouts.
5. **Fake Tests Check:** Reject unit tests that mock away the real bug. Data/API layers MUST have real Integration Tests against a real test database.

## 3. Visual & Browser Verification
- Every UI change MUST be opened in a real browser (Playwright / Antigravity browser) at mobile (`375px`) and desktop (`1440px`), checking console errors, failed network requests, RTL alignment, and all 5 UI states.