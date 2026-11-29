---
name: astro-developer
description: Use for ANY work in an Astro project — including modifications to existing files, not just new code. TRIGGER when editing `.astro` files; adding, modifying, or refactoring pages, layouts, routes, redirects, API endpoints (`src/pages/api/*.ts`), middleware (`src/middleware.ts`), `astro.config.*`, content collections, integrations, `client:*` directives, server islands (`server:defer`), actions, view transitions (`<ClientRouter />`), `astro:assets`, `astro:env`, or Tailwind v4 setup; cross-cutting changes that span `.astro` pages and their framework islands (Qwik/React/Vue/Svelte) where the island wiring matters. For Qwik island internals (`.tsx` reactive state, `$()` boundaries) defer to `guild:qwik-developer` — but still invoke this skill for the parent `.astro` page or the integration seam. SKIP for pure utilities unrelated to the Astro runtime. Invoke even when a plan already cites Astro conventions — the skill is the live source of truth.
license: MIT
metadata:
  version: '1.0'
---

# Astro Developer Guidelines

1. **Detect the project shape before giving guidance.** Astro 5 has many configurations and they each constrain what's available:
   - `output: 'static' | 'server'` (Astro 5 removed `'hybrid'`).
   - Adapter (`@astrojs/vercel`, `@astrojs/node`, `@astrojs/cloudflare`, `@astrojs/netlify`, or none).
   - Per-route `export const prerender = true | false` overrides.
   - Renderer integrations (`@astrojs/react`, `@qwikdev/astro`, etc.) — Qwik does **not** use `client:*`.
   - Tailwind: v4 via `@tailwindcss/vite` (Vite plugin) **or** legacy v3 via `@astrojs/tailwind` (integration). Never both.
   - Content collections: Astro 5 Content Layer (`src/content.config.ts` with `loader: glob(...)`) **or** legacy (`src/content/config.ts` with `type: 'content'`).

   Read [project-structure.md](references/project-structure.md), [config.md](references/config.md), and [rendering-strategies.md](references/rendering-strategies.md) before generating code that touches these surfaces.

2. **Run a build (`astro build`) after generating code** to ensure no errors. Many Astro mistakes (content collection schema mismatches, dynamic image imports, `prerender = false` without an adapter, env-var typing) only surface at build time, not in dev. Don't claim a feature is complete until `astro check && astro build` succeeds.

3. **Use `astro add` for integrations** rather than hand-editing `astro.config.mjs`. It handles peer deps, config injection, and `tsconfig.json` updates. Read [integrations.md](references/integrations.md).

4. **Reach for the Astro Docs MCP server** (`https://mcp.docs.astro.build/mcp`) whenever uncertain about an Astro 5 API surface. Training data lags Astro releases by months; the MCP server is the live docs index. Read [mcp.md](references/mcp.md).

## Creating New Projects

If no guidelines are provided, default to:

1. The latest stable Astro version.
2. Tailwind v4 via `@tailwindcss/vite` (not the legacy `@astrojs/tailwind` integration).
3. `output: 'static'` unless the project genuinely needs SSR by default.

**Decision tree for `npm create astro@latest`:**

- **IF** the user wants a content site (blog, marketing, docs, storefront):
  - **Command**: `npm create astro@latest`
  - Default to `output: 'static'`. Add an adapter only when API routes / on-demand pages appear.

- **IF** the user wants Qwik islands:
  - From a fresh project: `npx astro add @qwikdev/astro`
  - Verify `tsconfig.json` has `"jsxImportSource": "@builder.io/qwik"`. Read [qwik-islands.md](references/qwik-islands.md).

- **IF** the user wants Tailwind:
  - Astro 5.2+: `npx astro add tailwind` (installs Tailwind v4 + `@tailwindcss/vite`).
  - Manual: install `tailwindcss` + `@tailwindcss/vite`; add `tailwindcss()` to `vite.plugins`; `@import "tailwindcss"` in CSS. Read [tailwind-css.md](references/tailwind-css.md).

