# Rule 01: Architecture, Clean Code & High Scale

## 1. Architecture & Boundaries
- Default architecture is **Modular Monolith** with strict internal module boundaries (e.g., `src/modules/<domain>/`).
- Cross-module access is ONLY allowed via a module's public interface/service. NEVER query another module's database tables directly.
- Separate business logic from framework/DB handlers (Clean/Hexagonal ports & adapters).
- Keep functions small, deterministic, and typed. TypeScript `strict: true` is mandatory. NEVER use `any`, `@ts-ignore`, or silent empty `catch {}` blocks.

## 2. Third-Party Isolation (Adapter Pattern)
- NEVER call third-party SDKs (payments, shipping, email, SMS, storage, video, LLMs) directly inside routes or business logic.
- Every external provider MUST sit behind a typed interface inside `src/integrations/<category>/` so providers can be swapped in one file.
- Every external call MUST define explicit `timeout`, bounded `retry` with jitter (only on idempotent/safe errors), and graceful fallback/circuit-breaking.

## 3. Tech Stack & ADR Gate
- Follow the Golden Stack (PostgreSQL default, Redis for cache/locks/queues, Object Storage + CDN for media, dedicated HLS service for video).
- NEVER store user uploads/media on the app server disk or inside DB blobs.
- Before adding any new dependency, DB, or third-party service, document a 10-line ADR using `.office/templates/ADR_TEMPLATE.md` (why, cost at 10k & 100k users, fallback plan).

## 4. Database, Concurrency & Scale (Zero-Crash Rules)
- Mandatory Connection Pooling (Supavisor/PgBouncer) in production.
- **NO `Read-Then-Write`** for money, stock, bookings, or quotas. Use atomic DB transactions with row locking (`SELECT ... FOR UPDATE`) or atomic SQL RPCs.
- All state-changing APIs (especially checkout/payments/webhooks) MUST support `Idempotency-Key`.
- NEVER use `SELECT *` in production queries. Every list query MUST enforce Pagination (cursor or bounded limit).
- Every `WHERE`, `JOIN`, and `ORDER BY` hot column MUST have a verified SQL index. Prevent N+1 queries.
- Apply Rate Limiting on all auth and public endpoints. Move heavy tasks (emails, media processing, webhooks, AI jobs) to background queues.