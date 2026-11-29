# Configuring Astro

`astro.config.mjs` is the single source of truth for build, dev server, integrations, adapter, redirects, env schema, image config, and Vite passthrough. Use `defineConfig()` so the agent and IDE get type-checked options.

## Minimal Skeleton

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';

export default defineConfig({
  // options here
});
```

`.js`, `.mjs`, and `.ts` all work. `.mjs` matches Astro starters and avoids a TS compile hop.

## Top-Level Fields

| Field | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `root` | string | `"."` | Project root |
| `srcDir` | string | `"./src"` | |
| `publicDir` | string | `"./public"` | |
| `outDir` | string | `"./dist"` | |
| `site` | string | — | Required for sitemaps, RSS, canonical URLs, `Astro.site` |
| `base` | string | — | Set only when deploying to a sub-path |
| `trailingSlash` | `'always'` \| `'never'` \| `'ignore'` | `'ignore'` | |
| `output` | `'static'` \| `'server'` | `'static'` | **`'hybrid'` was removed in Astro 5** — see below |
| `adapter` | `AstroIntegration` | — | Required for `output: 'server'`; allowed (and useful) for static + per-route SSR |
| `integrations` | `AstroIntegration[]` | `[]` | UI renderers, MDX, sitemap, etc. **Tailwind v4 is NOT here.** |
| `vite` | `ViteUserConfig` | — | Plugin passthrough — Tailwind v4 lives here |
| `redirects` | `Record<string, RedirectConfig>` | `{}` | |
| `image` | object | — | `responsiveStyles`, `layout`, `breakpoints` (Astro 5) |
| `prefetch` | object \| boolean | — | `prefetchAll`, `defaultStrategy` |
| `env` | object | `{}` | `schema`, `validateSecrets`. Read [env.md](env.md) |
| `session` | object | — | SSR sessions config (Astro 5) |
| `security` | object | — | `checkOrigin`, `csp`, body-size limits (Astro 5) |
| `fonts` | `FontFamily[]` | — | Astro 5 fonts API |
| `build` | object | — | `concurrency` (Astro 5), `format`, `assetsPrefix` |
| `server` | object | — | dev/preview server options |

## `output` Decision Matrix (Astro 5)

| Mode | Default behavior | Per-route override | Use when |
| :--- | :--- | :--- | :--- |
| `'static'` | All pages prerendered at build | `export const prerender = false;` opts a single route into SSR | Content site, blog, marketing, storefront with API routes |
| `'server'` | All pages SSR per request | `export const prerender = true;` opts into static | App-shell, dashboard, auth-gated UI, request-time personalization |

**CRITICAL AGENT GUIDANCE**: `output: 'hybrid'` was **removed in Astro 5**. Migrating projects: drop `'hybrid'`, choose `'static'` or `'server'`, and toggle individual routes with `export const prerender = true|false;`.

❌ INCORRECT — Astro 5:
```js
export default defineConfig({ output: 'hybrid' }); // invalid
```

✅ CORRECT — static-first with selective SSR:
```js
// astro.config.mjs
export default defineConfig({ output: 'static', adapter: vercel() });

// src/pages/api/checkout.ts
export const prerender = false; // this route is SSR
```

Read [rendering-strategies.md](rendering-strategies.md) for the full per-route matrix.

## Adapter Wiring

### Vercel (static + serverless)

```js
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

