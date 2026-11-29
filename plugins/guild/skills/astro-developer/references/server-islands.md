# Server Islands

`server:defer` renders an island **separately on the server, after the initial response**, then streams it into a placeholder slot on the client. Use it for personalized or slow per-request data on otherwise static or cached pages.

## CRITICAL — Requires On-Demand Rendering

Server Islands need a runtime endpoint at `/_server-islands/<ComponentName>`. The host page **cannot be prerendered**:
- Project default `output: 'server'` works everywhere, OR
- Per-route `export const prerender = false;` on the page hosting the island

In `output: 'static'` without an adapter, `server:defer` silently fails — the placeholder may stay forever or the build may fail depending on the adapter. Read [rendering-strategies.md](rendering-strategies.md).

## Canonical Pattern

```astro
---
// src/pages/index.astro
export const prerender = false;            // page must be on-demand

import Avatar from '../components/Avatar.astro';
import GenericAvatar from '../components/GenericAvatar.astro';
---
<Avatar server:defer>
  <GenericAvatar slot="fallback" />
</Avatar>
```

The `slot="fallback"` content renders synchronously into the page; the deferred island streams in to replace it.

```astro
---
// src/components/Avatar.astro
import { getUserAvatar } from '../sessions';
const userSession = Astro.cookies.get('session');
const avatarURL = await getUserAvatar(userSession);
---
<img alt="User avatar" src={avatarURL} />
```

## Lifecycle

1. Page renders to HTML; the island's slot is filled with `slot="fallback"` content.
2. Page reaches the browser; a small client script fetches `/_server-islands/<ComponentName>`.
3. Response HTML replaces the fallback. Each island fetches independently — slow islands don't block other islands.

## Encryption Key for Rolling Deploys

Server-island props are **encrypted** before being placed in the URL/body. Astro generates a random key at build time. For rolling deploys or multi-region CDNs, pin the key so cached pages decrypt across deploys:

```bash
astro create-key
```

```env
# .env / CI
ASTRO_KEY=<generated-key-value>
```

## Props

Serializable only: `string`, `number`, `Array`, `Map`, `Set`, `RegExp`, `Date`, `BigInt`, `URL`, typed arrays. **No functions, no circular refs.**

Keep prop payloads small — large props push from cacheable GET to non-cacheable POST.

## Caching Behavior

| Request shape | When | Cacheability |
| :--- | :--- | :--- |
| `GET /_server-islands/Foo?p=...` | URL ≤ 2048 bytes | Cacheable via `Cache-Control` headers |
| `POST /_server-islands/Foo` | URL > 2048 bytes (auto-fallback) | Not cached by browsers |

## Reading Parent Page Context

Inside the island, `Astro.url` is `/_server-islands/<Component>`, **not** the parent page. Read parent context from the `Referer` header:

❌ INCORRECT:
```astro
---
const productId = Astro.url.searchParams.get('product');
---
```

✅ CORRECT:
```astro
---
const referer = Astro.request.headers.get('Referer');
const url     = referer ? new URL(referer) : null;
const productId = url?.searchParams.get('product');
---
```

## Decision Matrix

| Need | Choice |
| :--- | :--- |
| Pure presentational, no per-user data | Static `.astro` |
| DOM interactivity (handlers, signals) | Client island (`client:load`/`visible`) |
| Per-request server data, no interactivity | Server island (`server:defer`) |
| Per-user data **and** interactivity | Server island that renders a client island inside |

## Footguns

❌ **`server:defer` on a static page** without `prerender = false` (when `output: 'static'`) silently produces nothing useful — fallback may stay forever.

❌ **Reading `Astro.url` from inside the island** gives the internal `/_server-islands/...` URL. Use the `Referer` header.

❌ **Passing huge prop objects** pushes the request from GET to POST and breaks caching:
```astro
<ProductPanel server:defer product={fullProductObject} relatedProducts={bigArray} />
```
Pass IDs and refetch inside the island instead:
```astro
<ProductPanel server:defer productId={product.id} />
```

❌ **`/_server-islands/<Component>` is a real public URL.** Authorize props server-side just like any API endpoint.

## Best Practices

- **Mark the page `export const prerender = false`** before adding `server:defer`.
- **Always provide `<Component slot="fallback">`** to avoid layout shift.
- **Keep props minimal** (IDs, not full objects) so requests stay on cacheable GET.
- **Set `ASTRO_KEY` in CI** for stable encryption across rolling deploys / multi-region CDNs.
- **Read parent URL info from `Astro.request.headers.get('Referer')`**, not `Astro.url`.
- **Compose**: server islands can render client islands inside — use this for "personalized + interactive."

If you need deeper documentation, read <https://docs.astro.build/en/guides/server-islands/>.
