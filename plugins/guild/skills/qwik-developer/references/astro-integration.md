# Qwik in Astro (Qwik Islands)

Qwik runs inside Astro via the `@qwikdev/astro` integration. Each Qwik component is a **resumable island** — Qwik's optimizer handles its own code-splitting and lazy loading via `$` boundaries, so **Astro's `client:*` directives are not used and not needed**.

The split of responsibilities:

- **Astro** — routing, layouts, pages, server endpoints (`src/pages/api/`), data fetching in frontmatter, static assets.
- **Qwik** — interactive islands only. Each `.tsx` file with `component$` becomes a resumable island.

## Setup (Existing Astro Project)

```bash
npx astro add @qwikdev/astro
```

Manual install requires `@qwikdev/astro` + `@builder.io/qwik`, plus:

```js
// astro.config.mjs
import qwikdev from '@qwikdev/astro';
export default defineConfig({
  integrations: [qwikdev()],
});
```

```json
// tsconfig.json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@builder.io/qwik"
  }
}
```

## Using a Qwik Island in `.astro`

```astro
---
import Counter from '../components/counter.tsx';
const initialCount = 5;          // server-side data
---
<Counter initial={initialCount} />
```

**No `client:load` / `client:visible` / `client:idle`** — Qwik resumes itself.

## Decision Rule

| Need | Use |
|---|---|
| Interactivity in a static Astro page | Qwik component (`.tsx` with `component$`) |
| Routing, layouts | Astro file (`.astro`, `src/pages/`) |
| Server endpoints | Astro API routes (`src/pages/api/*.ts`) |
| Data fetching at request time | Astro frontmatter (the code between `---` fences) |
| Client-driven re-fetching (search/filter) | Qwik `useResource$` inside an island — see [resource.md](resource.md) |
| Forms with progressive enhancement | Astro `<form>` + API route, or Qwik island for client-rich UX |

## Footgun: Qwik City APIs Don't Work in Astro

❌ INCORRECT — using Qwik City router/loader inside an Astro project:
```tsx
import { routeLoader$ } from '@builder.io/qwik-city'; // does not work in Astro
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

The same applies to `routeAction$`, `server$`, `useLocation`, `useNavigate`, and any other `@builder.io/qwik-city` import.

## Footgun: Adding `client:*` Directives

❌ INCORRECT:
```astro
<Counter client:load />
<Counter client:visible />
```

✅ CORRECT — Qwik handles its own loading:
```astro
<Counter />
```

If you add `client:*`, Astro will try to hydrate the component as if it were React/Vue/Solid, which conflicts with Qwik's resumability model.

## Footgun: Missing `jsxImportSource`

Without `"jsxImportSource": "@builder.io/qwik"` in `tsconfig.json`, you'll see `Cannot find package '@builder.io/qwik'` errors at build time. Always set it.

## Footgun: Mixing Astro Components Inside Qwik

You cannot import an `.astro` file inside a `.tsx` Qwik component — `.astro` files run only at request/build time on the server. The reverse direction (Qwik inside Astro) is the supported flow.

## Tailwind in Astro+Qwik

Install `@tailwindcss/vite` and add it to the Astro Vite config. Import `global.css` from your top-level Astro layout:

```astro
---
import '../styles/global.css';
---
```

```css
/* src/styles/global.css */
@import "tailwindcss";
```

Both `.astro` files and Qwik `.tsx` components can then use Tailwind utilities. See [tailwind-css.md](tailwind-css.md).

## See Also

- <https://qwik.dev/docs/integrations/astro/>
- <https://github.com/QwikDev/astro>
