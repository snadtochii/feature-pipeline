# Prefetch

Built-in client-side prefetching of internal links to make navigations feel near-instant. Stable, built into Astro core since 3.5.0 (replaced the deprecated `@astrojs/prefetch` integration). Works in `output: 'static'` — no adapter required.

## Configuration

Enable globally:

```js
// astro.config.mjs
export default defineConfig({
  prefetch: true,
});
```

Customize default strategy:

```js
export default defineConfig({
  prefetch: {
    defaultStrategy: 'viewport',
  },
});
```

Prefetch every internal link:

```js
export default defineConfig({
  prefetch: {
    prefetchAll: true,
  },
});
```

Disable entirely:

```js
export default defineConfig({
  prefetch: false,
});
```

## Per-Link Control

```html
<!-- Default strategy (hover) -->
<a href="/about" data-astro-prefetch>About</a>

<!-- Explicit strategies -->
<a href="/about" data-astro-prefetch="hover">About</a>
<a href="/about" data-astro-prefetch="tap">About</a>
<a href="/about" data-astro-prefetch="viewport">About</a>
<a href="/about" data-astro-prefetch="load">About</a>

<!-- Opt out (only meaningful when prefetchAll: true) -->
<a href="/about" data-astro-prefetch="false">About</a>
```

## Programmatic Prefetch

```html
<script>
  import { prefetch } from 'astro:prefetch';

  document.getElementById('btn').addEventListener('click', () => {
    prefetch('/about');
  });
</script>
```

```html
<script>
  import { prefetch } from 'astro:prefetch';

  // Bypass slow-connection / data-saver throttle
  prefetch('/about', { ignoreSlowConnection: true });

  // Speculation Rules eagerness — Astro 5.6+ with experimental.clientPrerender
  prefetch('/data-heavy-dashboard', { eagerness: 'conservative' });
  prefetch('/getting-started');                          // defaults to 'immediate'
  prefetch('/terms-of-service', { eagerness: 'moderate' });
</script>
```

## Strategies

| Strategy | Triggered when | Best for | Bandwidth |
| :--- | :--- | :--- | :--- |
| `hover` *(default)* | Pointer enters or link gains focus | General nav | Low |
| `tap` | Pointer/finger goes down, before click fires | Mobile-heavy traffic | Very low |
| `viewport` | Link scrolls into the viewport (IntersectionObserver) | Below-fold links, footers | Medium |
| `load` | As soon as the page loads | Critical "next page" path | High |

## Default Behavior

- Prefetch script ships once `prefetch: true` is set, but **no link is prefetched without `data-astro-prefetch`** unless `prefetchAll: true`.
- Only **internal** links are eligible.
- Browser data-saver / `Save-Data` / known-slow connections automatically suppress prefetches (`ignoreSlowConnection: true` overrides).
- Uses `<link rel="prefetch">` when supported; falls back to `fetch()`. Firefox/Safari require sane `Cache-Control` / `ETag` for the prefetch to be reused on actual navigation.

## Interaction with View Transitions

Adding `<ClientRouter />` (read [view-transitions.md](view-transitions.md)) automatically turns prefetch on with `prefetchAll: true`. Override in `astro.config.mjs` if that's too aggressive:

```js
export default defineConfig({
  prefetch: { prefetchAll: false },   // require explicit data-astro-prefetch even with ClientRouter
});
```

## Decision Matrix

| Goal | Setting |
| :--- | :--- |
| Every link should be ready before click | `prefetchAll: true` (default `hover`) |
| Just the primary nav | Default config + `data-astro-prefetch` per link |
| Mobile-first, save bandwidth | `defaultStrategy: 'tap'` |
| Long landing page with below-fold CTAs | `defaultStrategy: 'viewport'` |
| A single "next likely" page | `prefetch('/next', { eagerness: 'immediate' })` from JS |

## Footguns

❌ **`data-astro-prefetch` does nothing if `prefetch` is not enabled** in `astro.config.mjs`. The HTML compiles silently without warning. Always pair the attribute with config.

❌ **`prefetchAll: true` + 500-link sitemap + `load` strategy** = bandwidth blowout. Chrome may rate-limit. Keep default `hover` or use `viewport` for below-fold lists.

❌ **Relying on prefetch without `Cache-Control` headers** — Safari/Firefox refetch on click anyway, and ETag fails in Safari private windows.

## Best Practices

- **Turn `prefetch: true` on**; leave `defaultStrategy: 'hover'` until you have data.
- **Use `viewport` for primary-nav and product-grid links**; use `tap` if mobile-dominant.
- **Ensure `Cache-Control` / `ETag` are sane** on the static deployment (Vercel sets these by default; verify).
- **Avoid `prefetchAll: true` on link-dense pages.**
- **Keep `prefetch: false` deliberately** for very limited-bandwidth audiences.

If you need deeper documentation, read <https://docs.astro.build/en/guides/prefetch/>.
