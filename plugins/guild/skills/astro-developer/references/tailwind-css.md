# Tailwind CSS in Astro

Tailwind v4 in Astro is wired through `@tailwindcss/vite` — a Vite plugin, **not** an Astro integration. The legacy `@astrojs/tailwind` integration is Tailwind v3 only and is being phased out.

**CRITICAL AGENT GUIDANCE — Tailwind v4:**
- Use `@tailwindcss/vite` in `vite.plugins`. Do **not** put `@astrojs/tailwind` in `integrations`.
- Use `@import "tailwindcss";` in CSS. Do **not** use `@tailwind base; @tailwind components; @tailwind utilities;` (that's v3).
- Theme tokens go in a `@theme {}` block in CSS. Do **not** create `tailwind.config.js`.
- Tailwind v4 + `@tailwindcss/vite` requires Astro **5.2.0+**.

## Setup (Astro 5.2+)

```bash
npm install -D tailwindcss @tailwindcss/vite
# or
npx astro add tailwind   # works for Astro 5.2+; installs the v4 wiring
```

### `astro.config.mjs`

```js
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  vite: { plugins: [tailwindcss()] },
});
```

### CSS entry

```css
/* src/styles/global.css */
@import "tailwindcss";
```

### Mount via root layout

```astro
---
// src/layouts/Layout.astro
import '../styles/global.css';
---
<html>
  <head>...</head>
  <body><slot /></body>
</html>
```

Now utility classes work in any `.astro` and any framework island:

```astro
<button class="bg-emerald-700 text-white px-4 py-2 rounded">Buy</button>
```

## Theme Tokens — `@theme {}`

v4 keeps theme config **in CSS**:

```css
/* src/styles/global.css */
@import "tailwindcss";

@theme {
  --color-primary: #3c8577;
  --color-primary-dark: #29564f;
  --color-primary-light: #e6f4f1;

  --font-sans: "Inter", system-ui, sans-serif;
}
```

These become utilities (`bg-primary`, `text-primary-dark`, `font-sans`) and CSS variables (`var(--color-primary)`).

## Project Convention — Never Use `@apply`

❌ INCORRECT — `@apply` in component styles:
```astro
<style>
  .button { @apply bg-emerald-700 text-white; }
</style>
```

✅ CORRECT — utility classes directly on the element:
```astro
<button class="bg-emerald-700 text-white">Buy</button>
```

This is the standard convention in the consumer project (`big-leaves-astro`) and matches Tailwind v4's recommended workflow.

## v4 Utility Renames Worth Knowing

Several utility names changed between v3 and v4. Don't regress to v3 names on new code:

| v3 | v4 |
| :--- | :--- |
| `outline-none` | `outline-hidden` (v4's `outline-none` now sets `outline-style: none`) |
| `shadow-sm` | `shadow-xs` (v3's `shadow-sm` is now v4's bare `shadow`) |
| `flex-shrink-0` | `shrink-0` |
| `flex-grow-1` | `grow` |
| `decoration-slice` | `box-decoration-slice` |

## Migration — Tailwind v3 → v4

1. Install `tailwindcss@4` and `@tailwindcss/vite`.
2. `npm uninstall @astrojs/tailwind`.
3. Remove `tailwind()` from `integrations: [...]` in `astro.config.mjs`.
4. Add `tailwindcss()` to `vite.plugins` in `astro.config.mjs`.
5. Replace `@tailwind base; @tailwind components; @tailwind utilities;` with `@import "tailwindcss";`.
6. Move `tailwind.config.js` theme tokens into a `@theme {}` block in CSS.
7. Run Tailwind's official v3 → v4 codemod for the utility renames.

## Footguns

❌ **Mixing `@astrojs/tailwind` and `@tailwindcss/vite`** — they are mutually exclusive.

❌ **Using `tailwind.config.js`** with v4 — config lives in CSS now.

❌ **`@apply` for "reusable styles"** — every CSS framework feature you'd reach `@apply` for is solved by component composition or a CSS variable.

❌ **`@tailwind base; @tailwind components; @tailwind utilities;`** — v3 syntax that breaks v4 builds.

## Best Practices

- **Wire Tailwind v4 via `vite.plugins`**, not `integrations`.
- **Single CSS entry** (`@import "tailwindcss";`) imported once from the root layout.
- **Theme tokens go in `@theme {}`**, not a JS config file.
- **Utility classes only on elements**; never `@apply` in styles.
- **Update utility names** when migrating from v3 — silent visual regressions otherwise.

If you need deeper documentation, read <https://tailwindcss.com/docs/installation/framework-guides/astro> and <https://docs.astro.build/en/guides/styling/#tailwind>.
