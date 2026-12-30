---
name: 05-web-perf-edge
description: Core Web Vitals diagnostics and browser/network delivery optimization plus Cloudflare R2 object storage and Cloudflare Queues engineering. Use when auditing CWV (LCP, INP, CLS, TTFB), configuring CDN/asset delivery, or implementing R2 storage and Queue background workers behind src/integrations/ adapters.
---

# Core Web Vitals & Edge Delivery (Cloudflare R2 / Queues)

Complements `.agent/rules/01-architecture-scale.md` (Adapter Pattern, Object Storage + CDN, Background Queues), `.agent/rules/04-prod-observability.md`, and `04-frontend-react-perf`. Keep React/Next.js code patterns in `04-frontend-react-perf`; apply this skill for browser/network CWV, Cloudflare R2, and Cloudflare Queues.

## 1. Core Web Vitals Targets & Evidence-First Diagnostics

### Target Budgets (75th Percentile / Cold-Load Trace)

| Metric | Good | Needs Work | Poor | Primary Engineering Lever |
|---|---|---|---|---|
| **TTFB** | `< 800ms` | `< 1.8s` | `> 1.8s` | Edge/CDN caching, DB latency, redirect removal |
| **FCP** | `< 1.8s` | `< 3.0s` | `> 3.0s` | Critical CSS, eliminating render-blocking `<head>` assets |
| **LCP** | `< 2.5s` | `< 4.0s` | `> 4.0s` | SSR hero discovery, `fetchpriority="high"`, AVIF/WebP |
| **INP** | `< 200ms` | `< 500ms` | `> 500ms` | Splitting `> 50ms` long tasks, main-thread yielding |
| **TBT** | `< 200ms` | `< 600ms` | `> 600ms` | Lab proxy for main-thread JS blocking |
| **CLS** | `< 0.1` | `< 0.25` | `> 0.25` | Reserved geometry (`aspect-ratio`), metric-matched fonts |
| **Speed Index** | `< 3.4s` | `< 5.8s` | `> 5.8s` | Above-the-fold visual completeness |

### 5-Phase Evidence-First Audit Protocol
- **DO** run all 5 diagnostic phases on cold load before proposing optimizations:
  1. **Cold-Load Trace:** Reload with cache bypassed and record performance trace.
  2. **Extract 5 CWV Insights:** Inspect `LCPBreakdown` (4 sub-parts), `CLSCulprits`, `RenderBlocking`, `DocumentLatency`, and `NetworkRequestsDepGraph`.
  3. **Network Request Audit:** Inspect `Document`, `Script`, `Stylesheet`, `Font`, and `Image` payloads for missing compression, missing/weak `Cache-Control`/`ETag`, late-discovered chains, and oversized transfers.
  4. **A11y Quick-Check:** Verify no duplicate ARIA IDs, broken focus rings, or unnamed interactive controls.
  5. **Build Config Audit:** Check bundler tree-shaking (`mode: 'production'`, `sideEffects`), Tailwind CSS purging, oversized `core-js`/polyfill targets (`browserslist`), Brotli/Gzip, and disabled public prod source maps.
- **DO** rank fixes strictly by quantified ms/byte savings and **skip `0ms`-impact findings**. If a page already measures `LCP ~200ms` and `CLS = 0`, state it is healthy—never invent busywork.
- **DO** write surgical prescriptions (`"Convert hero.png (450KB) to AVIF/WebP + add fetchpriority='high'"`), never generic filler (`"optimize images"`).
- **DON'T** recommend removing `<link rel="preconnect">` without confirming across the full network trace that **zero** requests (including late-loaded assets) hit that origin.

### Browser, Asset & HTTP Delivery Rules
- **DO** attack all 4 LCP sub-parts systematically:
  1. *TTFB:* Cache public HTML/API at the edge, remove redirect chains, emit `103 Early Hints` for critical CSS/fonts/hero.
  2. *Resource discovery delay:* Emit the LCP image URL in initial SSR HTML (never hidden behind JS hydration or CSS `background-image`); add `<link rel="preload" as="image" href="..." fetchpriority="high">` if late-discovered.
  3. *Resource load duration:* Serve **AVIF/WebP** with responsive `srcset`/`sizes` and **`fetchpriority="high"`** on the single LCP `<img>`.
  4. *Element render delay:* Inline critical CSS; load non-critical `<head>` JS with `defer`/`async`/`type="module"` and defer non-critical CSS.
