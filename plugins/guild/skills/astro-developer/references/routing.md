# Routing

Astro uses file-based routing in `src/pages/`. The file path becomes the URL. Bracket syntax declares dynamic segments. Routes resolve via a deterministic priority order.

## Static Routes

`src/pages/about.astro` → `/about/`. Prefix files or directories with `_` to exclude (`_components/`, `_hidden.astro`).

## Dynamic Routes — `[param]`

In static mode, every dynamic route must enumerate its params via `getStaticPaths()`:

```astro
---
// src/pages/dogs/[dog].astro
export function getStaticPaths() {
  return [
    { params: { dog: 'clifford' } },
    { params: { dog: 'rover' } },
  ];
}
const { dog } = Astro.params;
---
<h1>Good dog, {dog}!</h1>
```

### Passing props alongside params

```astro
---
export function getStaticPaths() {
  return pages.map(({ slug, title, text }) => ({
    params: { slug },
    props: { title, text },
  }));
}
const { title, text } = Astro.props;
---
```

### Rest parameters — `[...slug]`

```astro
---
// src/pages/sequences/[...path].astro
export function getStaticPaths() {
  return [
    { params: { path: 'one/two/three' } },
    { params: { path: undefined } }, // matches /sequences/
  ];
}
---
```

In SSR mode, **only one rest parameter per filename** is allowed.

## On-Demand Dynamic Routes

In SSR (or with `prerender = false`), drop `getStaticPaths()` and read params at request time:

```astro
---
// src/pages/resources/[resource]/[id].astro
export const prerender = false;
const { resource, id } = Astro.params;
---
```

## Pagination

Astro ships a `paginate` helper into `getStaticPaths()`:

```astro
---
// src/pages/astronauts/[page].astro
export function getStaticPaths({ paginate }) {
  const astronauts = [/* ... */];
  return paginate(astronauts, { pageSize: 2 });
}
const { page } = Astro.props;
// page.data, page.currentPage, page.url.next, page.url.prev, page.lastPage
---
```

## Redirects

### Configured (in `astro.config.mjs`)

```js
import { defineConfig } from 'astro/config';

export default defineConfig({
  redirects: {
    '/old-page': '/new-page',
    '/blog': 'https://example.com/blog',                // Astro 5.2+ external URLs
    '/legacy': { status: 302, destination: '/new' },    // explicit status
  },
});
```

Default status is `301`. Static (no adapter) sites use `<meta http-equiv="refresh">`. Read [config.md](config.md#redirects).

### Dynamic (page-level only)

```astro
---
if (!isLoggedIn(cookie)) {
  return Astro.redirect('/login');
}
---
```

❌ INCORRECT — `Astro.redirect()` from a child component:
```astro
---
// inside a Card.astro component
return Astro.redirect('/login'); // does nothing
---
```

✅ CORRECT — only at page top-level frontmatter.

## Rewrites (Astro 4.13+)

Same URL in the browser, different content rendered. Triggers a fresh render phase — **middleware re-runs**:

```astro
---
return Astro.rewrite('/es/articles/introduction');
---
```

## Route Priority Order

Highest wins:

1. Reserved Astro routes (`_astro/`, `_server-islands/`, `_actions/`)
2. More path segments beats fewer
3. Static routes beat dynamic routes
4. Named param `[page]` beats rest param `[...slug]`
5. Prerendered dynamic routes beat server dynamic routes
6. Endpoints beat pages
7. File-based routes beat configured redirects
8. Alphabetical as final tiebreaker

## Decision Matrix — Static vs On-Demand

| Concern | Static (`output: 'static'`) | On-demand (`output: 'server'` or `prerender = false`) |
| :--- | :--- | :--- |
| Dynamic params | Enumerate via `getStaticPaths()` | Read `Astro.params` directly |
| Multiple rest params | Allowed | Only one `[...slug]` per file |
| Param decoding | Manual `decodeURI()` if needed | Manual `decodeURI()` if needed |
| Redirects | Need adapter for non-301 statuses | Full status/header control |
| Rewrites | Build-time | Runtime (re-runs middleware) |

## Footguns

❌ **Non-ASCII slugs are not auto-decoded.** `getStaticPaths()` returns them as-is — `decodeURI()` manually:
```ts
const dog = decodeURI(Astro.params.dog ?? '');
```

❌ **`Astro.redirect()` only at page level.** Calling from a child does nothing.

❌ **`Astro.rewrite()` re-runs middleware** — duplicate work, possible loops if not gated.

❌ **Multiple `[...slug]` patterns silently ignored in SSR.** Only one rest param per file.

❌ **File-based routes shadow configured redirects.** Adding `src/pages/old-page.astro` will beat a configured `'/old-page'` redirect — see priority order above.

## Best Practices

- **Use plain `<a href="/path/">`** — no framework Link component.
- **Prefix excluded files/dirs with `_`** so they don't become routes.
- **For SEO-critical paths, prefer redirects (301/308) over rewrites** (silent URL preservation hurts canonicals).
- **In static mode with adapter, use the object form `{ status, destination }`** for non-301 redirects.
- **Always `decodeURI()` params** if URLs contain Unicode or percent-encoding.

If you need deeper documentation, read <https://docs.astro.build/en/guides/routing/>.
