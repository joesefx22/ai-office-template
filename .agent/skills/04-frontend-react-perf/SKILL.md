---
name: 04-frontend-react-perf
description: React 19 and Next.js App Router performance engineering and scalable component composition patterns. Use when writing or reviewing RSCs, Route Handlers, Server Actions, client bundles, hooks, rendering paths, or complex reusable UI components.
---

# Frontend Performance & React Composition (React 19 / Next.js)

Complements `.agent/rules/01-architecture-scale.md` and `.agent/rules/03-adversarial-qa.md` with framework-level execution rules. Network/HTTP Core Web Vitals tuning lives in `05-web-perf-edge`.

## 1. Optimization Priority Order

| Tier | Domain | Typical Gain |
|---|---|---|
| **1 — CRITICAL** | Eliminating Async & RSC Waterfalls | 2–10× latency reduction |
| **2 — CRITICAL** | Bundle Size & Dynamic Boundaries | 200–800ms cold-start / parse savings |
| **3 — HIGH** | Server Components, Caching & Serialization | 2–5× TTFB & wire payload reduction |
| **4 — MED-HIGH** | Client Data Dedup, Passive Listeners & Storage | Eliminates duplicate requests & scroll jank |
| **5 — MEDIUM** | Re-render Discipline & Hook Stability | Eliminates UI jank & stale-closure bugs |
| **6 — MEDIUM** | Rendering, View Transitions & JS Micro-Perf | Up to 10× long-list paint & O(1) lookups |

## 2. Eliminate Async & RSC Waterfalls (CRITICAL)

- **DO** execute independent async operations concurrently with `Promise.all([...])`, preserving `Promise.allSettled([...])` whenever partial-failure tolerance is intentional.
- **DO** start independent promises immediately in Route Handlers and Server Actions and `await` them as late as possible:
  ```ts
  const sessionP = auth();
  const configP = fetchPublicConfig();
  const session = await sessionP; // Auth guard completes BEFORE private lookup
  const [config, data] = await Promise.all([configP, fetchUserData(session.user.id)]);
  ```
- **DON'T** parallelize a private record fetch with the `auth()` / ownership / tenant check that authorizes it. Keep the guard sequential, or combine guard + lookup into one user/tenant-scoped query.
- **DO** overlap partial dependency graphs inside one `Promise.all` (`const profileP = userP.then(u => getProfile(u.id)); await Promise.all([userP, getConfig(), profileP])`).
- **DO** chain per-item nested fetches inside a single `Promise.all(ids.map(id => getChat(id).then(c => getAuthor(c.authorId))))` instead of two sequential `Promise.all` barriers where one slow item stalls all `N - 1` nested fetches.
- **DO** evaluate cheap synchronous conditions before awaiting remote flags/DB checks (`if (isEligible) { const flag = await getFlag(); ... }`), and push `await` inside the branch that uses the value.
- **DO** stream slow, non-critical RSC subtrees by moving `await` into async child Server Components wrapped in `<Suspense fallback={<Skeleton />}>`, or initiate `const dataP = fetchData()` in the parent and unwrap via React 19 `use(dataP)`.
- **DON'T** wrap layout-determining geometry, primary above-the-fold SEO content, or fast queries in `<Suspense>` where streaming introduces layout shift.
- **DO** lift sibling fetches out of parent→child RSC chains into sibling async RSCs (or pass via `children` slot) so React executes them in parallel.

## 3. Control Bundle Size & Dynamic Boundaries (CRITICAL)

- **DON'T** import icons, UI kits, or utility suites via unoptimized barrel files (`lucide-react`, `@mui/material`, `@radix-ui/react-*`, `lodash`, `date-fns`, `react-icons`, `rxjs`)—barrels parse 1,500–10,000 modules and add 200–800ms cold-start/dev boot cost.
- **DO** enable `experimental.optimizePackageImports` in `next.config.ts` and keep standard named imports (preserves TS `strict: true` types), and place `next/dynamic(..., { ssr: false })` inside a **Client Component** wrapper:
  ```ts
  // next.config.ts
  export default { experimental: { optimizePackageImports: ['lucide-react', 'date-fns'] } };

  // HeavyChartClient.tsx ('use client')
  const HeavyChart = dynamic(() => import('./HeavyChart').then((m) => m.HeavyChart), {
    ssr: false,
    loading: () => <ChartSkeleton />,
  });
  ```
