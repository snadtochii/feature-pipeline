# Astro Components

`.astro` components are HTML-first templates with a build-time JavaScript fence and a JSX-flavored template body. They render to static HTML and ship **zero client-side runtime** by default. Use them for pages, layouts, presentational units, and any non-interactive UI.

## Anatomy — The Fence

```astro
---
// Component Script (frontmatter): runs at build time on the server
import Banner from '../components/Banner.astro';
import { getProducts } from '../lib/api';

interface Props {
  title: string;
  greeting?: string;
}

const { title, greeting = 'Hello' } = Astro.props;
const products = await getProducts(); // top-level await is supported
---
<!-- Component Template: HTML with {expressions} -->
<section>
  <Banner title={title} />
  <h1>{greeting}, world!</h1>
  <ul>
    {products.map((p) => <li>{p.name}</li>)}
  </ul>
</section>
```

The script block (between `---` fences) never ships to the browser. The template uses JSX-style expressions in `{}`.

## Props

Always type with an `interface Props` and destructure with defaults:

```astro
---
interface Props {
  name: string;
  greeting?: string;
}
const { greeting = 'Hello', name } = Astro.props;
---
<h2>{greeting}, {name}!</h2>
```

## Slots

### Default slot

```astro
---
// Wrapper.astro
const { title } = Astro.props;
---
<div id="content-wrapper">
  <h1>{title}</h1>
  <slot />
</div>
```

```astro
<Wrapper title="Fred's Page">
  <h2>All about Fred</h2>
</Wrapper>
```

### Named slots

```astro
---
// CustomTable.astro
---
<table>
  <thead><slot name="header" /></thead>
  <tbody><slot name="body" /></tbody>
</table>
```

```astro
<CustomTable>
  <tr slot="header"><th>Name</th><th>Price</th></tr>
  <tr slot="body"><td>Fern</td><td>£12</td></tr>
</CustomTable>
```

### Slot fallback

```astro
<slot name="title">
  <h1>Default title</h1>
</slot>
```

Fallback renders only when **no element** with that slot name is passed. Passing an empty wrapper still suppresses fallback.

### Multi-element named slot via `<Fragment>`

```astro
<CustomTable>
  <Fragment slot="header">
    <tr><th>Name</th></tr>
    <tr><th>Price</th></tr>
  </Fragment>
</CustomTable>
```

### Forwarding slots

```astro
---
import BaseLayout from './BaseLayout.astro';
---
<BaseLayout>
  <slot name="head" slot="head" />
  <slot />
</BaseLayout>
```

## Astro Globals

| Global | Purpose |
| :--- | :--- |
| `Astro.props` | Component attributes from the parent |
| `Astro.slots` | Programmatic inspection (`Astro.slots.has('name')`, `Astro.slots.render('name')`) |
| `Astro.url` | URL of the current page |
| `Astro.request` | Standard `Request` object (SSR-meaningful) |
| `Astro.cookies` | Read/write cookies (SSR-meaningful) |
| `Astro.locals` | Per-request scratchpad (middleware → page). Read [middleware.md](middleware.md) |
| `Astro.generator` | `<meta name="generator">` string helper |

`Astro.glob()` is **deprecated**; use `import.meta.glob()` or content collections instead. Read [content-collections.md](content-collections.md).

## CRITICAL — `.astro` Components Cannot Be Hydrated

`.astro` is a server-only template. It produces static HTML and has no client runtime to hydrate.

❌ INCORRECT:
```astro
<MyAstroComponent client:load />     <!-- ERROR: not allowed -->
```

✅ CORRECT — for interactivity, use a `<script>` (read [client-scripts.md](client-scripts.md)) or a framework island:
```astro
<MyReactComponent client:load />
```

## Importing `.astro` Into Framework Components

You **cannot** `import` an `.astro` file from a `.jsx` / `.svelte` / `.vue` file. The build will fail at module resolution.

❌ INCORRECT:
```jsx
import Card from './Card.astro';     // does not work
```

✅ CORRECT — pass the `.astro` output as a slot child from a parent `.astro`:
```astro
<MyReactComponent client:visible>
  <MyAstroComponent slot="name" />
</MyReactComponent>
```

The `.astro` rendered output is inserted as a child node — it stays static HTML.

## Footguns

❌ **Named slots must be direct children of the receiving component.** Wrapping `<div slot="x">…</div>` in another wrapper breaks slot routing **silently** — the content lands in the default slot.

❌ **Slot fallback only fires when the slot element is absent**, not when it is empty. For empty-state UI, use `Astro.slots.has('name')` checks explicitly.

❌ **Dynamic slot names are not supported** in `.astro`:
```astro
<slot name={dynamicName} />          <!-- not supported -->
```
Use a framework component if you need dynamic composition.

❌ **`.html` components have no fence, no imports, no expressions.** `<script>` inside `.html` is treated as `is:inline`. Don't reach for `.html` to "simplify" — you lose all dynamic features.

## Best Practices

- **Type props with `interface Props`** and destructure with defaults.
- **Prefer composition (slots) over prop drilling** for layout-shaped data.
- **Keep the fence focused**: imports, fetches, derived constants — no side-effecting client logic.
- **Use `<Fragment>` to pass multi-element named slot content** without an HTML wrapper.
- **Reach for a framework island only when DOM interactivity needs framework state** — a `<script>` tag often suffices.
- **Treat `Astro.glob()` as deprecated** — use `import.meta.glob()` or content collections.

If you need deeper documentation, read <https://docs.astro.build/en/basics/astro-components/>.
