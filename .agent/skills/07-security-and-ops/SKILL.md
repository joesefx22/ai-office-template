---
name: 07-security-and-ops
description: Trail of Bits offensive security auditing methodology (invariant mapping, sharp-edge elimination, fail-closed defaults, differential blast-radius review, variant analysis, post-patch validation) paired with Sentry secret-safe serialization, error-tracking hygiene, issue triage, and OpenTelemetry trace/sampling discipline.
---

# Offensive Security Auditing & Production Observability Ops

Operationalizes `.agent/rules/03-adversarial-qa.md` (5 attack vectors, `[BLOCKER]`/`[WARN]`/`[NIT]`) and `.agent/rules/04-prod-observability.md` (6 production eyes, k6, rollback). PostgreSQL locking/RLS SQL specifics live in `06-postgres-scale`; this skill defines **Trail of Bits offensive auditing** and **secret-safe, low-noise Sentry error tracking & OTel tracing**.

## 1. Context-First Entry-Point & Invariant Mapping (Before Hunting)

- **DO** map 4 structural foundations before hunting bugs in unfamiliar or high-risk code:
  1. All **entry points** (HTTP routes, Server Actions, webhooks, queue consumers, cron jobs).
  2. **Caller trust levels** (anonymous, authenticated user, lower-role org member, admin, external webhook).
  3. **Persistent state** (DB tables, Redis cache entries, session stores).
  4. **Black-box external calls** (payment, shipping, auth, LLM APIs).
- **DO** trace every callee and middleware chain—including error and early-return paths—never trust a function name (`validateUser()`, `sanitize()`).
- **DO** mark any assumed precondition lacking concrete code enforcement as `establishedBy: nothing found`—that list is your primary audit queue. Replace hedging (*"probably"*, *"should"*) with exact `file:line` citations or an explicit Open Question.
- **DO** classify every state-changing entry point as *Public*, *Role-Restricted* (verify decorator/middleware internals), *Internal/Service-Only* (must verify cryptographic caller identity/HMAC; an unsigned webhook route is **Public**), or *Review Required* (dynamic trust lists). Never mistake feature flags or maintenance checks for privilege guards.
- **DO** score spec-to-code divergence by real consequence (`implemented`, `partial`, `contradicted`, `stronger-than-spec`, `absent`, `undecidable`): **`partial` enforcement** (holds on happy paths, fails on one reachable branch) is the highest-value bug class; record exact searches tried before declaring `absent`.
- **DON'T** confuse monitoring with enforcement: only code that blocks, rejects, or throws enforces an invariant (`Enforced by:`); logging or alerting is `Monitored by:` only.

## 2. Sharp-Edge Elimination & Fail-Closed Defaults

Reject *"it's documented"* or *"the default is safe"*. Design every security boundary as a pit of success.

- **DON'T** allow tokens, payloads, or callers to choose cryptographic primitives (`alg: none`, RS256→HS256 key confusion, ECB/CBC mode flags). Hardcode one vetted primitive (AES-256-GCM / ChaCha20-Poly1305 / Ed25519 / Argon2id), generate nonces internally, and use branded/semantic types so key/nonce/ciphertext buffers cannot be swapped.
- **DO** enforce **both minimum AND maximum bounds** plus explicit allowlists in security constructors/configs at startup—safe defaults never protect against bad overrides (`{ otpLifetime: 0, maxAttempts: -1, hashAlgo: 'md5' }`).
- **DO** probe `0`, `-1`, `""`, `null`, `undefined`, and `[]` on every security boundary:
  - `timeout: 0`, `lifetime: 0`, or `maxAttempts: 0/-1` must throw—never mean "infinite / disable limit".
  - Block null/empty equality bypasses (`order.ownerId === currentUser.id` when both are `null` on guest records; `"" === ""`).
  - Missing key/policy/role inputs must fail-closed—never skip verification (`if (!pubKey) return true`).
  - Ban double-negative flags (`disable_auth: false`), stringly-typed booleans (`verify_ssl: "false"` is truthy in JS/Python), and comma-separated role strings (`"admin"` substring matching `"readonly_admin_viewer"`).
- **DO** enforce the **Crash-on-Missing-Secret Rule** and **Timing-Safe Comparison** (never `===` on HMAC/API keys/CSRF tokens):
  ```ts
  // DO: crash at boot if missing; constant-time digest compare
  const SECRET = process.env.WEBHOOK_SECRET;
  if (!SECRET) throw new Error("FATAL: WEBHOOK_SECRET is required");

  export function verifySig(expectedHex: string, actualHex: string): boolean {
    const a = Buffer.from(expectedHex, "utf8");
    const b = Buffer.from(actualHex, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  ```