- **IF** the user wants per-page SSR with mostly-static defaults:
  - Keep `output: 'static'`, add an adapter (`npx astro add vercel`), and mark only the dynamic routes with `export const prerender = false;`. Read [rendering-strategies.md](references/rendering-strategies.md).

## Project Foundations

When working on Astro project structure or configuration, consult the following references:

- **Project structure**: `src/pages/` is the only reserved directory; everything else is convention. Read [project-structure.md](references/project-structure.md).
- **Configuration**: `astro.config.mjs` top-level fields, output modes, integrations vs Vite plugins, redirects. Read [config.md](references/config.md).
- **Environment variables**: `astro:env` schema (Astro 5) with `context × access`, plus legacy `import.meta.env`. Read [env.md](references/env.md).
- **CLI commands**: `astro dev / build / preview / check / sync / add / telemetry`, multi-config setups. Read [cli.md](references/cli.md).
- **Astro Docs MCP server**: live-docs MCP for Astro 5 API verification. Read [mcp.md](references/mcp.md).

## Pages and Routing

When implementing routing or pages, consult the following references:

- **Pages**: `src/pages/*.astro|md|mdx|ts`, layouts, partials, error pages. Read [pages.md](references/pages.md).
- **Routing**: file-based routes, dynamic params (`[slug]`, `[...slug]`), `getStaticPaths()`, redirects, rewrites, priority order. Read [routing.md](references/routing.md).
- **API routes (endpoints)**: `APIRoute` type, HTTP methods, body parsing, the `prerender = false` pattern. Read [api-routes.md](references/api-routes.md).
- **Middleware**: `defineMiddleware`, `Astro.locals`, `sequence()`, build-time vs request-time semantics. Read [middleware.md](references/middleware.md).
- **Rendering strategies**: `'static'` vs `'server'` (no `'hybrid'` in Astro 5), per-route `prerender`, adapter selection. Read [rendering-strategies.md](references/rendering-strategies.md).

## Components, Layouts, and Islands

When working with the component model or framework integration, consult the following references:

- **Astro components**: `.astro` fence, props, slots (default, named, fallback), `Astro.props/url/request/locals`. Read [astro-components.md](references/astro-components.md).
- **Layouts**: shell components, Markdown layouts (`MarkdownLayoutProps`), nested layouts, `<ClientRouter />` placement. Read [layouts.md](references/layouts.md).
- **Islands overview**: client islands (`client:*`), server islands (`server:defer`), the directive decision matrix. Read [islands-overview.md](references/islands-overview.md).
- **Framework components**: React/Vue/Svelte/Solid/Preact/Lit/Alpine integration, props serialization, named slots, mixing frameworks. Read [framework-components.md](references/framework-components.md).
- **Qwik islands** (defers to `guild:qwik-developer` for internals): mounting, `tsconfig.json`, why no `client:*`, server-data handoff. Read [qwik-islands.md](references/qwik-islands.md).
- **Server islands** (Astro 5): `server:defer`, fallback slot, encryption key, `output: 'static'` constraints. Read [server-islands.md](references/server-islands.md).
- **Sharing state across islands**: Nano Stores recipe, custom-store alternative, Qwik subscription bridge. Read [island-state.md](references/island-state.md).

## Content and Data

When working with content, schema-validated data, or data fetching, consult the following references:

- **Content collections (Content Layer API)**: `src/content.config.ts`, `glob()`/`file()` loaders, `getCollection`/`getEntry`/`render`, references, live collections, Astro 4 → 5 migration. Read [content-collections.md](references/content-collections.md).
- **Markdown**: `.md`/`.mdx` in `src/pages/`, `layout:` frontmatter, `import.meta.glob`, remark/rehype plugins. Read [markdown.md](references/markdown.md).
- **Data fetching**: `fetch()` in `.astro` frontmatter, build-time vs request-time, Supabase/SSR patterns, when to move to API routes vs server islands. Read [data-fetching.md](references/data-fetching.md).
- **Images**: `astro:assets`, `<Image>`, `<Picture>`, `getImage`, content-collection `image()` helper, dynamic-import footgun, framework-island `<img>` fallback. Read [images.md](references/images.md).
- **Astro DB** (only if installed; defers to existing data layers like Supabase otherwise): schema-as-code, Drizzle queries, on-demand-rendering requirement for writes. Read [astro-db.md](references/astro-db.md).

