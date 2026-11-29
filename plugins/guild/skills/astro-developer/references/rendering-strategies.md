# Rendering Strategies

Astro 5 supports two output modes — `'static'` and `'server'` — with per-route opt-out via `export const prerender`. Pick the project default deliberately; reach for per-route overrides for exceptions.

## CRITICAL — `'hybrid'` Was Removed in Astro 5

The legacy `output: 'hybrid'` mode no longer exists. Migration:

| Astro 4 | Astro 5 |
| :--- | :--- |
| `output: 'hybrid'` (prerender by default, opt-in server) | `output: 'static'` + `export const prerender = false;` per route |
| `output: 'hybrid'` (server by default, opt-in prerender) | `output: 'server'` + `export const prerender = true;` per route |

❌ INCORRECT in Astro 5:
```js
export default defineConfig({ output: 'hybrid' }); // invalid
```

✅ CORRECT — pick one mode, toggle individual routes:
```js
// astro.config.mjs
export default defineConfig({ output: 'static', adapter: vercel() });

// src/pages/api/checkout.ts
export const prerender = false;     // SSR for this route only
```

## Output Modes

| Mode | Routes default to | Adapter required |
| :--- | :--- | :--- |
| `'static'` (default) | Prerendered at build | No (but useful for on-demand routes) |
| `'server'` | On-demand SSR per request | **Yes** |

## Decision Matrix — When to Pick What

| Use `'static'` when… | Use `'server'` when… | Use per-route `prerender` when… |
| :--- | :--- | :--- |
| Mostly stable content | App is highly dynamic / personalized | Mostly one mode with a few exceptions |
| Marketing, blog, docs, storefront | Frequent content updates | About/privacy can stay fast-prerendered |
| Static hosts (GH Pages, plain Vercel) | Real-time / auth / personalized data | A single endpoint or page needs request access |
| No adapter strictly required | Adapter required | Adapter required |

## Per-Route Toggle

### Opt a single page into on-demand (in a static project)

```js
// src/pages/dynamic-page.astro
export const prerender = false;
```

### Opt a single page into prerendered (in a server project)

```js
// src/pages/static-page.astro
export const prerender = true;
```

## Adapters

Required for any on-demand rendering. Add via `astro add`:

```bash
npx astro add vercel       # Vercel serverless / static
npx astro add node         # Node standalone server
npx astro add cloudflare   # Cloudflare Workers / Pages
npx astro add netlify      # Netlify functions / static
```

A `output: 'static'` project benefits from an adapter when *some* routes are SSR — the adapter handles the serverless function emission for those routes.

## SSR Features

These work only on routes that are not prerendered (`output: 'server'` or `prerender = false`):

### Cookies

```ts
if (Astro.cookies.has('counter')) {
  const value = Astro.cookies.get('counter')?.number();
  Astro.cookies.set('counter', String(value + 1));
}
```

### Request

```ts
const method = Astro.request.method;
const cookie = Astro.request.headers.get('cookie');
const url    = Astro.request.url;
```

### Response control (page top-level only)

```ts
Astro.response.status = 404;
Astro.response.statusText = 'Not found';
Astro.response.headers.set('Cache-Control', 'public, max-age=3600');
```

❌ **Headers cannot be modified from inside child components.** By the time they execute, headers are already flushed (HTML streaming).

### Returning a `Response` directly

```ts
if (!product) {
  return new Response(null, { status: 404, statusText: 'Not found' });
}
if (!product.isAvailable) {
  return Astro.redirect('/products', 301);
}
```

### Server-side detection

```ts
if (import.meta.env.SSR) {
  // server-only code path
}
```

## Footguns

❌ **`prerender = false` is silently ignored without an adapter.** The page builds statically anyway, no warning.

❌ **Switching `output` mode without adding/removing the adapter** usually breaks the build.

❌ **HTML streaming is on by default in on-demand rendering.** A long `await` in the page frontmatter blocks the response — move heavy fetches to a deferred server island (read [server-islands.md](server-islands.md)).

❌ **Astro 4 → 5 migration**: removing `'hybrid'` requires touching every page that relied on the implicit default. Audit each route's `prerender` export when migrating.

## Big-Leaves-Astro Pattern

The consumer project uses `output: 'static'` + `@astrojs/vercel` adapter. API routes opt into SSR per-route:

```ts
// src/pages/api/orders/index.ts
import type { APIRoute } from 'astro';

export const prerender = false;          // SSR

export const POST: APIRoute = async ({ request }) => { /* ... */ };
```

Pages stay prerendered. The adapter generates serverless functions only for `prerender = false` routes.

## Best Practices

- **Default to `'static'`**; promote to `'server'` only when most pages need request context.
- **Add the adapter before using SSR features** — `Astro.request.headers`, `Astro.cookies` writes, server endpoints.
- **Set headers and status only at the page's top-level frontmatter** — never inside nested components.
- **Use `Astro.cookies` for personalization**, not query strings.
- **Prerender static pages even in server mode** for cache wins (about, privacy, terms).
- **Don't reach for `'hybrid'`** — it was removed in Astro 5. Use per-route `prerender` instead.

If you need deeper documentation, read <https://docs.astro.build/en/guides/on-demand-rendering/>.