- **DON'T** ship fail-open defaults: never write `env.JWT_SECRET || 'dev-secret'`, `env('REQUIRE_AUTH', 'false') === 'true'`, `ALLOWED_ORIGINS = '*'`, arbitrary `Origin` reflection with `Credentials: true`, or `null` origin allowlists.
- **DO** default cookies to `HttpOnly; Secure; SameSite=Lax/Strict`, keep TLS `rejectUnauthorized: true`, and disable `DEBUG`, GraphQL introspection/playground, SQL driver errors, and `X-Powered-By` in production.
- **DO** use CSPRNG (`crypto.randomBytes`/`getRandomValues`, Python `secrets`) exclusively for security values, hash against a dummy password on unknown-user login for uniform timing, reject passwords over bcrypt's 72-byte ceiling, and regenerate session IDs on every auth/privilege change.
- **DO** eliminate JS/TS & Web/API sharp edges:
  - Use `===` only; block `__proto__`/`constructor`/`prototype` in merges (`Object.create(null)`/`Map`); audit ReDoS nested quantifiers; never trust TS `as Type` assertions for runtime security; never omit `await` before async guards.
  - Bind mutations through explicit allowlisted DTOs (never spread `req.body` into ORM `.update()`), project explicit response DTOs, enforce server-side state machines (`VALID_TRANSITIONS`) using DB clock (`NOW()`), and verify tenant membership + query scoping on every route including nested child resources (`/orgs/:orgId/...`).
- **DO** harden SSRF, WebSockets, LLMs, and Containers:
  - *SSRF:* Prefer domain allowlists (`http`/`https` only); otherwise resolve DNS and block IPv4/IPv6 loopback (`127.0.0.0/8`, `::1`, `::ffff:127.0.0.1`), RFC1918, and cloud metadata (`169.254.169.254`), reject redirects (`redirect: 'error'`) or re-validate every hop, pin resolved IP against DNS rebinding, and enforce IMDSv2.
  - *WebSockets & LLMs:* Validate WebSocket `Origin` + per-message schemas; isolate untrusted prompt text with strict delimiters, validate model outputs before tool execution, and never inject secrets into prompt context.
  - *Docker:* Non-root `USER 1000:1000`, digest-pinned minimal base image, `read_only: true`, `cap_drop: [ALL]`, BuildKit `--mount=type=secret` (never `ENV`/`ARG`/`COPY` secrets), never mount the Docker socket.

## 3. Differential Review, Variant Sweeps, Triage & CI Supply Chain

- **DON'T** lower rigor for *"small PRs"* (Heartbleed was 2 lines) or *"pure refactors"* (treat refactors as HIGH risk until proven invariant-preserving).
- **DO** score diffs by domain risk + caller blast radius, and elevate risk one tier whenever tests are missing or unchanged:

| Change Domain / Risk | Caller Blast Radius | Required Audit Depth |
|---|---|---|
| **HIGH:** Auth/authz, crypto, money, external I/O, guard removals | `21–50` (HIGH) / `50+` (CRIT) | P0 deep context, full caller trace, 5-step adversarial exploit model |
| **MEDIUM:** Business logic, state transitions, new public APIs | `6–20` (MED) | Caller check + invariant verification (elevate to HIGH if untested) |
| **LOW:** Docs, comments, pure CSS styling | `1–5` (LOW) | Spot-check for accidental logic or security config drift |