## Server Features and Navigation

When working with on-demand features or client-side navigation, consult the following references:

- **Actions** (Astro 4.15+): `defineAction`, Zod schema, `<form action={actions.x}>` vs JS RPC, error handling, on-demand-rendering requirement. Read [actions.md](references/actions.md).
- **Sessions** (Astro 5.7+): `Astro.session`, drivers, `App.SessionData` typing, on-demand-rendering requirement. Read [sessions.md](references/sessions.md).
- **Prefetch**: built-in client-side prefetching, strategies (`hover`/`tap`/`viewport`/`load`), `data-astro-prefetch`. Read [prefetch.md](references/prefetch.md).
- **View transitions**: `<ClientRouter />` (renamed from `<ViewTransitions />`), lifecycle events, `transition:persist`, script-rerun gotcha. Read [view-transitions.md](references/view-transitions.md).

## Styling and Scripts

When implementing styles or vanilla JS interactivity, consult the following references:

- **Styling**: scoped `<style>`, `is:global`, `is:inline`, `define:vars`, `class:list`, cascade order, leak-through-children gotcha. Read [styling.md](references/styling.md).
- **Tailwind CSS v4**: `@tailwindcss/vite` (Vite plugin), `@theme {}` in CSS, no `@apply`, v4 utility renames, v3 → v4 migration. Read [tailwind-css.md](references/tailwind-css.md).
- **Client-side scripts**: `<script>` defaults, custom elements, `is:inline`, dedup gotcha, `data-*` for server data. Read [client-scripts.md](references/client-scripts.md).

## Tooling and Testing

When working with project tooling or tests, consult the following references:

- **Integrations**: `astro add`, official integrations table, `vite.plugins` vs `integrations`, custom integration hooks. Read [integrations.md](references/integrations.md).
- **Astro CLI**: dev / build / preview / check / sync / add / telemetry, `--mode` and `--config`, multi-config setups. Read [cli.md](references/cli.md).
- **TypeScript**: tsconfig presets, `Props` typing, `HTMLAttributes` / `Polymorphic` / `ComponentProps`, `Infer*Type` for `getStaticPaths`, `App.Locals` / `App.SessionData` augmentation. Read [typescript.md](references/typescript.md).
- **End-to-end testing**: Playwright + `webServer: 'npm run preview'`, `data-testid` selectors, hydration-aware waits for lazy-loaded islands, request mocking. Read [e2e-testing.md](references/e2e-testing.md).

## Boundary with Other Skills

- **Qwik internals** — `component$`, `useSignal`, `useStore`, `useTask$`, `useResource$`, `$()` boundaries, QRLs, events like `onClick$`, slots in Qwik components, Qwik styling — live in the **`guild:qwik-developer`** skill. The Astro skill stops at the mount point: how `.astro` imports a Qwik component, passes props, and where the integration lives in `tsconfig.json`/`astro.config.mjs`.
- **Other framework internals** (React hooks, Vue composition API, Svelte runes, Solid signals) — defer to the relevant framework's skill or upstream docs.
- **Tailwind v4 deep customization** beyond Astro wiring — see Tailwind's own docs.

## Coverage Notes

This skill covers the canonical surface for Astro 5+ projects with optional Qwik/Tailwind v4 wiring. It does not yet include dedicated references for:

- **Astro Fonts API** (Astro 5 — `<Font>` component, providers).
- **Astro Actions middleware composition** beyond the basic gating example.
- **Adapter-specific deployment guides** (Cloudflare bindings, Netlify edge, Vercel ISR).
- **Internationalization** (`i18n` config).
- **RSS / sitemap recipes**.

For these, query the **Astro Docs MCP server** (read [mcp.md](references/mcp.md)) or the upstream docs at <https://docs.astro.build/>.