- **DON'T** use deep subpath imports outside Next.js without verifying subpath `.d.ts` files exist (missing `.d.ts` triggers implicit `any` under `strict: true`).
- **DON'T** call `next/dynamic(..., { ssr: false })` directly inside a Server Component, and **DON'T** lazy-load essential above-the-fold content.
- **DO** defer analytics, chat widgets, and non-blocking third-party scripts via `next/script` (`strategy="afterInteractive"` or `"lazyOnload"`) or client `next/dynamic(..., { ssr: false })`.
- **DON'T** use `strategy="worker"` in Next.js App Router, and **DON'T** defer required auth, payment, or consent scripts.
- **DO** gate feature-only heavy modules inside event handlers/effects with `typeof window !== 'undefined'`, and preload chunks on user intent (`onMouseEnter` / `onFocus` → `void import('./heavy')`).
- **DO** use explicit static loader maps (`{ sales: () => import('./tabs/sales') }`) and literal paths per branch instead of dynamic template paths (`import(MAP[name])` or `path.join(cwd, dir + kind)`) so bundlers and output file tracing stay tight.
- **DON'T** set `productionBrowserSourceMaps: true` (adds 30–100% transfer overhead); generate source maps in CI and upload privately to error tracking.

## 4. Server Components, Caching & Serialization (HIGH)

- **DO** treat every Server Action (`"use server"`) as a public HTTP endpoint: validate input with Zod, authenticate (`verifySession()`), and verify ownership/role **inside the action itself**—never rely solely on middleware or layouts.
- **DON'T** store request- or user-scoped mutable state in module-level `let` variables during RSC/SSR—concurrent renders share process memory and leak cross-user data.
- **DO** wrap repeated non-`fetch` per-request work (DB/ORM queries, auth lookups, heavy compute) in `React.cache()` using **primitive arguments**:
  ```ts
  // DO: primitive key hits cache   |  DON'T: inline object { id } always misses Object.is
  export const getUser = cache(async (userId: string) => db.users.findById(userId));
  ```
- **DO** add a bounded cross-request cache (`LRUCache` with `max` + `ttl` on warm instances, or Redis across instances) when hot reads span sequential user requests beyond a single `React.cache()` lifecycle.
- **DO** hoist immutable static I/O (OG fonts, logos, static templates) to module scope (`const fontP = fs.readFile(...)`) so it runs once per cold start; **DON'T** hoist mutable, huge, request-varying, or sensitive data.
- **DO** project only rendered fields across the RSC → Client boundary (`name={user.name}` rather than a 50-field ORM entity).
- **DON'T** pass both a primitive array and a derived clone across the RSC → Client boundary—React deduplicates strictly by object reference, so cloned primitive arrays double serialized wire payload:
  ```tsx
  // DON'T: duplicates string[] payload over the wire
  <TagList tags={tags} sortedTags={tags.toSorted()} />
  // DO: serialize once; derive on client via useMemo
  <TagList tags={tags} />
  ```
- **DO** use `after()` from `next/server` in Route Handlers, Server Actions, and RSCs for non-blocking post-response tasks (audit logs, analytics, notifications).
- **DO** push `headers()`, `cookies()`, and `draftMode()` into leaf Server Components inside `<Suspense>` so outer layouts/pages remain statically prerenderable.
- **DO** narrow `middleware.ts` with `config.matcher` excluding `_next/static`, `_next/image`, `favicon.ico`, and static media extensions.
- **DO** set explicit `Cache-Control` (`s-maxage` + `stale-while-revalidate`) or `revalidate` on hot public GET Route Handlers in Next.js 15+ (GET routes are dynamic by default), and **NEVER** cache auth, per-user, or error responses.
- **DON'T** call `new Date()`, `Date.now()`, or `Math.random()` inside Next.js 16 `'use cache'` scopes, and **DON'T** expect default `'use cache'` to deduplicate across sibling `<Suspense>` boundaries (hoist the promise or use `'use cache: remote'`).

