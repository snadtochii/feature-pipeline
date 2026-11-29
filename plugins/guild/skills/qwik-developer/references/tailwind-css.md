# Tailwind CSS with Qwik

Use **Tailwind v4** (Vite plugin + CSS-first config). The integration auto-wires the Vite plugin and a single global stylesheet that all Qwik components share — utility classes are global by design, not scoped per component.

**CRITICAL AGENT GUIDANCE: ALWAYS focus on Tailwind v4 practices. DO NOT generate `tailwind.config.js` with `@tailwind base/components/utilities` directives — that is v3 and will break the build.**

## Automated Setup (Recommended)

```bash
npm run qwik add tailwind
```

This produces:

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss() /* + qwik plugins */],
});
```

```css
/* src/global.css */
@import "tailwindcss";
```

`global.css` must be imported once at the app root (the Qwik starter does this in `src/root.tsx`). In an **Astro+Qwik project**, import it from your top-level Astro layout instead — see [astro-integration.md](astro-integration.md).

## Manual Setup (Tailwind v4)

```bash
npm install tailwindcss @tailwindcss/vite
```

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ plugins: [tailwindcss(), /* ... */] });
```

```css
/* src/global.css */
@import "tailwindcss";
```

Configuration in v4 is done **in CSS** via `@theme { ... }` and `@source "..."` — there is no JS config file.

## Usage in a Qwik Component

```tsx
import { component$ } from '@builder.io/qwik';

export const Card = component$(() => (
  <div class="rounded-lg p-4 shadow-md">Hello</div>
));
```

Note `class`, not `className` — Qwik uses HTML attribute names. Enforced by ESLint `no-react-props`. See [eslint.md](eslint.md).

`class` accepts arrays and objects natively (no need for `clsx` / `classnames`):
```tsx
<div class={['rounded-lg p-4', { 'shadow-md': elevated.value }, props.extra]} />
```

## Footgun: v3 Syntax

❌ INCORRECT — v3 entry CSS:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

✅ CORRECT — v4 single import:
```css
@import "tailwindcss";
```

## Footgun: Creating `tailwind.config.js`

❌ INCORRECT — generating a `tailwind.config.js` to set theme tokens.

✅ CORRECT — configure via CSS in `global.css`:
```css
@import "tailwindcss";

@theme {
  --color-brand: #16a34a;
  --font-display: "Inter Variable", sans-serif;
}

@source "./components/**/*.tsx";   /* if Tailwind doesn't auto-detect */
```

## Footgun: `className` in `.tsx`

❌ INCORRECT — React aliases:
```tsx
<div className="rounded-lg p-4">
```

✅ CORRECT — HTML attribute names:
```tsx
<div class="rounded-lg p-4">
```

## Legacy Escape Hatch

If you inherit a Qwik project on Tailwind v3, **leave it on v3** (don't half-migrate). The v3 `tailwind.config.js` + `postcss.config.cjs` + `@tailwind base/components/utilities` directives must all stay together. Migration is a separate task; piecemeal changes break the build.

## Summary Checklist

- ✅ `@import "tailwindcss";` in `global.css`
- ✅ `@tailwindcss/vite` plugin in `vite.config.ts`
- ✅ `class` not `className` in `.tsx`
- ❌ No `tailwind.config.js`
- ❌ No `@tailwind base/components/utilities` directives

> See also: <https://qwik.dev/docs/integrations/tailwind/>
