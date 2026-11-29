# Project Structure (Qwik City)

A fresh Qwik (Qwik City) app has a fixed top-level shape. Routes live in `src/routes/`, reusable components in `src/components/`, static assets in `public/`. **For Qwik-in-Astro projects, this layout does not apply** — see [astro-integration.md](astro-integration.md).

```
qwik-app/
├── public/                    # static assets → copied to dist/, served from /
│   └── favicon.svg
├── src/
│   ├── components/            # reusable, non-routable components
│   │   └── router-head/router-head.tsx
│   ├── routes/                # file-based routing (Qwik City)
│   │   ├── index.tsx          # → /
│   │   ├── layout.tsx         # wraps all routes
│   │   └── product/
│   │       ├── index.tsx      # → /product
│   │       └── product.css
│   ├── entry.ssr.tsx          # SSR/SSG/preview entry point
│   ├── root.tsx               # root component (imports global.css)
│   └── global.css             # site-wide styles (resets only)
├── tsconfig.json
├── vite.config.ts
└── package.json
```

## What Goes Where

| Location | Contains | Don't put here |
|---|---|---|
| `src/routes/` | `index.tsx` (page), `layout.tsx` (wrapper), route-scoped CSS | Reusable UI — that goes in `src/components/` |
| `src/components/<name>/<name>.tsx` | Reusable components, one per folder | Pages — those need `routes/<path>/index.tsx` |
| `public/` | Images, fonts, favicons, robots.txt | Anything imported by JS (use `src/` so Vite hashes it) |
| `src/global.css` | CSS resets, body/html base styles only | Per-component styles (loads on first paint, defeats lazy loading) |
| `src/root.tsx` | App shell (`<html>`, `<head>`, `<body>`, `<RouterHead />`) | Business logic, route content |
| `src/entry.ssr.tsx` | SSR render function | Don't edit unless customizing rendering |

## CLI Scaffolding

```bash
npm run qwik new Button             # → src/components/Button/Button.tsx
npm run qwik new --barrel Card      # → src/components/Card/index.tsx
npm run qwik new /contact           # → src/routes/contact/index.tsx (route)
```

## Footgun: Reusable Component Under `routes/`

❌ INCORRECT — places `/button` in the URL space:
```
src/routes/button/index.tsx
```

✅ CORRECT:
```
src/components/button/button.tsx
```

## Footgun: Public-Folder Images Imported in JS

`public/` files are served as-is — Vite does not hash, optimize, or bundle them. If you `import` an image from JS/TSX, put it in `src/` so the bundler can fingerprint it:

❌ INCORRECT:
```tsx
import logo from '/public/logo.png';      // not bundled
```

✅ CORRECT:
```tsx
import logo from '~/assets/logo.png';     // hashed, optimized, fingerprinted
```

(Direct `<img src="/logo.png">` references to public files are fine — they're meant for cases where you don't need bundling.)

## Astro+Qwik Layout (Different)

In an Astro project that uses Qwik islands:

- Routing lives in `src/pages/*.astro` (Astro), not `src/routes/`.
- Layouts live in `src/layouts/*.astro` or as Astro pages with `<slot />`.
- Qwik components live anywhere convenient — typically `src/components/<feature>/<name>.tsx`.
- Data fetching happens in Astro frontmatter (the code between `---` fences in `.astro` files), and the result is passed into Qwik islands as props.
- There is no `src/routes/` for Qwik. Qwik City APIs (`routeLoader$`, etc.) do not work.

> See also: <https://qwik.dev/docs/project-structure/>
