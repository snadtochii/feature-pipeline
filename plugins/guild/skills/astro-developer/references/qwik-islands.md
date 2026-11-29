# Qwik Islands in Astro

`@qwikdev/astro` mounts Qwik components as **resumable islands**. Qwik handles its own loading via the `$` lazy boundary and the optimizer — Astro's `client:*` directives are not used and not needed.

This reference covers only the **Astro side** of the integration:
- How to wire `@qwikdev/astro`
- TypeScript JSX configuration
- Mounting a Qwik component from `.astro`
- Passing props from server to island
- When data fetching belongs in `.astro` vs in the Qwik component

For everything inside the Qwik component (`component$`, `useSignal`, `useStore`, `useTask$`, `useResource$`, `$()` boundaries, QRLs, slots, events like `onClick$`), **defer to the `guild:qwik-developer` skill**. It owns the Qwik internals; this skill stops at the mount point.

## Setup

In an existing Astro project:

```bash
npx astro add @qwikdev/astro
```

`astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import qwikdev from '@qwikdev/astro';

export default defineConfig({
  integrations: [qwikdev()],
});
```

## CRITICAL — `tsconfig.json`

Without `"jsxImportSource": "@builder.io/qwik"`, `.tsx` files break with `Cannot find package '@builder.io/qwik'`:

```json
{
  "extends": "astro/tsconfigs/strict",
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@builder.io/qwik"
  }
}
```

This makes `.tsx` files default to Qwik, not React. If you also need React islands, you'll need a different setup — Qwik and React both want `jsxImportSource`, so they don't share `tsconfig.json`. The supported pattern is one renderer per project.

## Mounting a Qwik Component

```astro
---
import Counter from '../components/counter.tsx';
const initialCount = 5;        // server-side data
---
<Counter initial={initialCount} />
```

❌ **No `client:load` / `client:visible` / `client:idle`** — Qwik resumes itself.

❌ **No `client:only`** — Qwik does its own SSR + resume.

If you add a `client:*` directive, Astro will try to hydrate the component as if it were React/Vue/Solid, conflicting with Qwik's resumability model.

## Props from Server to Island

Server-side data fetched in `.astro` frontmatter passes into the Qwik component the same way as any island:

```astro
---
import Products from '../components/products.tsx';
import { fetchProducts } from '../lib/api';

const products = await fetchProducts();
---
<Products products={products} />
```

Props must be JSON-serializable (the same rule as any island — see [framework-components.md](framework-components.md)).

## Decision — Astro Frontmatter vs Qwik `useResource$`

| Need | Use |
| :--- | :--- |
| Static or build-time data fetch | Astro frontmatter (`await fetch(...)`) |
| Per-request data on a static page | `<X server:defer>` (read [server-islands.md](server-islands.md)) |
| Client-driven re-fetch (search/filter input) | `useResource$` inside the Qwik component — defer to `guild:qwik-developer` |
| Interactive UI state | `useSignal` / `useStore` inside the Qwik component — defer to `guild:qwik-developer` |

## CRITICAL — Qwik City APIs Don't Work in Astro

`@qwikdev/astro` exposes Qwik's island/component model. Qwik **City** APIs (the routing/loader layer of standalone Qwik apps) do **not** work — Astro owns routing.

❌ INCORRECT inside an Astro project:
```tsx
import { routeLoader$ } from '@builder.io/qwik-city';   // not available
export const useProducts = routeLoader$(async () => fetchProducts());
```

✅ CORRECT — fetch in Astro frontmatter, pass into the island:
```astro
---
import Products from '../components/products.tsx';
const products = await fetchProducts();
---
<Products products={products} />
```

Same applies to `routeAction$`, `server$`, `useLocation`, `useNavigate`, and any other `@builder.io/qwik-city` import. The cross-skill reference for this is `qwik-developer/references/astro-integration.md`.

## Mixing Astro and Qwik Components

You **cannot** import an `.astro` file inside a `.tsx` Qwik component — `.astro` runs only at request/build time on the server. The reverse direction (Qwik inside Astro) is the supported flow.

## Tailwind in Astro+Qwik

Wire Tailwind v4 once at the Astro level via `@tailwindcss/vite`, import the global stylesheet from your root layout, and both `.astro` files and Qwik `.tsx` components can use Tailwind utilities. Read [tailwind-css.md](tailwind-css.md).

## `<Image>` Inside Qwik Components

❌ INCORRECT — `<Image>` from `astro:assets` does **not** work inside `.tsx` Qwik components:
```tsx
import { Image } from 'astro:assets';     // Astro-only API
```

✅ CORRECT — import the asset in `.astro`, pass `asset.src` (a string URL) to the Qwik island, render with a plain `<img>`:
```astro
---
import heroImage from '../assets/hero.jpg';
import HeroIsland from '../components/hero.tsx';
---
<HeroIsland src={heroImage.src} alt="Hero" width={heroImage.width} height={heroImage.height} />
```

## Best Practices

- **Wire `@qwikdev/astro`** in the integrations array; never use `client:*` on Qwik components.
- **Set `jsxImportSource: '@builder.io/qwik'`** in `tsconfig.json` — without it, builds fail.
- **Fetch data in Astro frontmatter** for build-time/SSR; reach for `useResource$` only for client-driven re-fetches.
- **Pass JSON-serializable props** from `.astro` into Qwik islands; never functions.
- **Use plain `<img src={asset.src}>` inside Qwik components** — `<Image>` is Astro-only.
- **Defer Qwik internals to the `guild:qwik-developer` skill** — `component$`, signals, `$` boundaries, events, tasks all live there.

If you need deeper documentation, read <https://qwik.dev/docs/integrations/astro/> and <https://github.com/QwikDev/astro>.
