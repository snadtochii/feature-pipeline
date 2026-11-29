# Framework Components (React, Vue, Svelte, Solid, Preact, Lit, Alpine)

Astro mounts UI-framework components as **islands**: server-rendered to HTML, hydrated only when explicitly requested via `client:*` directives. Multiple frameworks coexist freely on a single page.

For the conceptual model and the directive matrix, read [islands-overview.md](islands-overview.md).
For Qwik specifically, read [qwik-islands.md](qwik-islands.md) — Qwik does **not** use `client:*`.

## Officially Supported Frameworks

| Framework | Integration |
| :--- | :--- |
| React | `@astrojs/react` |
| Preact | `@astrojs/preact` |
| Vue | `@astrojs/vue` |
| Svelte | `@astrojs/svelte` |
| Solid | `@astrojs/solid-js` |
| Alpine.js | `@astrojs/alpinejs` |
| Lit | `@astrojs/lit` |

Community: Qwik (`@qwikdev/astro`), Angular, others.

## Installation

```bash
npx astro add react      # or vue, svelte, solid, preact, alpinejs, lit
```

This adds the package, inserts the integration into `astro.config.mjs`'s `integrations: [...]`, and updates `tsconfig.json` with the framework's JSX/types.

## Mounting a Component

```astro
---
import MyReactComponent from '../components/MyReactComponent.jsx';
---
<MyReactComponent />              <!-- static HTML, zero JS -->
<MyReactComponent client:load />  <!-- hydrate on load -->
```

By default, the component renders to static HTML on the server and ships **zero JS**. Opt into JS via `client:*`. Read [islands-overview.md](islands-overview.md) for the directive decision matrix.

## Props and Serialization

Hydrated island props are JSON-serialized and embedded in the page.

✅ Allowed: primitives, plain objects, arrays, `Map`, `Set`, `Date`, `RegExp`, `BigInt`, `URL`, typed arrays.

❌ Not allowed: functions, class instances, DOM refs.

❌ INCORRECT — function prop on a hydrated island:
```astro
<ReactCounter client:load onChange={(n) => save(n)} />
```

✅ CORRECT — pass primitives, wire side-effects inside the island:
```astro
<ReactCounter client:load productId={product.id} />
```

## Slots and Children

React/Preact/Solid use `children`:

```astro
<MyReactSidebar>
  <p>Content here</p>
</MyReactSidebar>
```

Svelte/Vue use `<slot />`:

```svelte
<aside>
  <main><slot /></main>
</aside>
```

Named slots are **kebab-case in `.astro`, camelCase in React/Preact/Solid**:

```astro
<MySidebar>
  <h2 slot="title">Menu</h2>
  <ul slot="social-links">
    <li>...</li>
  </ul>
</MySidebar>
```

## Mixing Frameworks on a Page

Multiple frameworks coexist in one `.astro`:

```astro
---
import MyReactComponent  from '../components/ReactCard.jsx';
import MySvelteComponent from '../components/SvelteButton.svelte';
import MyVueComponent    from '../components/VueWidget.vue';
---
<MySvelteComponent client:load />
<MyReactComponent  client:visible />
<MyVueComponent />
```

A single framework component file (`.jsx`, `.svelte`, `.vue`) **cannot** internally use components from another framework. Cross-framework composition happens in `.astro`.

## Nesting Framework Components

```astro
---
import ReactSidebar from '../components/ReactSidebar.jsx';
import SvelteButton from '../components/SvelteButton.svelte';
---
<ReactSidebar client:load>
  <div slot="actions">
    <SvelteButton client:idle />
  </div>
</ReactSidebar>
```

Each island hydrates independently.

## CRITICAL — `.astro` Components Cannot Be Imported From Framework Files

```jsx
// MyReactComponent.jsx
import Card from './Card.astro';     // does not work — module resolution fails
```

✅ CORRECT — pass the `.astro` output as a slot child from a parent `.astro`:

```astro
---
import MyReactComponent  from '../components/MyReactComponent.jsx';
import MyAstroComponent  from '../components/MyAstroComponent.astro';
---
<MyReactComponent client:load>
  <MyAstroComponent slot="name" />
</MyReactComponent>
```

The `.astro` rendered output is inserted as a child node — it stays static HTML.

## CRITICAL — `.astro` Components Cannot Be Hydrated

```astro
<MyAstroComponent client:load />     <!-- ERROR -->
```

`.astro` is a server-only template. For interactivity inside an `.astro` component, use a `<script>` (read [client-scripts.md](client-scripts.md)) or a framework island.

## SSR Constraints

Component code that touches `window` / `document` at module top level cannot SSR:

❌ INCORRECT:
```jsx
const w = window.innerWidth;            // crashes during SSR
export default function W() { ... }
```

✅ CORRECT — move to lifecycle hook, or use `client:only`:
```astro
<ResponsiveThing client:only="react" />
```

## Best Practices

- **Default to no directive** — opt into hydration only where interactivity is required.
- **Pick the cheapest `client:*`** that meets the UX bar: `visible` > `idle` > `load`.
- **Use `client:only` only when SSR is impossible**; reserve layout space (CSS height or fallback slot) to avoid CLS.
- **Pass only serializable props**; wire callbacks inside the island.
- **Compose cross-framework UIs in `.astro`**, not inside framework files.
- **For Qwik, omit `client:*` entirely** — Qwik resumability handles it. Read [qwik-islands.md](qwik-islands.md).

If you need deeper documentation, read <https://docs.astro.build/en/guides/framework-components/>.