- **DON'T** set `loading="lazy"` on above-the-fold or LCP images.
- **DO** keep INP `< 200ms` by breaking `> 50ms` main-thread long tasks with `await scheduler.yield()` (fallback `setTimeout(0)`), offloading heavy parsing/compute to Web Workers, and deferring non-essential third-party scripts.
- **DO** hold CLS `< 0.1` by specifying explicit `width`/`height` or CSS `aspect-ratio` on every image, video, embed, and skeleton; never inject banners or toasts above existing viewport content without pre-reserved height; animate only `transform` and `opacity`.
- **DO** self-host subsetted WOFF2 fonts (separate Latin/Arabic `unicode-range` subsets), preload only primary above-the-fold weights (`<link rel="preload" as="font" type="font/woff2" crossorigin>`), and combine `font-display: swap` (or `optional`) with metric-matched fallback overrides (`size-adjust`, `ascent-override`, `descent-override`).
- **DO** enforce explicit caching and compression headers:
  - Content-hashed static assets: `Cache-Control: public, max-age=31536000, immutable`.
  - Public edge-cacheable HTML/API: `Cache-Control: public, s-maxage=<ttl>, stale-while-revalidate=<swr>` + `ETag` / `Last-Modified` + Brotli (`br`)/Gzip.
  - Authenticated or per-user responses: `Cache-Control: private, no-store`. **NEVER** leak user-specific responses into shared CDN caches.

## 2. Cloudflare R2 Object Storage (`src/integrations/storage/`)

Wrap all R2 operations behind a provider-agnostic port in `src/integrations/storage/r2.adapter.ts` (Rule 01)—business modules in `src/modules/` never import `@aws-sdk/client-s3` or access `env.MY_BUCKET` directly:
```ts
export interface ObjectStoragePort {
  createPresignedUploadUrl(key: string, contentType: string, maxBytes: number, ttlSec: number): Promise<string>;
  getObjectStream(key: string, onlyIf?: Headers): Promise<{ status: 200 | 304 | 404; body?: ReadableStream; etag?: string }>;
  putObjectStream(key: string, body: ReadableStream, opts: { contentType: string; cacheControl: string; ifNoneMatch?: boolean }): Promise<boolean>;
  deleteObjects(keys: string[]): Promise<void>;
}
```

