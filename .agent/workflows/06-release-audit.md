---
description: SRE / Ops - Production readiness, observability, and k6 load test verification
---
1. Read `.agent/rules/04-prod-observability.md` and `docs/03-tech-spec.md`.
2. Verify all 6 production eyes: Sentry config, structured JSON logging (no `console.log`/secrets), `/api/health` endpoint, OpenTelemetry/traces, uptime target, and Telegram business alert hooks.
3. Update `tests/load/k6-template.js` with the project's real critical endpoints and auth flow.
4. Generate `docs/release-checklist.md` with exact rollback commands and wait for CEO Gate #3 sign-off.