- **DO** run `git log -S` / `git blame` on every removed guard or re-added code block—removing a prior `"fix"`/`"security"`/`"CVE"` check is an immediate `[BLOCKER]` regression.
- **DO** run a **Repo-Wide Variant Analysis Sweep** on every confirmed bug (never stop at instance #1):
  1. Write the root-cause formula: `[UNTRUSTED DATA]` → `[DANGEROUS SINK]` without `[GUARD]`.
  2. Expand across 4 axes from the repo root: **related identifiers** (`userId`/`ownerId`/`tenantId`), **boolean inversions/fall-throughs**, **`null`/`""`/`0` edge types**, and **name-vs-behavior mismatches** (`deny*`/`validate*`).
  3. Climb one change at a time (`L0 exact` → `L1 metavars` → `L2 structural` → `L3 taint`); stop generalizing if FP exceeds 50% (CI blocking rules require `< 5%` FP). Flag unprotected uncalled code as latent risk.
- **DO** pass every candidate finding through **6 True-Positive Verification Gates** before filing:
  1. *Process:* Full source→sink flow traced (not isolated grep matching).
  2. *Reachability:* Attacker reaches and controls the untrusted input.
  3. *Real Impact:* Auth bypass, privesc, RCE, exfil, or financial/state corruption.
  4. *Executable PoC:* Concrete request/test proving trigger + impact.
  5. *Math/Bounds Proof:* Earlier checks do not mathematically preclude exploitation.
  6. *Environment Check:* Framework auto-escaping, parameterized ORM, or middleware does not fully block it (check exploit chains too).
- **DO** filter automated scanner/CVE reports with the **7 Vulnerability Triage Brocards**:
  - *B1 Threat Model:* No vulnerability without explicit attacker + capability + action + harm.
  - *B2 No Exploit from the Heavens:* Required attacker privilege must be `<` exploit gain.
  - *B3 Reachable in Usage:* Code path must be reachable in actual deployment/runtime.
  - *B4–B5 Standard / Documented Behavior:* Not a library bug unless it broke a promised guarantee (downstream misuse belongs to the caller).
  - *B6 Cure vs. Disease:* Weigh fix blast radius/disruption against practical risk.
  - *B7 Evidence Over Authority:* Strip CVE/CVSS hype—judge strictly on technical proof.
- **DO** require **Post-Patch Validation** beyond *"old PoC stopped failing"*:
  1. Prove the security test **fails on the vulnerable base** on the actual assertion (not a setup/import crash) and **passes on the patch**.
  2. Add **>= 1 independent root-cause variant test** (sibling endpoint, error path, or boundary value—not cosmetic payload tweaks).
  3. Run non-security regression and adjacent-security checks.
- **DO** harden CI/CD and dependencies:
  - Audit real lockfiles (`npm audit`/`pip-audit`, never fabricate CVE status—mark unavailable data `unassessable`) and inspect `preinstall`/`postinstall` hooks (`npm ci --ignore-scripts` where viable).
  - Ban `pull_request_target` + fork head checkout ("Pwn Request") and never interpolate `${{ github.event.* }}` inside shell `run:` blocks (pass via `env:`).
  - Pin third-party GitHub Actions to 40-char SHAs in privileged jobs (watch for runtime `curl | bash`), and guard agentic CI workflows against prompt injection via issue/PR text, build logs, or wildcard allowlists (`allowed_non_write_users: "*"`).

## 4. Secret-Safe Serialization (Two-Change Telemetry Leak Defense)

Secrets usually leak via **two separate commits**: a *Holder* (auto-serializing object carrying a credential) + a *Sink* (logger, Sentry context/breadcrumbs, OTel span, cache, or error wrapper). Always harden **both sides** across the entire repo.

| Holder Mechanism | Safe Against `JSON.stringify`? | Safe Against `util.inspect` / pino / Sentry Normalizer? | Required Rule |
|---|---|---|---|
| TS `private` / `protected` | **NO** (compile-time only) | **NO** (walks own properties) | **NEVER** rely on TS visibility for secrets |
| JS `toJSON()` override | Yes | **NO** (ignored by inspect/pino/Sentry) | Partial only—never sole protection |
| JS `#private` / closure / `WeakMap` / `enumerable: false` | Yes | Yes | **DO** use for JS/TS secret holders (or split `secrets` object) |
| Python `Field(repr=False, exclude=True)` / `SecretStr` | Yes (`model_dump`) | Yes (`repr` / Sentry `include_local_variables`) | Still bypassed by `vars()`/`__dict__`/`pickle`—harden sinks or lazy `@property` |

- **DO** strip `error.config.headers.Authorization` from Axios/HTTP client errors before logging or Sentry capture.
- **DON'T** pass whole config/client objects or raw `args`/`**kwargs` into `Sentry.setContext`, `setExtra`, `captureException`, `span.setAttribute`, or structured loggers.
- **DO** enforce 3 rules at every generic telemetry/logging wrapper (scalar allowlist + key redaction + type-name fallback):
  ```ts
  const SECRET_KEY_RE = /secret|token|passw|api_?key|auth|cookie|dsn|hmac|credential/i;
  export function safeTelemetryContext(raw: Record<string, unknown>, allow: readonly string[]) {
    const out: Record<string, string | number | boolean | null> = {};
    for (const k of allow) {
      if (!(k in raw) || SECRET_KEY_RE.test(k)) continue;
      const v = raw[k];
      out[k] = v === null || typeof v !== "object" ? (v as string | number | boolean | null) : `[${v.constructor?.name ?? "Object"}]`;
    }
    return out;
  }
  ```
- **DO** add a regression test running credential-bearing objects through the **exact sink serializers** (`JSON.stringify`, `util.inspect`, Sentry serializer) asserting zero secret leakage.

## 5. Sentry Error Capture, Issue Triage & Distributed Tracing Ops

- **DO** fail-closed inside security `catch` blocks (return `false` / re-raise / 403/500, never `true` or silent `pass`), return generic RFC 7807 errors to clients while logging full context server-side, sanitize control chars (`\r`, `\n`) or emit strict JSON to prevent log injection, and emit structured **Security Audit Events** (login success/fail, MFA/role/password changes, `access_denied`, bulk exports, admin actions, API key create/revoke by ID only).
- **DON'T** send expected client/business errors (`400` validation, `401`/`403`, `404`, `429`) to `Sentry.captureException`—log them as structured `info`/`warn` and reserve Sentry quota for unexpected `5xx`, unhandled exceptions, invariant breaks, and circuit-breaker trips.
- **DO** configure Sentry SDK defense-in-depth: set `sendDefaultPii: false`, maintain `ignoreErrors`/`denyUrls` for browser extension/bot noise, and strip `Authorization`, `Cookie`, `Set-Cookie`, tokens in query strings, and auth/payment bodies in `beforeSend` and `beforeSendTransaction`.
- **DON'T** embed dynamic IDs, timestamps, or emails in error message strings (`Failed order 94821` splits into 10k duplicate issues)—use stable templates (`PaymentCaptureFailed`) + structured context, and set explicit `fingerprint` arrays (`['payment-timeout', provider, op]`) when generic wrappers (`AxiosError`, `DatabaseError`) mis-group unrelated failures.
- **DO** enforce strict **Tag vs. Context Cardinality**:
  - **Indexed Tags / Metric Labels:** Low-cardinality bounded enums ONLY (`env`, `service`, `route_template`, `tenant_tier`, `provider`). **NEVER** put `user_id`, `request_id`, `order_id`, or raw URLs in tags.
  - **User / Context / Span Attributes:** High-cardinality identifiers (`user_id`, `request_id`, `order_id`, `tenant_id`) as allowlisted scalars only.
- **DO** triage Sentry issues using strict archive vs. escalation rules (archive noise ONLY with **`untilEscalating`**, never `forever`; when in doubt, keep open):

| Signal / Category | Triage Action | Mandatory Guardrail |
|---|---|---|
| Top frame in `src/` or `app/` | **NEVER archive** — investigate | Even low volume can indicate a real regression |
| `ZodError` / schema mismatch or hydration error | **NEVER archive** — investigate | Indicates API contract drift or broken client tree |
| Issue with **User Feedback** or sudden volume spike | **NEVER archive** — prioritize | Sudden `0 → 1000/day` jump signals an active regression |
| Own-domain `Failed to fetch` or `<unknown>` `>= 1000` events | **NEVER archive** — escalate | Own-domain fetch failures signal outage; review high-vol `<unknown>` |
| Top frame in `node_modules/` / extension (`DarkReader`, `window.ethereum`) | Check **2nd frame down** first | Archive `untilEscalating` ONLY if our code didn't pass invalid state |
| Browser permission denial (`NotAllowedError`), corporate proxy HTML-for-JSON, single fluke (`<= 2` events, `> 30d` old) | Archive `untilEscalating` with category tag | Let `< 7d` new issues bake before archiving as flukes |

- **DO** engineer OTel/Sentry distributed tracing cleanly:
  - Propagate W3C `traceparent`/`tracestate` (and `sentry-trace`/`baggage`) across Browser → API → Queue payload → Worker → DB/External API.
  - Inject `trace_id` and `span_id` into every structured JSON log line so logs pivot directly to traces.
  - Name spans with **parameterized route templates** (`GET /api/orders/:id`), never raw IDs; instrument I/O boundaries only (never tight loops).
  - **DON'T** sample 100% of high-traffic prod traces—enforce route-aware sampling in `tracesSampler` (keep 100% of errors and slow `> P95` traces via tail sampling):
    ```ts
    tracesSampler({ name, parentSampled }) {
      if (parentSampled !== undefined) return parentSampled;
      if (/^GET \/(api\/health|metrics)$|^OPTIONS /.test(name)) return 0;
      if (/^POST \/api\/(checkout|webhooks\/)/.test(name)) return 1.0;
      return process.env.NODE_ENV === "production" ? 0.1 : 1.0;
    }
    ```
