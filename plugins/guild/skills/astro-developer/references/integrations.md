# Working with Integrations

Astro integrations extend the framework — UI renderers (React, Vue, Svelte, Solid, Qwik), SSR adapters (Vercel, Node, Cloudflare, Netlify), content tooling (MDX, Markdoc), and cross-cutting features (sitemap, partytown, db). Most are added via `astro add`, which handles the install + config wiring.

Tailwind v4 is **not** an integration — it's a Vite plugin. Read [tailwind-css.md](tailwind-css.md).

## `astro add` — The Recommended Path

```bash
npx astro add react              # single
npx astro add react sitemap mdx  # multiple at once
```

`astro add` runs an interactive wizard that:

1. Installs the npm package (and peer deps when possible).
2. Imports it in `astro.config.mjs`.
3. Pushes it onto the `integrations` array.

If the wizard prints `Cannot find package` warnings, install the missing peer manually:

```bash
npm install <package-name>
```

## Official Integrations

| Category | Packages |
| :--- | :--- |
| Front-end Frameworks (renderers) | `@astrojs/alpinejs`, `@astrojs/preact`, `@astrojs/react`, `@astrojs/solid-js`, `@astrojs/svelte`, `@astrojs/vue` |
| SSR Adapters | `@astrojs/cloudflare`, `@astrojs/netlify`, `@astrojs/node`, `@astrojs/vercel` |
| Other Official | `@astrojs/db`, `@astrojs/markdoc`, `@astrojs/mdx`, `@astrojs/partytown`, `@astrojs/sitemap` |

Notes:
- **Tailwind**: not in the integrations list. Use `@tailwindcss/vite` in `vite.plugins` (Tailwind v4). Read [tailwind-css.md](tailwind-css.md).
- **Qwik**: third-party — `@qwikdev/astro`. Read [qwik-islands.md](qwik-islands.md).

## Three Ways to Register

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import installedIntegration from '@astrojs/vue';
import localIntegration from './my-integration.js';

export default defineConfig({
  integrations: [
    // 1. From an installed npm package
    installedIntegration(),
    // 2. From a local JS file
    localIntegration(),
    // 3. Inline object literal
    { name: 'namespace:id', hooks: { /* ... */ } },
  ],
});
```

## Customizing an Integration

Pass options through the factory:

```js
integrations: [
  sitemap({ filter: true }),
];
```

## Conditional Toggling (Falsy Values)

Falsy entries are dropped at config time — useful for platform / env gating:

```js
integrations: [
  process.platform !== 'win32' && sitemap(),       // skip on Windows
  import.meta.env.PROD && partytown(),             // disable in dev
];
```

## Custom Integrations API (Terse)

`AstroIntegration` defines a `name` and a `hooks` object. Hooks fire at predictable lifecycle points:

| Hook | When |
| :--- | :--- |
| `astro:config:setup` | Resolving config — register Vite plugins, inject scripts/routes/middleware |
| `astro:config:done` | Final config frozen — read-only access |
| `astro:server:setup` | Dev server created (Vite middleware available) |
| `astro:server:start` | Dev server listening |
| `astro:server:done` | Dev server shutting down |
| `astro:build:start` | Build begins |
| `astro:build:setup` | Customize Vite/Rollup build config |
| `astro:build:generated` | Static assets generated, before output written |
| `astro:build:ssr` | SSR bundle finalized |
| `astro:build:done` | Build finished — adapter writes output / log report |

For full hook signatures, defer to the [Integration API reference](https://docs.astro.build/en/reference/integrations-reference/). This is advanced — most consumers only ever *use* integrations, never author them.

## Footguns

❌ **Manually editing `astro.config.mjs` and forgetting `npm install`** — build fails with module-not-found.

❌ **Adding an SSR adapter when `output: 'static'`** (or vice versa) — the adapter's `astro:config:setup` hook can switch the build mode unexpectedly. Verify `output` after running `astro add vercel` etc.

❌ **Order matters when integrations inject scripts** that depend on each other. Adapters last, framework renderers first, augmenting tools (sitemap, partytown) in between.

❌ **Tailwind v4 in `integrations`** — it's a Vite plugin, not an integration. Putting `@astrojs/tailwind` there installs Tailwind v3 instead.

## Best Practices

- **Prefer `astro add <name>` over hand-editing config** — it handles peer deps and config injection.
- **Pin integration versions alongside your `astro` version** in `package.json`; mismatches break hooks.
- **Use falsy conditional entries** (`condition && integration()`) instead of branching `defineConfig` calls.
- **Order the `integrations` array deliberately**: renderers first, augmenters in the middle, adapter last.
- **Search the official directory before adopting a community integration**: <https://astro.build/integrations/>. Confirm `astro-integration` is in its `keywords`.

If you need deeper documentation, read <https://docs.astro.build/en/guides/integrations/>.