## 5. Client Fetching, Listeners & Storage (MEDIUM-HIGH)

- **DO** use SWR/TanStack Query for client fetching instead of raw `useEffect` + `fetch` to gain request deduplication, caching, and race safety.
- **DO** deduplicate global `window`/`document` listeners (e.g., keyboard shortcuts) across N hook instances via a single shared module listener + callback `Set`.
- **DO** pass `{ passive: true }` on `touchstart`, `touchmove`, `wheel`, and `scroll` listeners whenever `preventDefault()` is unused.
- **DO** version `localStorage` keys (`uiPrefs:v2`), store minimal non-sensitive UI prefs only, and wrap every `getItem`/`setItem` in `try/catch` (private mode and quota failures throw synchronously).

## 6. Re-render Discipline & Hook Stability (MEDIUM)

- **DON'T** define components inside another component's render body—each render creates a new identity, forcing full DOM unmount/remount, wiping local state, dropping input focus, and restarting animations. Hoist to module scope.
- **DON'T** sync derived state with `useState` + `useEffect`—compute derived values directly during render, and reset state on entity changes via React `key`.
- **DON'T** trigger user-initiated POSTs/toasts via `setSubmitted(true)` + `useEffect`—run them directly in `onClick`/`onSubmit`.
- **DO** use functional state updates (`setItems(prev => ...)`) when next state depends on previous state to keep callbacks stable and eliminate stale closures.
- **DO** pass lazy initializers `useState(() => parseInitial())` for expensive mount-only reads (`localStorage`, JSON parsing, index creation).
- **DO** read reactive values on demand inside event callbacks (`new URLSearchParams(window.location.search)`) instead of subscribing via `useSearchParams()` when render output never uses them.
- **DO** subscribe to coarse derived booleans (`useMediaQuery('(max-width: 767px)')`) instead of continuous values (`useWindowWidth()`), and keep `useEffect` deps primitive (`[user.id]`, not `[user]`).
- **DO** hoist non-primitive default props (`const NOOP = () => {}`, `const EMPTY: string[] = []`) to module constants on `React.memo` components so inline defaults don't break memoization.
- **DON'T** wrap trivial primitive expressions (`a || b`, `x + 1`) in `useMemo`, and **DO** split combined `useMemo`/`useEffect` hooks whose dependencies are disjoint.
- **DO** use `startTransition` / `useTransition` for non-urgent updates and async pending states (auto-resets on error, interruptible), and `useDeferredValue` + `useMemo` for expensive filter/chart recomputes.
- **DO** store 60fps transient values (cursor coords, scroll offsets, animation timers) in `useRef` and update DOM transforms directly instead of calling `setState`.
- **DO** use `useEffectEvent(fn)` (React 19.2+)—or a synced `ref` on older React—to read fresh callbacks inside effects without re-subscribing, and **NEVER** list a `useEffectEvent` return value in `useEffect` deps:
  ```tsx
  const onTick = useEffectEvent(() => handleLog(latestQuery));
  useEffect(() => {
    const id = setInterval(onTick, 5000);
    return () => clearInterval(id);
  }, []); // onTick intentionally omitted from deps
  ```
- **DO** guard one-time app init with a module-level `let didInit = false` instead of bare `useEffect(..., [])` (double-fires in StrictMode and remounts).
- **DO** destructure callbacks/methods early in render (`const { push } = useRouter()`, `function Comp({ onSave })`) when React Compiler is enabled so cache keys bind to the function rather than the outer object.

## 7. Rendering, View Transitions & JS Micro-Performance (MEDIUM)

