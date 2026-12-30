---
name: 06-postgres-scale
description: Production PostgreSQL indexing, connection pooling, concurrency/locking, Row-Level Security (RLS) performance, schema craft, and query diagnostics. Use when designing schemas, writing migrations, tuning SQL queries, configuring Supavisor/PgBouncer, or implementing multi-tenant RLS policies.
---

# PostgreSQL Scale, Indexing, Concurrency & RLS

Operationalizes `.agent/rules/01-architecture-scale.md` (pooling, locking, indexing, pagination), `.agent/rules/03-adversarial-qa.md` (RLS ownership, integer minor-unit money), and `.agent/rules/04-prod-observability.md` (backward-compatible migrations) with concrete PostgreSQL mechanics.

## 1. Indexing Craft & Zero-Downtime Rollout

- **DO** explicitly index **every Foreign Key column**—PostgreSQL does **NOT** auto-index FKs. Missing FK indexes force sequential child scans on JOINs and full child-table locks/scans on parent `DELETE` cascades (`10–100x` slowdown). Audit missing FK indexes with:
  ```sql
  SELECT conrelid::regclass AS table_name, a.attname AS fk_column
  FROM pg_constraint c
  JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
  WHERE c.contype = 'f'
    AND NOT EXISTS (
      SELECT 1 FROM pg_index i
      WHERE i.indrelid = c.conrelid AND a.attnum = ANY(i.indkey)
    );
  ```
- **DO** order composite index columns **equality (`=`) first, range (`>`, `<`, `BETWEEN`) last** (leftmost prefix rule; `5–10x` faster than merging single-column indexes):
  ```sql
  CREATE INDEX CONCURRENTLY orders_status_created_idx ON orders (status, created_at);
  -- Uses index: WHERE status = 'pending' AND created_at > now() - interval '7 days'
  -- Misses index: WHERE created_at > now() - interval '7 days' alone
  ```
- **DO** build **covering indexes (`INCLUDE`)** for hot read paths to unlock Index-Only Scans (`2–5x` faster, zero heap table fetches):
  ```sql
  CREATE INDEX CONCURRENTLY orders_status_cov_idx ON orders (status) INCLUDE (customer_id, total_minor);
  ```
- **DO** use **partial indexes (`WHERE`)** for skewed or soft-deleted tables (`5–20x` smaller indexes, faster writes); hot queries MUST include the matching predicate:
  ```sql
  CREATE INDEX CONCURRENTLY users_active_email_idx ON users (email) WHERE deleted_at IS NULL;
  ```
- **DO** match the PostgreSQL index access method strictly to your operator class (`10–100x` gains):

| Access Method | Operators / Use Case | Key Engineering Note |
|---|---|---|
| **B-tree** (default) | `=`, `<`, `>`, `BETWEEN`, `IN`, `IS NULL` | Cannot accelerate JSONB `@>`; use expression index `((attrs->>'brand'))` for one key |
| **GIN (`jsonb_path_ops`)** | JSONB `@>` containment only | **`2–3x` smaller** than default `jsonb_ops` (which also covers `?`, `?&`, `?\|`) |
| **GIN (arrays / FTS)** | Array overlap, stored `tsvector` (`@@`) | `100x` faster than leading-wildcard `LIKE '%term%'` |
| **BRIN** | Huge append-only / time-series (`created_at`) | `10–100x` smaller than B-tree on physically ordered tables |
| **GiST / Hash** | PostGIS/ranges/KNN (`GiST`); exact `=` tokens (`Hash`) | Choose only when workload matches operator class |

- **DON'T** run leading-wildcard `LIKE '%term%'` on large tables—add a stored generated `tsvector` column + GIN index + `@@ to_tsquery(...)`.
- **DON'T** run plain `CREATE INDEX` on live production tables (blocks concurrent writes). Always use **`CREATE INDEX CONCURRENTLY`** outside an explicit `BEGIN`/`COMMIT` transaction block.

## 2. Connection Pooling, Sizing & Timeouts

- **DO** size pools deliberately—each direct Postgres backend process consumes **1–3 MB RAM** (500 unpooled clients ≈ 1 GB RAM + context-switch thrashing):
  - Pooler `pool_size = (CPU_cores * 2) + spindle_count` (e.g., 4 cores → `pool_size = 10` serving 500+ concurrent clients).
  - Cap Postgres `max_connections` practically at **100–200** (hard ceiling `(RAM_MB / 5MB) - reserved`).
  - Bound `work_mem * max_connections <= 25% of RAM` (e.g., `8MB * 100` on 4 GB RAM).
  - Audit live slot distribution via `SELECT count(*), state FROM pg_stat_activity GROUP BY state;`.