### Access Paths, Auth & CDN Delivery
- **DO** use native **R2 Bucket Bindings** (`env.BUCKET.get/put/head/delete/list`) inside Cloudflare Workers (direct in-process, zero REST overhead).
- **DON'T** call the Cloudflare REST API (`api.cloudflare.com/client/v4/...`) from inside a Worker.
- **DO** use the **S3-compatible API** (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`, SDK **`region: "auto"`**) from external backends (Node/Next.js) or to mint **SigV4 Presigned URLs** (Workers R2 bindings cannot natively mint presigned URLs—use `@aws-sdk/s3-request-presigner` or lightweight `aws4fetch`).
- **DO** verify caller authorization for the exact object key and verb (`GET`/`PUT`/`HEAD`/`DELETE`) **before** proxying an object or minting a presigned URL—validating a key regex is NOT authorization.
- **DO** scope presigned URLs tightly (max allowed is 7 days / `604,800s`; keep browser uploads to **5–15 min**), sign expected `Content-Type`/`Content-Length`, and restrict R2 API tokens to least-privilege bucket + operation permissions.
- **DO** configure bucket CORS JSON (`AllowedOrigins`, `AllowedMethods`, `AllowedHeaders`, `ExposeHeaders`, `MaxAgeSeconds`) for direct browser uploads. If serving through a Custom Domain CDN, **purge the CDN cache** after CORS edits so cached responses don't serve stale headers.
- **DON'T** expose `*.r2.dev` public URLs in production—they are rate-limited to HTTP `429` (dev/prototyping only). Bind a **Custom Domain** for production public media (enables Cloudflare CDN caching, WAF, Cache Rules, and TLS).
- **DO** store objects under **immutable content-addressed keys** (`uploads/<uuid>.webp`) with `httpMetadata: { contentType, cacheControl: 'public, max-age=31536000, immutable' }`. When serving from a Worker, copy headers via `object.writeHttpMetadata(headers)` and set `headers.set('etag', object.httpEtag)`.
- **DON'T** assume strong read-after-write consistency through a CDN-cached Custom Domain: while direct R2 bindings/S3 API are strongly globally consistent, CDN caching serves **stale overwrites, deleted objects, and cached `404`s** (for keys requested prior to upload) until TTL expiry or explicit purge.

### Streaming, Multipart, Conditionals & Hard Limits
- **DON'T** buffer unbounded uploads/downloads in RAM (`await request.arrayBuffer()` / `.text()`)—Workers have a **128 MB RAM cap**. Stream `ReadableStream` (`request.body` / `object.body`) directly or via `TransformStream`, attaching `pipeTo` pipelines to `ctx.waitUntil()`.
- **DO** route large browser uploads directly via presigned URLs or multipart upload (`createMultipartUpload` → `uploadPart` → `complete`/`abort`, handling already-completed/aborted states), and set a lifecycle rule aborting incomplete multipart uploads in **1–2 days** (default is 7 days).
- **DO** check conditional R2 return types accurately (subtle trap):
  ```ts
  const obj = await env.BUCKET.get(key, { onlyIf: request.headers });
  if (obj === null) return new Response("Not Found", { status: 404 });
  if (!("body" in obj)) return new Response(null, { status: 304 }); // Precondition failed: R2Object without body
  ```
- **DO** check conditional `put(..., { onlyIf })` / `If-None-Match: *` for **`null`** (returns `null` on precondition failure—atomic overwrite protection). Note multipart ETags use `<hash>-<partCount>`; always send `object.httpEtag`.
- **DO** re-pass the exact same `prefix`, `delimiter`, and `include` on **every** page when paginating `list()`—omitting `prefix` on subsequent cursor pages silently escapes the prefix:
  ```ts
  let cursor: string | undefined;
  do {
    const page = await env.BUCKET.list({ prefix, delimiter: "/", cursor, limit: 1000 });
    processKeys(page.objects);
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  ```
- **DO** wire **R2 Event Notifications → Cloudflare Queues** for async post-upload tasks (thumbnails, virus scans, indexing).

| R2 Hard Limit | Value | Operational Guardrail |
|---|---|---|
| Max object / single `PUT` | **5 TiB** / **5 GiB** | Use presigned URLs or multipart for large browser uploads |
| Multipart part size / count | **5 MiB min** (except last) – **5 GiB max** / **10,000 parts** | Lifecycle-abort incomplete uploads at 1–2 days |
| Key length / Total metadata | **1,024 bytes** / **8,192 bytes (8 KB)** | Exceeding 8 KB metadata throws `MetadataTooLarge` (400) |
| `list()` page / Batch `delete()` | **1,000 keys** / **1,000 keys per call** | Always repeat `prefix` + `delimiter` across cursors |

## 3. Cloudflare Queues (`src/integrations/queue/`)

Wrap producers and consumers behind a typed `JobQueuePort` (`enqueue<T>`, `enqueueBatch<T>`) in `src/integrations/queue/cf-queues.adapter.ts` (Rule 01) that enforces `contentType: "json"` and guards the 128 KB message / 256 KB batch caps. Use Queues for burst buffering, decoupling, fan-out, and single-step async jobs; use durable workflow orchestration for multi-step stateful pipelines.

### Serialization, Batching & Concurrency
- **DO** standardize on `contentType: "json"` with Zod-validated payloads so both Worker push consumers and external HTTP pull consumers decode reliably.
- **DON'T** use `contentType: "v8"` if external HTTP pull consumers read the queue (renders Base64 and breaks pull consumers).
- **DO** tune batch triggers (`max_batch_size` 1–100, default 10; `max_batch_timeout` 0–60s, default 5s — fires on whichever arrives first):
  - Transactional/low-latency jobs (emails, webhooks): `max_batch_size: 10`, `max_batch_timeout: 1–5s`.
  - Bulk/high-throughput writes (analytics, R2 aggregation): `max_batch_size: 50–100`, `max_batch_timeout: 15–30s`.
- **DO** cap `max_concurrency` explicitly (default auto-scales to **250** Workers) to `2–10` whenever consumers call rate-limited third-party APIs or bounded Postgres pools. Isolate slow/heavy jobs into dedicated queues separate from latency-sensitive traffic.

### Explicit Per-Message Ack/Retry, Backoff & DLQ
- **DON'T** rely on implicit batch acknowledgement:
  - Returning normally from `queue(batch)` **implicitly `ack()`s every untouched message**—catching an error without calling `message.retry()` **silently drops the job**.
  - Letting an uncaught exception escape retries the **entire batch**, replaying already-succeeded messages.
- **DO** wrap each message independently, **`await` all required side effects BEFORE `msg.ack()`**, and compute explicit exponential backoff with jitter from 1-indexed `msg.attempts` (Queues does NOT auto-backoff):
  ```ts
  for (const msg of batch.messages) {
    try {
      await handleJob(msg.body); // MUST finish before ack
      msg.ack();
    } catch (err) {
      if (isPermanentError(err)) {
        await recordPoisonMessage(msg, err); // persist before ack
        msg.ack();
      } else {
        const base = Math.min(30 * 2 ** (msg.attempts - 1), 3600);
        const jitter = Math.floor(Math.random() * Math.max(1, base * 0.2));
        msg.retry({ delaySeconds: Math.min(base + jitter, 86_400) });
      }
    }
  }
  ```
- **DON'T** place required job writes inside `ctx.waitUntil()` and then call `msg.ack()`—work inside `waitUntil` is unguarded by delivery retry if it fails or terminates (reserve `waitUntil` for non-critical telemetry only, and never destructure `ctx.waitUntil`).
- **DO** remember precedence: the **first** call on a message locks its outcome, and per-message `msg.ack()`/`msg.retry()` overrides `batch.ackAll()`/`batch.retryAll()`.
- **DO** guarantee `message_retention_period > sum(retry_delays)` (Paid: `60s`–`14d`, default `4d`; Free: fixed `24h`)—otherwise delayed retries silently expire before executing or reaching the DLQ.
- **DO** configure `max_retries` (default 3, max 100) + a `dead_letter_queue` in the same jurisdiction **AND** attach an active DLQ consumer (archive payload to R2/DB + trigger alert per Rule 04)—unconsumed DLQ messages auto-delete after retention (default 4 days). Note: calling `msg.ack()` on a failed message bypasses the DLQ.

### Destination Idempotency, Hard Limits & Edge Monitoring
- **DON'T** deduplicate at-least-once messages with a non-atomic check-then-write flag (`if (await kv.get(id)) return; await doWork(); await kv.put(id, 1);`)—concurrent deliveries or crashes between `doWork()` and `kv.put()` still duplicate side effects.
- **DO** enforce idempotency **atomically at the destination** via unique DB constraints (`INSERT ... ON CONFLICT DO NOTHING`), transactional state guards, or provider `Idempotency-Key` keyed by deterministic business event ID. In multi-service fan-out consumers, assume step 1 succeeds and step 2 fails so retries safely skip step 1.
- **DO** offload payloads `> 64 KB` or media blobs to R2 and enqueue only the **R2 object key**.

| Queue Hard Limit | Value | Operational Guardrail |
|---|---|---|
| Single message / `sendBatch()` | **128 KB** (~100 B overhead) / **100 msgs or 256 KB** | Pass R2 key references for large payloads |
| Throughput / Concurrency | **5,000 msg/s** per queue / **max 250** Workers | Cap `max_concurrency` for DB/3rd-party backpressure |
| Retries / Delay / Wall-clock | **100 retries** / **86,400s (24h)** / **15 min** (128 MB RAM) | Keep `retention > sum(retry_delays)` |

- **DO** track edge alerts alongside Rule 04's Golden Signals: monitor **R2 `4xx`/`429` spikes** (catches accidental `r2.dev` or expired presign/CORS bugs) and fire an immediate alert whenever **`DLQ depth > 0`**.
