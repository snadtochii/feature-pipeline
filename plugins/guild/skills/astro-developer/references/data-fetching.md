# Data Fetching

Astro supports `fetch()` (and any HTTP client) at multiple layers — `.astro` frontmatter (build-time or per-request), API routes (per-request), framework component module top-level, or runtime via `<script>`/island. **Where** you fetch determines **when** it runs.

For schema-validated content sources, prefer Content Collections — read [content-collections.md](content-collections.md).

## `.astro` Frontmatter (Top-Level Await Supported)

```astro
---
const response = await fetch('https://randomuser.me/api/');
const data     = await response.json();
const user     = data.results[0];
---
<h2>{user.name.first} {user.name.last}</h2>
<p>{user.email}</p>
```

In `output: 'static'`, this fetch runs **once at `astro build`**. In on-demand mode (`output: 'server'` or `prerender = false`), it runs **per request**.

## GraphQL POST

```astro
---
const response = await fetch('https://swapi-graphql.netlify.app/.netlify/functions/index', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query getFilm($id: ID!) { film(id: $id) { title releaseDate } }`,
    variables: { id: 'ZmlsbXM6MQ==' },
  }),
});
const { data: { film } } = await response.json();
---
<h1>{film.title}</h1>
<p>{film.releaseDate}</p>
```

## Supabase (SSR Client)

For projects using Supabase, the SSR client respects cookies and is the right primitive in Astro frontmatter:

```astro
---
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.PUBLIC_SUPABASE_URL,
  import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
);

const { data: products, error } = await supabase
  .from('products')
  .select('id, slug, name, price')
  .eq('published', true);

if (error) throw error;     // fail the build loudly
---
<ul>{products.map((p) => <li>{p.name}</li>)}</ul>
```

For per-request server-side reads with cookies (`@supabase/ssr`), wrap in an API route or set `prerender = false` on the page.

## Build-Time vs Request-Time Matrix

| Setup | Fetch timing | Notes |
| :--- | :--- | :--- |
| `.astro` frontmatter, `output: 'static'` | **Build time, once** | Re-runs on `astro build`. Failures break the build. |
| `.astro` frontmatter, `output: 'server'` (or `prerender = false`) | **Per request** | Adapter required. Latency added to TTFB. |
| Framework component `client:*` | **Hydrate-time in browser** | CORS applies; secrets must NOT be in client code. |
| `<script>` tag in `.astro` | **Browser** | Same as above. |
| API route in `src/pages/api/*` | **Per request (server-side)** | Adapter required. Good place for auth + secrets. |

## Where to Fetch

| Goal | Place fetch in… |
| :--- | :--- |
| SEO-critical, mostly static data | `.astro` frontmatter (build time) |
| Per-user / per-request response | API route or on-demand `.astro` page |
| User interaction triggered (search, filter) | Framework component / client script |
| Type-safe RPC with input validation | Astro Actions — read [actions.md](actions.md) |
| Slow per-user data on a static page | Server Island — read [server-islands.md](server-islands.md) |

## Building Internal URLs

```astro
---
const apiURL = new URL('/api/orders', Astro.url);
const response = await fetch(apiURL);
---
```

Better than hardcoding origins — works across dev/preview/prod.

## CRITICAL — Frontmatter Fetch Is One-Shot

In `output: 'static'`, the frontmatter runs once at build. There is no "refresh" or "reload." If you need refetching:

❌ INCORRECT — expecting frontmatter to re-run:
```astro
---
// "I'll just refetch on every page load" — no, this runs at build
const data = await fetch('/api/live-data').then((r) => r.json());
---
<div>Live count: {data.count}</div>
```

✅ CORRECT — move runtime fetching to a framework component or `<script>`:
```astro
---
import LiveCount from '../components/LiveCount.tsx';
---
<LiveCount />     <!-- island fetches at hydration -->
```

Or flip the page to on-demand:

```astro
---
export const prerender = false;
const data = await fetch('/api/live-data').then((r) => r.json());
---
```

## Footguns

❌ **All frontmatter fetches in `output: 'static'` run at build time.** Slow APIs balloon build time; flaky APIs break builds.

❌ **Secrets in `import.meta.env.PUBLIC_*` are exposed in the client bundle.** Use unprefixed env vars (or `astro:env/server`) for server-only secrets.

❌ **CORS does not apply to build-time fetches** (server-side), but DOES apply once the same fetch moves to a framework component running in the browser. Refactoring server-fetch to client-fetch can suddenly break.

❌ **Failed fetches at build time hard-fail the build** — there's no graceful fallback unless you explicitly `try/catch`.

## Best Practices

- **Default to `.astro` frontmatter** for static content; promote to API routes only when per-request work is required.
- **Never put non-public credentials in `PUBLIC_*` env vars.** Read [env.md](env.md).
- **Use `new URL(path, Astro.url)`** to build internal absolute URLs.
- **Validate fetch responses (`if (!res.ok) throw new Error(...)`)** so failed builds surface immediately.
- **For interactive refetching**, move to a framework island — frontmatter fetch is one-shot.
- **For per-user data on a static page**, reach for [server-islands.md](server-islands.md).

If you need deeper documentation, read <https://docs.astro.build/en/guides/data-fetching/>.