- **DO** run web/serverless apps in **Transaction Mode** (Supavisor/PgBouncer port `6543`) so backend slots return immediately on `COMMIT`. Reserve **Session Mode** (port `5432`) strictly for `TEMP TABLE`s, session `SET`, or session advisory locks.
- **DON'T** enable driver-managed named prepared statements in Transaction-mode pooling—subsequent `EXECUTE` calls land on another backend and crash with `prepared statement "..." does not exist`.
- **DO** disable named prepared statements in Transaction mode (`postgres.js`/`pg`: `{ prepare: false }`, JDBC: `prepareThreshold=0`), use unnamed protocol statements, or `DEALLOCATE` inside the same transaction.
- **DO** enforce hard timeout ceilings (reclaims 30–50% of leaked connections and kills zombie lock holders):
  ```sql
  ALTER SYSTEM SET idle_in_transaction_session_timeout = '30s';
  ALTER SYSTEM SET idle_session_timeout = '10min';
  SELECT pg_reload_conf();
  -- Per-transaction guard:
  SET LOCAL statement_timeout = '5s';
  ```
  On PgBouncer, pair with `server_idle_timeout = 60` and `client_idle_timeout = 300`.

## 3. Concurrency, Locking & High-Throughput Data Access

- **DON'T** run external HTTP, payment, or webhook calls inside an open `BEGIN ... COMMIT` transaction holding row locks. Execute external I/O first, then open a millisecond-short transaction (`3–5x` throughput) with a guarded state transition (`WHERE id = $1 AND status = 'pending' RETURNING *`).
- **DO** prevent deadlocks on multi-row mutations (transfers, inventory reservations) by locking rows in **deterministic ascending key order** (or using a single atomic `UPDATE` with `CASE`):
  ```sql
  BEGIN;
  SELECT id FROM accounts WHERE id IN ($1, $2) ORDER BY id FOR UPDATE;
  UPDATE accounts SET balance_minor = balance_minor - $3 WHERE id = $1;
  UPDATE accounts SET balance_minor = balance_minor + $3 WHERE id = $2;
  COMMIT;
  ```
  Enable `log_lock_waits = on`, `deadlock_timeout = '1s'`, and monitor `pg_stat_database.deadlocks`.
- **DO** claim DB-backed job queues with **`FOR UPDATE SKIP LOCKED`** (`10x` worker throughput, zero head-of-line blocking):
  ```sql
  UPDATE jobs
  SET status = 'processing', worker_id = $1, started_at = now()
  WHERE id = (
    SELECT id FROM jobs WHERE status = 'pending'
    ORDER BY created_at LIMIT 1
    FOR UPDATE SKIP LOCKED
  )
  RETURNING *;
  ```
- **DO** use **transaction-scoped advisory locks** (`pg_advisory_xact_lock(hashtext('key'))` / `pg_try_advisory_xact_lock(...)`) for app-level mutual exclusion—auto-releases on `COMMIT`/`ROLLBACK` and works cleanly under Transaction-mode pooling.
- **DON'T** call session-level `pg_advisory_lock()` through a Transaction-mode pooler (leaks locks onto recycled backend connections).
- **DO** replace SELECT-then-INSERT races with atomic `INSERT ... ON CONFLICT (col1, col2) DO UPDATE SET ... RETURNING *` (or `DO NOTHING` for idempotent deduplication).
- **DON'T** paginate deep lists with `OFFSET` (`OFFSET 200000` still scans and discards 200k rows). Use **keyset/cursor pagination** backed by a matching composite index (`(created_at, id)`):
  ```sql
  SELECT id, title, created_at FROM products
  WHERE (created_at, id) > ($1, $2)
  ORDER BY created_at, id
  LIMIT 20;
  ```
- **DO** eliminate N+1 loops with `WHERE user_id = ANY($1::bigint[])` or `LEFT JOIN`, and batch bulk writes with multi-row `INSERT ... VALUES` (~1,000 rows/batch) or `COPY ... FROM STDIN`.

## 4. Row-Level Security (RLS) & Least-Privilege Hardening

- **DO** enable **AND force** RLS on every tenant/user-owned table so table owners cannot silently bypass policies, and scope every policy to explicit roles (`TO authenticated`):
  ```sql
  ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
  ALTER TABLE orders FORCE ROW LEVEL SECURITY;
  ```
- **DON'T** call `auth.uid()` or `current_setting(...)` bare inside RLS policies—Postgres re-evaluates it **once per row** (1M calls on 1M rows).
- **DO** wrap auth/context calls in a scalar subquery **`(SELECT auth.uid())`** so Postgres evaluates it once per query as a cached `InitPlan` (**`100x+` speedup**), **AND index every column referenced in `USING` / `WITH CHECK`**:
  ```sql
  CREATE INDEX CONCURRENTLY orders_user_id_idx ON orders (user_id);
  CREATE POLICY orders_owner_select ON orders
    FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);
  ```
