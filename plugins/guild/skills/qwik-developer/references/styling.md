# Styling

Qwik supports many styling approaches; the key trade-off is **lazy loading**. Per-component styles load only when that component renders. Global CSS loads on first paint. Pick based on scope and dynamism, not familiarity.

## Decision Table

| Method | Scope | Loads when | Use for |
|---|---|---|---|
| `global.css` (imported in `root.tsx`) | Global | First paint | Resets, html/body, fonts only |
| `*.module.css` (CSS Modules) | Per file (hashed) | Component render | Default for component styles |
| `useStyles$(import '...?inline')` | Per **component class** | Component class first render | Shared styles across all instances |
| `useStylesScoped$(...)` | Per **instance** | Each instance's first render | Slot-aware, instance-isolated styles |
| Inline `style={{...}}` | Element | Always | Dynamic values only (CSS vars, computed) |
| `styled-vanilla-extract` | Per file | Component render | Zero-runtime CSS-in-JS |
| Tailwind | Utility | Once (purged) | Utility-first projects — see [tailwind-css.md](tailwind-css.md) |

## `useStyles$` (Per Class)

```tsx
import { component$, useStyles$ } from '@builder.io/qwik';
import styles from './card.css?inline';   // ?inline is REQUIRED — imports as string

export const Card = component$(() => {
  useStyles$(styles);
  return <div class="card">...</div>;
});
```

Runs once per component **class** (not per instance). SSR inserts the styles into `<head>` once; subsequent instances reuse.

## `useStylesScoped$` (Per Instance)

```tsx
import { useStylesScoped$ } from '@builder.io/qwik';

export const Box = component$(() => {
  useStylesScoped$(`.box { background: red; }`);
  return <div class="box">...</div>;
});
```

Selectors are auto-prefixed with a unique attribute → real isolation, including across slotted children. Use `:global(...)` to reach into slotted content:

```tsx
useStylesScoped$(`.list > :global(*:nth-child(3)) { width: 100% }`);
```

## Footgun: Forgetting `?inline`

Without `?inline`, the CSS imports as a URL (the bundler returns a string path), not as the stylesheet text — `useStyles$` then breaks.

❌ INCORRECT:
```tsx
import styles from './card.css';        // imports a URL, not a string
useStyles$(styles);                      // breaks
```

✅ CORRECT:
```tsx
import styles from './card.css?inline';
useStyles$(styles);
```

## Footgun: Dynamic Interpolation in `useStyles$`

`useStyles$` content is cached after first render — interpolated values are frozen.

❌ INCORRECT:
```tsx
useStyles$(`.btn { color: ${primary}; }`);  // styles cached, won't update
```

✅ CORRECT — use a CSS variable in the `style` attribute:
```tsx
useStyles$(staticStyles);                       // .btn { color: var(--primary); }
<button class="btn" style={{ '--primary': primary }}>...</button>
```

## Footgun: Inline `<style>` in JSX

Inline `<style>` elements double-load on hydration (SSR + re-render both inline).

❌ INCORRECT:
```tsx
return (<><style>{`.x { color: red; }`}</style><div class="x" /></>);
```

✅ CORRECT — use `useStyles$` or CSS Modules.

## Footgun: Putting Per-Component Styles in `global.css`

`global.css` loads on first paint; per-component styles there defeat lazy loading. Keep `global.css` to resets only — Qwik inlines it if it's <10 KB; otherwise it becomes an extra request on every page.

❌ INCORRECT — `src/global.css`:
```css
.product-card { ... }
.product-card__title { ... }
.basket-button { ... }
```

✅ CORRECT — co-located, lazy:
```tsx
// src/components/ProductCard/ProductCard.tsx
import styles from './ProductCard.module.css';
// or: import styles from './ProductCard.css?inline'; useStyles$(styles);
```

## See Also

- [tailwind-css.md](tailwind-css.md) — Tailwind v4 with Qwik
- <https://qwik.dev/docs/core/styles/>
