# Styling and CSS

Astro processes `<style>` blocks (scoped by default), CSS imports, preprocessors, CSS variables, and external stylesheets through Vite. The cascade is well-defined and the directives (`is:global`, `is:inline`, `define:vars`, `class:list`) cover most needs.

For Tailwind v4 specifics, read [tailwind-css.md](tailwind-css.md).

## Scoped `<style>` (default)

```astro
<style>
  h1 { color: red; }
  .text { color: blue; }
</style>
```

Compiled to per-component data attributes:

```css
h1[data-astro-cid-hhnqfkh6] { color: red; }
.text[data-astro-cid-hhnqfkh6] { color: blue; }
```

Properties:
- Styles do not leak out of the component.
- Low-specificity selectors are safe.
- Highest precedence at equal specificity.

## CRITICAL — Scoped Styles Can Leak Through `class` to Children

Astro annotates the **child's root element** with the parent's `data-astro-cid-*`. So a parent rule like `.title` matches a child `<h2 class="title">` even though the rule is "scoped." Use distinctive class names per component to avoid collisions.

## `is:global`

```astro
<style is:global>
  h1 { color: red; }
</style>
```

Mixed mode via `:global()`:

```astro
<style>
  h1 { color: red; }                    /* scoped */
  article :global(h1) { color: blue; }  /* pierces into children */
</style>
```

Use for resets, CMS-rendered HTML, or markdown body styles. Default to scoped.

## `is:inline`

```astro
<style is:inline>
  body { background: black; }
</style>
```

`is:inline` skips Astro's CSS pipeline entirely — no scoping, no hashing, no minification, no bundle dedup. Use only for tiny critical-CSS blocks or third-party-required exact markup.

## `define:vars`

```astro
---
const foregroundColor = 'rgb(221 243 228)';
const backgroundColor = 'rgb(24 121 78)';
---
<style define:vars={{ foregroundColor, backgroundColor }}>
  h1 {
    background-color: var(--backgroundColor);
    color: var(--foregroundColor);
  }
</style>
```

❌ **Variables are bound at build time. There is no runtime reactivity.**

For dynamic theming, use `data-*` attributes + plain CSS variables in a global stylesheet:

```css
:root[data-theme='dark']  { --bg: #111; }
:root[data-theme='light'] { --bg: #fff; }
```

## `class:list`

```astro
---
const { isRed } = Astro.props;
---
<div class:list={['box', { red: isRed }]}>
  <slot />
</div>
```

Accepts strings, arrays, objects, `Set`s, and nested combinations. Falsy values dropped.

## Forwarding `class` Through Children

Children do not auto-merge `class`. Forward explicitly:

```astro
---
const { class: className, ...rest } = Astro.props;
---
<div class={className} {...rest}>
  <slot />
</div>
```

## Inline Styles

```astro
<p style={{ color: 'brown', textDecoration: 'underline' }}>obj form</p>
<p style="color: brown; text-decoration: underline;">string form</p>
```

## External Stylesheets

ESM import (bundled and optimized):

```astro
---
import '../styles/utils.css';
---
```

NPM package CSS:

```astro
---
import 'package-name/styles.css';
---
```

For deep imports without an extension, configure Vite SSR:

```js
// astro.config.mjs
export default defineConfig({
  vite: { ssr: { noExternal: ['package-name'] } },
});
```

`<link>` (lowest precedence, no bundling):

```astro
<head>
  <link rel="stylesheet" href="/styles/global.css" />
</head>
```

## Cascade Order

At equal specificity, precedence (lowest → highest):

| Rank | Source |
| :--- | :--- |
| 1 | `<link rel="stylesheet">` in `<head>` |
| 2 | Imported stylesheets (`import './x.css'`) |
| 3 | Component scoped `<style>` |

Specificity is evaluated **first**; cascade order only breaks ties. A `div > h1` from an imported sheet still beats a scoped `h1` because of higher specificity.

## Preprocessors

```bash
npm install sass    # or stylus, or less
```

```astro
<style lang="scss">
  $color: red;
  h1 { color: $color; }
</style>
```

LightningCSS as the transformer:

```js
export default defineConfig({
  vite: { css: { transformer: 'lightningcss' } },
});
```

## CSS Modules (in framework components)

```jsx
import Styles from './styles.module.css';
export default () => <div className={Styles.container}>…</div>;
```

Filename **must** include `.module.` (`.module.css` / `.module.scss`).

## Production Bundling

```js
// astro.config.mjs
export default defineConfig({
  build: { inlineStylesheets: 'auto' },          // 'never' | 'always' | 'auto' (default)
  vite: { build: { assetsInlineLimit: 1024 } },
});
```

Default: stylesheets <4 kB inline, larger ones link out.

## Decision Table — `<style>` Directive Picker

| Need | Use |
| :--- | :--- |
| Default component CSS | `<style>` (scoped) |
| Reset / CMS body / markdown styling | `<style is:global>` |
| Pierce into a child element | `<style>` with `:global(selector)` |
| Tiny critical CSS, exact bytes | `<style is:inline>` (rare) |
| Build-time CSS variable from frontmatter | `<style define:vars={{...}}>` |
| Conditional class composition | `class:list={[...]}` |

## Footguns

❌ **Importing a CSS file applies it globally**, even if the component is never rendered. The import side-effect ships the styles. Treat CSS imports as global.

❌ **`define:vars` is build-time only.** No theme switching at runtime via `define:vars`.

❌ **Bypassing the bundler** with `?raw` + `is:inline` is almost never worth it — you lose minification, hashing, and dedup.

## Best Practices

- **Default to scoped `<style>`**; reach for `is:global` only for resets, third-party HTML, or markdown body.
- **Use unique class names per component** to avoid leakage through parent scoping.
- **Pass dynamic visual state via `data-*` attributes + global CSS vars**, not `define:vars`.
- **Forward `class` from parent to child Astro components explicitly.**
- **Prefer ESM CSS imports over `<link>`** for deduplication and cache busting.

If you need deeper documentation, read <https://docs.astro.build/en/guides/styling/>.