- **DO** replace correlated joins and RLS-on-RLS recursion in team/tenant policies with a strictly hardened `SECURITY DEFINER` helper:
  1. Place in a non-exposed **`private` schema** (never `public`).
  2. Pin **`SET search_path = ''`** and schema-qualify every table (`public.team_members`).
  3. Check the caller internally using `(SELECT auth.uid())`.
  4. `REVOKE EXECUTE` from `PUBLIC, anon, authenticated, service_role` so clients cannot call it directly as an RPC.
  5. Wrap the policy call in `(SELECT private.is_team_member(team_id))`:
  ```sql
  CREATE OR REPLACE FUNCTION private.is_team_member(p_team_id bigint)
  RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (
      SELECT 1 FROM public.team_members
      WHERE team_id = p_team_id AND user_id = (SELECT auth.uid())
    );
  $$;
  REVOKE EXECUTE ON FUNCTION private.is_team_member(bigint)
    FROM PUBLIC, anon, authenticated, service_role;

  CREATE POLICY team_orders_select ON orders
    FOR SELECT TO authenticated
    USING ((SELECT private.is_team_member(team_id)));
  ```
- **DON'T** connect application services as superuser or leave default `public` schema grants (`REVOKE ALL ON SCHEMA public FROM PUBLIC`). Split `NOLOGIN` capability roles (`app_readonly`, `app_writer` with `SELECT, INSERT, UPDATE` + `USAGE ON SEQUENCE`, omitting `DELETE` unless needed) inherited by a dedicated `LOGIN` role.

## 5. Schema Craft, Safe Migrations & Query Diagnostics

- **DO** pick B-tree-friendly primary keys: `bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY` (default, 8 bytes, sequential) or time-ordered **UUIDv7** / ULID for distributed/external IDs.
- **DON'T** use random UUIDv4 (`gen_random_uuid()`) as PK on high-volume tables—random writes fragment B-tree leaf pages and thrash buffer cache.
- **DO** choose compact, unambiguous types: `bigint` (never 32-bit `int`), `text` (same perf/storage as `varchar(255)`), `timestamptz` (never `timestamp` without timezone), `boolean`, and **`bigint` integer minor units** for money (Rule 03; use `numeric(p,s)` only for fractional FX/rates—never `float`/`double precision`).
- **DO** enforce lowercase unquoted `snake_case` identifiers everywhere (quoted `"camelCase"` breaks raw SQL and tooling forever).
- **DON'T** write `ADD CONSTRAINT IF NOT EXISTS` in migrations (invalid Postgres syntax → `SQLSTATE 42601`). Guard idempotently via `pg_constraint`:
  ```sql
  DO $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = 'orders_ext_id_uq' AND conrelid = 'public.orders'::regclass
    ) THEN
      ALTER TABLE public.orders ADD CONSTRAINT orders_ext_id_uq UNIQUE (external_id);
    END IF;
  END $$;
  ```
- **DO** partition append-only/event tables exceeding **~100M rows** (`PARTITION BY RANGE (created_at)`) so retention drops partitions instantly (`DROP TABLE`) instead of multi-hour `DELETE` + vacuum bloat.
- **DO** verify hot queries with `EXPLAIN (ANALYZE, BUFFERS)` and act on every plan red flag:

| Plan Red Flag | Root Cause | Concrete Fix |
|---|---|---|
| `Seq Scan` on large table | Missing index or stale stats | Add targeted index + `ANALYZE <table>` |
| High `Rows Removed by Filter` | Weak selectivity / wrong column order | Composite (equality→range) or partial index |
| `Buffers: read >> hit` | Cold cache / undersized memory | Covering `INCLUDE` index or tighter projection |
| High-loop `Nested Loop` | N+1 join plan / stale row estimates | Index join FK + `ANALYZE`; batch with `ANY($1)` |
| `Sort Method: external merge` | Disk spill (`work_mem` exceeded) | Index the `ORDER BY` column or tune `work_mem` |

- **DO** enable `pg_stat_statements` to rank top slow queries (`total_exec_time DESC`, `mean_exec_time > 100`), run `ANALYZE <table>;` right after bulk loads/migrations, and tighten autovacuum on high-churn tables (defaults 20%/10% lag on large tables):
  ```sql
  ALTER TABLE orders SET (
    autovacuum_vacuum_scale_factor = 0.05,
    autovacuum_analyze_scale_factor = 0.02
  );
  ```
