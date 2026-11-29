# API Routes (Endpoints)

`.js` / `.ts` files in `src/pages/` that export HTTP-method handlers and return `Response` objects. Used for JSON APIs, form handlers, RSS, sitemaps, image generation, webhooks.

## Canonical Shape

```ts
import type { APIRoute } from 'astro';

export const prerender = false;   // required in static-output projects

export const POST: APIRoute = async ({ request }) => {
  const data = await request.json();
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
```

Two stylistic conventions are valid:

```ts
// 1. annotation
export const GET: APIRoute = async ({ params }) => { /* ... */ };

// 2. satisfies (preserves narrow inference)
export const GET = (async ({ params }) => { /* ... */ }) satisfies APIRoute;
```

## CRITICAL — `prerender = false` in Static Projects

In `output: 'static'` projects with an SSR adapter (Vercel, Node, Cloudflare), **every API route must declare** `export const prerender = false;` at the top.

❌ INCORRECT — endpoint silently prerendered at build time:
```ts
// src/pages/api/orders.ts
import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request }) => { /* ... */ };
```

✅ CORRECT:
```ts
import type { APIRoute } from 'astro';

export const prerender = false;     // <-- required

export const POST: APIRoute = async ({ request }) => { /* ... */ };
```

Without an adapter, `prerender = false` is **silently ignored** — the file is built statically and the export does nothing.

## Static Endpoints (no `prerender = false`)

Useful for build-time JSON dumps:

```ts
// src/pages/builtwith.json.ts
export function GET({ params, request }) {
  return new Response(JSON.stringify({ name: 'Astro', url: 'https://astro.build/' }));
}
```

Filename extension is part of the URL: `builtwith.json.ts` → `/builtwith.json` (no trailing slash).

### Static dynamic endpoint

Requires `getStaticPaths()`:

```ts
import type { APIRoute } from 'astro';

const usernames = ['Sarah', 'Chris', 'Yan', 'Elian'];

export const GET = (({ params }) => {
  const id = Number(params.id);
  return new Response(JSON.stringify({ name: usernames[id] }));
}) satisfies APIRoute;

export function getStaticPaths() {
  return [{ params: { id: '0' } }, { params: { id: '1' } }, { params: { id: '2' } }];
}
```

## Multiple Methods + ALL Fallback

```ts
import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute    = () => new Response('GET');
export const POST: APIRoute   = () => new Response('POST');
export const DELETE: APIRoute = () => new Response('DELETE');

export const ALL: APIRoute = ({ request }) =>
  new Response(`Method: ${request.method}`);
```

`HEAD` is auto-derived from `GET` (no body) if not explicitly defined. Define `ALL` only when you genuinely want a method-agnostic fallback — otherwise let unhandled methods 405 naturally.

## Body Parsing (SSR Only)

```ts
export const POST: APIRoute = async ({ request }) => {
  if (request.headers.get('Content-Type') !== 'application/json') {
    return new Response(null, { status: 400 });
  }
  const body = await request.json();
  return new Response(JSON.stringify({ name: body.name }), { status: 200 });
};
```

Always check `Content-Type` before calling `request.json()` — bad input throws or yields garbage.

## Error Responses

```ts
return new Response(null, { status: 404, statusText: 'Not found' });
return new Response(JSON.stringify({ error: 'Bad input' }), { status: 400 });
```

Status, headers, and body are full HTTP control:

```ts
return new Response(JSON.stringify(product), {
  status: 200,
  headers: {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=3600',
  },
});
```

## Endpoint Context Object

Destructured from the handler argument:

| Field | Description |
| :--- | :--- |
| `params` | Dynamic segment values (`[id]`, `[...slug]`) |
| `request` | Full `Request` (SSR) or stub with `url` only (static) |
| `url` | Current endpoint URL |
| `locals` | Populated by middleware. Read [middleware.md](middleware.md) |
| `cookies` | `AstroCookies` API (`get` / `set` / `delete` / `has`) |
| `redirect(path, status?)` | Redirect helper, default 302 |

## Decision Matrix — Static vs SSR Endpoint

| Feature | Static endpoint | SSR endpoint |
| :--- | :--- | :--- |
| Executes | Build time | Per request |
| Dynamic params | `getStaticPaths()` required | `params` automatic |
| `request` body | Not available | `request.json()` / `formData()` / `text()` |
| `props` from `getStaticPaths` | Yes | No |
| Opt-in (in static project) | (default) | `export const prerender = false` |

## Footguns

❌ **Static-mode dynamic endpoint without `getStaticPaths()`** → no routes generated, silent 404.

❌ **`prerender = false` without an adapter** is a no-op. Add the adapter (Vercel/Node/Cloudflare) to enable serverless functions.

❌ **Body parsing without a Content-Type check** parses garbage silently on bad input. Always guard.

❌ **`props` from `getStaticPaths()` are unavailable in SSR endpoints.** Moving an endpoint from static to SSR drops the `props` field.

❌ **Endpoints with file extensions reject trailing slashes** regardless of `trailingSlash` config — `/builtwith.json` ≠ `/builtwith.json/`.

## Best Practices

- **Always declare `export const prerender = false;`** at the top of API routes in `output: 'static'` projects.
- **Use `import type { APIRoute } from 'astro'`** for type-safe handlers — either annotation or `satisfies` style works.
- **Set `Content-Type` explicitly** for JSON, binary, or image responses.
- **Guard `request.json()`** behind a Content-Type check.
- **Return `new Response(...)` directly** — don't reach for higher-level helpers when the standard `Response` suffices.

If you need deeper documentation, read <https://docs.astro.build/en/guides/endpoints/>.
