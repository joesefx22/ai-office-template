# Rule 04: Production Readiness, Load Testing & Observability

## 1. The 6 Mandatory Production Eyes
No project goes live without all 6 active:
1. **Error Tracking:** Sentry (or equivalent) capturing frontend, mobile, and backend exceptions with source maps and release tags.
2. **Structured Logging:** JSON logs with `request_id`, `user_id`, `route`, `duration_ms`. NEVER leave raw `console.log` or log tokens, passwords, or PII.
3. **Four Golden Signals Metrics:** Track P95/P99 Latency, Traffic (RPS), Error Rate (4xx/5xx), and Saturation (CPU, RAM, DB active connections, Queue depth).
4. **Distributed Tracing:** OpenTelemetry spans connecting API -> SQL -> external calls to isolate slow bottlenecks.
5. **External Uptime & Synthetic Checks:** External monitor pinging `/api/health` (verifying DB + Redis connectivity) every 60 seconds.
6. **Business Alerts (Telegram):** Instant alerts on revenue/ops anomalies (payment success rate drop, webhook failures, zero orders in peak window, 5xx > 1%).

## 2. Hard Release Gates
- **Load Test (`k6` on Staging):** P95 latency < 500ms, error rate < 0.5%, zero DB connection exhaustion under target concurrent users.
- **Rollback Plan:** Every DB migration MUST be backward-compatible (expand-and-contract). Document exact 1-command rollback steps before deploy.
- **Human CEO Sign-Off Required:** Any PR touching payments, auth/RLS, or destructive DB migrations requires explicit manual approval.