- **DO** apply `content-visibility: auto; contain-intrinsic-size: 0 80px;` to long lists so the browser skips off-screen layout/paint (~10× faster initial render).
- **DO** use explicit ternaries (`count > 0 ? <Badge count={count} /> : null`) instead of `count && <Badge />` so `0` and `NaN` never render as stray text.
- **DO** preserve DOM/state for frequently toggled heavy panels with React `<Activity mode={open ? 'visible' : 'hidden'}>`.
- **DO** prevent theme/preference hydration flicker using a minimal synchronous pre-paint inline script rather than post-mount `useEffect` class mutations.
- **DO** restrict `suppressHydrationWarning` strictly to leaf text nodes with expected divergence (local clocks/IDs)—never on containers to mask bugs.
- **DO** configure `next/image` with explicit `sizes` whenever `fill` is used, pass `unoptimized` on SVG `<Image>`, and prioritize only the single LCP hero image.
- **DO** animate wrapper `<div>` elements (GPU-composited) rather than `<svg>` nodes directly, and simplify static SVG paths (`--precision=1`).
- **DO** use native `<ViewTransition>` (React 19.3+/Next.js) strictly with `startTransition`/`useDeferredValue`/`Suspense`:
  - Place `<ViewTransition>` **before DOM nodes** for enter/exit and set `default="none"` on named/page transitions to prevent accidental global cross-fades.
  - Pair `loading.tsx` `exit` with page `enter` string props (Suspense reveals carry no transition types).
  - **DON'T** wrap layout `{children}` in `<ViewTransition>` if pages define their own (suppresses nested enter/exit); always honor `prefers-reduced-motion`.
- **DO** keep React state/props immutable with `.toSorted()`, `.toReversed()`, `.toSpliced()`, `.with()`—**NEVER** mutate in place with `.sort()`.
- **DO** batch DOM layout reads (`getBoundingClientRect`, `offsetWidth`) separately from style writes (zero layout thrashing).
- **DO** short-circuit expensive comparisons with `a.length !== b.length` (O(1)) before sorting or deep checks.
- **DO** build `Set` for O(1) membership (`.has()` vs `.includes()`) and `Map` by ID for O(1) joins instead of nested `.find()` (`O(n×m) → O(n+m)`).
- **DO** merge chained `.filter()` passes into a single loop, replace `.map(...).filter(Boolean)` with `.flatMap(...)`, and use an O(n) loop for min/max instead of sorting or `Math.max(...hugeArr)` (stack overflow >~124K items).
- **DO** hoist static `RegExp` (mind mutable `lastIndex` on `/g`) and `Intl.*Format` instances to module scope, cache repeated pure computations / `localStorage` reads in module `Map`s (invalidating on `storage`/`visibilitychange`), and defer non-critical post-interaction work with `requestIdleCallback` (with `setTimeout` fallback).

## 8. Scalable Component Composition (HIGH)

- **DON'T** accumulate boolean mode props (`isEditing`, `isThread`, `isDM`, `showFooter`) on monolithic components—`n` booleans create `2^n` combinatorial states and tangled conditionals.
- **DO** build complex widgets as **Compound Components** (`Composer.Provider`, `Composer.Frame`, `Composer.Input`, `Composer.Footer`, `Composer.Submit`) sharing state via Context.
- **DO** expose a generic 3-part Context contract—`{ state, actions, meta }`—so UI subcomponents stay decoupled while the Provider owns the state backend (`useState`, Zustand, URL, or server sync):
  ```ts
  interface ComposerContextValue {
    state: { input: string; isSubmitting: boolean };
    actions: { setInput: (v: string) => void; submit: () => Promise<void> };
    meta: { inputRef: React.RefObject<HTMLTextAreaElement | null> };
  }
  ```
- **DO** lift shared state into a dedicated Provider so sibling controls outside the visual frame (e.g., dialog footer buttons or previews) consume `state`/`actions` without upward `useEffect` syncing or parent refs.
- **DO** export explicit, self-documenting variant components (`<ThreadComposer />`, `<EditMessageComposer />`) wiring specific Providers + compound parts instead of mode booleans.
- **DO** compose layout slots with `children` inside compound subcomponents instead of `renderHeader`/`renderFooter` props; reserve render props strictly for parent-injected per-item data (`renderItem={({ item, index }) => ...}`).
- **DO** (React 19+) accept `ref` directly as a regular prop instead of wrapping in `forwardRef`, and prefer `use(MyContext)` over `useContext(MyContext)` (supports conditional reads).
