---
name: qwik-developer
description: Use for ANY work touching Qwik — including modifications to existing files, not just new code. TRIGGER when editing `.tsx` files in a Qwik or Qwik-in-Astro project; adding, modifying, or refactoring `useSignal`/`useStore`/`useComputed$`/`useTask$`/`useVisibleTask$`/`useResource$`/`useContext$`/slots; touching `$()`-wrapped functions, QRL props (`QRL<>`, `PropFunction<>`), or event handlers (`onClick$`, `onChange$`, etc.); changing values that cross a `$` boundary (serialization, resumability, no-serialize types like `Map`/`Set`/class instances); integrating Qwik islands inside Astro. SKIP for pure utility files with no Qwik primitives, plain TS/JS, or `.astro` files (use guild:astro-developer). Invoke even when a plan or design doc already cites Qwik conventions — the skill is the live source of truth; plans are snapshots.
license: MIT
metadata:
  version: '1.0'
---

# Qwik Developer Guidelines

1. **Read concepts first.** Every other reference assumes you understand resumability, the `$` lazy boundary, and Qwik's fine-grained reactivity. If you skip these, you will write React-shaped code that breaks Qwik's optimizer. Read [resumability.md](references/resumability.md), [lazy-boundaries.md](references/lazy-boundaries.md), [reactivity.md](references/reactivity.md), and [mental-model.md](references/mental-model.md) before any task.

2. **Detect the project shape before giving guidance.** Two distinct setups exist:
   - **Pure Qwik (Qwik City)** — `vite.config.ts` imports from `@builder.io/qwik-city`, `src/routes/` contains `index.tsx` / `layout.tsx`, the app is a Qwik-only SPA/SSR site.
   - **Qwik-in-Astro** — `astro.config.mjs` includes `@qwikdev/astro`, routing/layouts live in `.astro` files, Qwik components are interactive islands only. **Qwik City APIs (`routeLoader$`, `routeAction$`, `server$`, file-system routing) do not work in this mode.** See [astro-integration.md](references/astro-integration.md).

   Confirm which mode applies before reaching for routing/loader patterns.

3. **Use the Qwik CLI for scaffolding** — never hand-create boilerplate.
   - New component: `npm run qwik new <Name>` (or `pnpm run qwik new <Name>`)
   - With barrel: `npm run qwik new --barrel <Name>`
   - New route (Qwik City only): `npm run qwik new /<path>`

4. **Run a build after generating code** to ensure no resumability/serialization errors. The optimizer reports capture-of-non-serializable-vars, missing `$` boundaries, and route-loader misplacement at build time, not at runtime.
   - Pure Qwik: `npm run build`
   - Astro+Qwik: `npm run build` (the Astro build will run the Qwik optimizer in turn)

   If the build fails, read the error carefully — Qwik errors usually point at a specific `$` boundary and a specific captured identifier. Fix the boundary, do not silence the rule.

## Creating New Projects

If no guidelines are provided, default to:

1. The latest stable Qwik version.
2. Tailwind v4 for styling unless otherwise specified.
3. ESLint with `plugin:qwik/recommended` enabled.

**Decision tree for `create qwik`:**

- **IF** the user wants a standalone Qwik app:
  - **Command**: `npm create qwik@latest` (or `pnpm create qwik@latest`)

- **IF** the user wants to add Qwik islands to an existing Astro project:
  - **Command**: `npx astro add @qwikdev/astro`
  - Then verify `tsconfig.json` has `"jsxImportSource": "@builder.io/qwik"`. See [astro-integration.md](references/astro-integration.md).

- **IF** the user wants Tailwind:
  - From a fresh Qwik project: `npm run qwik add tailwind`
  - From Astro+Qwik: install `@tailwindcss/vite` and use `@import "tailwindcss"` in `global.css` — see [tailwind-css.md](references/tailwind-css.md).

## Concepts (Read First)

- **Resumability**: How Qwik avoids hydration. Server serializes state and event-handler references into HTML; the browser resumes without re-running components. Read [resumability.md](references/resumability.md).
- **Lazy boundaries (`$`)**: Every `$`-suffixed identifier is a chunk boundary. The Optimizer extracts the function and rewrites the call site as a QRL. Read [lazy-boundaries.md](references/lazy-boundaries.md).
- **Reactivity**: Fine-grained, proxy-based. Reads subscribe; writes notify only those subscribers. Renders happen out of order. Read [reactivity.md](references/reactivity.md).
- **Mental model**: Habits from React/Angular/Vue that break Qwik. Read [mental-model.md](references/mental-model.md).

## Components, Rendering, and Events

- **Components**: `component$()`, props typing, file conventions. Read [components.md](references/components.md).
- **Rendering (JSX)**: JSX rules in Qwik (no template directives, `class` not `className`, conditional/list patterns, `bind:value`). Read [rendering.md](references/rendering.md).
- **Events**: `onClick$`, `QRL`, `PropFunction`, declarative event modifiers (`preventdefault:click`), `useOn*` hooks. Read [events.md](references/events.md).
- **Slots**: `<Slot />`, named slots, `q:slot`, projection rules. Read [slots.md](references/slots.md).

## State and Data

- **State**: `useSignal`, `useStore`, `useComputed$`, `noSerialize`. Read [state.md](references/state.md).
- **Context**: `createContextId`, `useContextProvider`, `useContext` for subtree state. Read [context.md](references/context.md).

## Tasks and Side Effects

- **Tasks**: `useTask$` (server-safe, dependency-tracked) vs `useVisibleTask$` (eager, last-resort). Read [tasks.md](references/tasks.md).
- **Async resources**: `useResource$` + `<Resource>` for streaming async data. Read [resource.md](references/resource.md).

## Styling

- **Styling**: `useStyles$`, `useStylesScoped$`, `global.css`, CSS Modules — when to use which. Read [styling.md](references/styling.md).
- **Tailwind CSS**: Tailwind v4 with the Vite plugin. **Never generate `tailwind.config.js` or `@tailwind base/components/utilities`** — that is v3 syntax. Read [tailwind-css.md](references/tailwind-css.md).

## Project Structure and Tooling

- **Project structure**: Where pages, components, and assets live. Read [project-structure.md](references/project-structure.md).
- **Best practices**: The canonical Qwik best-practices guide condensed into actionable rules with ❌/✅ pairs. Read [best-practices.md](references/best-practices.md).
- **ESLint rules**: Each Qwik-specific lint rule maps to a serialization-model footgun. Read [eslint.md](references/eslint.md).

## Integrations

- **Qwik in Astro**: How Qwik islands work inside Astro, why `client:*` directives are not used, what Qwik City APIs are unavailable, and how to fetch data. Read [astro-integration.md](references/astro-integration.md).

## Coverage Notes

This skill currently covers the **island/component-development** path. It does not yet include dedicated references for:

- Qwik City **file-system routing**, `layout.tsx`, route groups
- Server-side data: **`routeLoader$`**, **`routeAction$`**, **`server$`** RPC functions
- **Forms**: `@modular-forms/qwik`, native `bind:value` patterns
- **Testing**: Vitest unit tests, Playwright E2E with resumability-aware waits
- **Rendering adapters**: SSR/SSG/CSR adapter mechanics, prefetch strategies

For these topics, consult the upstream docs at <https://qwik.dev/docs/> and apply the foundational rules from this skill (every `$` is a chunk boundary; captures must be serializable; prefer the most resumable hook).