export default defineConfig({
  output: 'static',
  adapter: vercel(),
});
```

With `output: 'static'`, the Vercel adapter still ships — it generates Vercel's static build output plus serverless functions for any `prerender = false` routes.

### Node (standalone server)

```js
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
});
```

Read [rendering-strategies.md](rendering-strategies.md) for adapter selection criteria.

## Integrations vs Vite Plugins

This is the line agents most often cross. Get it wrong and Tailwind v4 silently does nothing.

```js
import { defineConfig } from 'astro/config';
import qwik from '@qwikdev/astro';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  integrations: [qwik(), mdx()],         // UI renderers, content, sitemap, etc.
  vite: {
    plugins: [tailwindcss()],            // Tailwind v4 lives HERE
  },
});
```

**CRITICAL AGENT GUIDANCE**: Tailwind v4 is **not** an Astro integration — it is a Vite plugin via `@tailwindcss/vite`. The legacy `@astrojs/tailwind` integration is Tailwind 3 only. Read [tailwind-css.md](tailwind-css.md).

❌ INCORRECT — v4 in `integrations`:
```js
import tailwind from '@astrojs/tailwind';
export default defineConfig({ integrations: [tailwind()] }); // v3 path
```

✅ CORRECT — v4 in `vite.plugins`:
```js
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ vite: { plugins: [tailwindcss()] } });
```

## Reading `.env` Inside the Config File

`.env` files are **not** auto-loaded inside `astro.config.mjs`. `import.meta.env` is undefined here.

❌ INCORRECT:
```js
const url = import.meta.env.PUBLIC_API_URL; // undefined in config
```

✅ CORRECT — Vite's `loadEnv`:
```js
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

const { PUBLIC_API_URL } = loadEnv(process.env.NODE_ENV, process.cwd(), '');
// '' = empty prefix → load all vars, including non-PUBLIC_

export default defineConfig({ /* use PUBLIC_API_URL here */ });
```

`pnpm` users: install `vite` explicitly to use `loadEnv`.

## Redirects

```js
export default defineConfig({
  redirects: {
    '/old': '/new',
    '/blog/[...slug]': '/articles/[...slug]',
    '/about': 'https://external.com/about',
    '/news': { status: 302, destination: 'https://external.com/news' },
  },
});
```

Static (no adapter) sites use `<meta http-equiv="refresh">`. SSR adapters return real HTTP status codes (default 301 for GET, 308 for others).

## Server Options

```js
server: {
  port: 4321,        // default
  host: false,       // string | boolean — true exposes on LAN
  open: false,       // string | boolean — auto-open browser
  headers: {},       // OutgoingHttpHeaders
  allowedHosts: [],  // Array<string>
}
```

Function form for command-aware config:

```js
server: ({ command }) => ({
  port: command === 'dev' ? 4321 : 4000,
})
```

## `trailingSlash`

| Value | Behavior |
| :--- | :--- |
| `'ignore'` (default) | URLs with or without trailing slash both match |
| `'always'` | Require trailing slash; non-matching gets 301/308 in production |
| `'never'` | Forbid trailing slash; non-matching gets 301/308 in production |

## Canonical Project Snippet — static + Vercel + Qwik + Tailwind v4

```js
// astro.config.vercel.ts
import { defineConfig } from 'astro/config';
import qwikdev from '@qwikdev/astro';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';

export default defineConfig({
  prefetch: true,
  integrations: [qwikdev()],
  vite: { plugins: [tailwindcss()] },
  output: 'static',
  adapter: vercel(),
});
```

This is the wiring used by `big-leaves-astro`. It works with `output: 'static'` while keeping API routes opt-in via `export const prerender = false;`.

## Best Practices

- **Use `defineConfig()`** — gives types and IntelliSense even in `.mjs`/`.js`.
- **Set `site`** if you need sitemaps, RSS, canonical URLs, or `Astro.site` in templates.
- **Set `base` only** when deploying to a sub-path. Otherwise leave undefined.
- **Keep `output` and adapter consistent**: `'server'` requires an adapter; `'static'` works without one but benefits from one for serverless-backed routes.
- **Tailwind v4 → `vite.plugins`. Renderers/MDX/sitemap → `integrations`.** Never the reverse.
- **Use `loadEnv` (not `import.meta.env`) inside `astro.config.mjs`.**

If you need deeper documentation, read <https://docs.astro.build/en/reference/configuration-reference/>.
