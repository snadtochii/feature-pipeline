# TypeScript in Astro

Astro ships full TypeScript support out of the box: typed `.astro` components, Zod-validated content collections, generated env-var types, and a `astro check` command for ahead-of-build verification. Use the strict preset by default.

## TSConfig Presets

Astro ships three presets — extend whichever fits the project's strictness goal:

| Preset | When to use |
| :--- | :--- |
| `astro/tsconfigs/base` | Foundation; modern JS features. Use as a base for custom strictness. |
| `astro/tsconfigs/strict` | **Recommended default** for TypeScript projects. |
| `astro/tsconfigs/strictest` | Maximum type safety; most restrictive. Use for libraries or stricter codebases. |

Canonical `tsconfig.json`:

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

The `.astro/types.d.ts` include is **required** for content collections, env-var types, and other auto-generated types to be picked up.

## Setup

### Reference Astro types in `src/env.d.ts`

```ts
/// <reference path="../.astro/types.d.ts" />
```

If `tsconfig.json` already includes `.astro/types.d.ts` (as above), the triple-slash reference is redundant — but it's harmless and standard in Astro starters.

### Run `astro sync` after schema or env changes

`.astro/types.d.ts` is generated from your `env.schema`, content collection schemas, and session shape. Regenerate after edits:

```bash
astro sync
```

Skipping this leaves stale generated types, which surface as misleading TypeScript errors (or worse, silent type holes).

## Component Props

Always type `.astro` props with an `interface Props`:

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

### No props

```ts
type Props = Record<string, never>;
```

### With children

```ts
type Props = { children: any };
```

### Extending HTML element attributes

Use `HTMLAttributes` from `astro/types` to inherit native attributes:

```astro
---
import type { HTMLAttributes } from 'astro/types';

interface Props extends HTMLAttributes<'a'> {
  myProp?: boolean;
}
const { href, myProp, ...rest } = Astro.props;
---
<a href={href} {...rest}>...</a>
```

### Reusing another component's props (`ComponentProps`, Astro 4.3+)

```ts
import type { ComponentProps } from 'astro/types';
import Button from './Button.astro';

type ButtonProps = ComponentProps<typeof Button>;
```

Useful for wrapper components that pass through to a base.

### Polymorphic components (`Polymorphic`, Astro 2.5+)

For components that render as different HTML elements based on an `as` prop:

```astro
---
import type { HTMLTag, Polymorphic } from 'astro/types';

type Props<Tag extends HTMLTag> = Polymorphic<{ as: Tag }>;

const { as: Tag, ...props } = Astro.props;
---
<Tag {...props}><slot /></Tag>
```

## Inferring `getStaticPaths()` Types (Astro 2.1+)

```ts
import type {
  GetStaticPaths,
  InferGetStaticParamsType,
  InferGetStaticPropsType,
} from 'astro';

export const getStaticPaths = (async () => {
  const posts = await getCollection('blog');
  return posts.map((post) => ({
    params: { id: post.id },
    props: { draft: post.data.draft, title: post.data.title },
  }));
}) satisfies GetStaticPaths;

type Params = InferGetStaticParamsType<typeof getStaticPaths>;
type Props  = InferGetStaticPropsType<typeof getStaticPaths>;

const { id }    = Astro.params as Params;
const { title } = Astro.props;
```

The `satisfies GetStaticPaths` annotation preserves narrow inference without widening the return type.

## Extending Global Types

Augment the `App` namespace in `src/env.d.ts` to type middleware locals and sessions.

### `App.Locals` — middleware → page

```ts
// src/env.d.ts
type User = { id: string; name: string };

declare namespace App {
  interface Locals {
    user: User;
    sessionId: string;
    welcomeTitle: () => string;
  }
}
```

Now `Astro.locals.user` and `context.locals.user` are typed everywhere — middleware, pages, endpoints. Read [middleware.md](middleware.md).

### `App.SessionData` — typed session storage

```ts
// src/env.d.ts
declare namespace App {
  interface SessionData {
    user: { id: string; name: string };
    cart: string[];
  }
}
```

Now session reads/writes are typed — `Astro.session?.set('cart', ['x'])` checks against the schema. Read [sessions.md](sessions.md).

❌ **`App.SessionData` does not affect runtime serialization.** Type changes after deployment can crash live users whose sessions still hold the old shape. Always handle missing/legacy keys defensively.

## Custom HTML Attributes & CSS Properties

```ts
// src/env.d.ts
declare namespace astroHTML.JSX {
  interface HTMLAttributes {
    'data-count'?: number;
  }
  interface CSSProperties {
    '--theme-color'?: 'black' | 'white';
  }
}
```

After this, JSX expressions like `<div data-count={5} style={{ '--theme-color': 'black' }}>` type-check.

## Path Aliases

Set in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "@components/*": ["./src/components/*"],
      "@layouts/*":    ["./src/layouts/*"],
      "@state/*":      ["./src/state/*"]
    }
  }
}
```

Then:

```ts
import Header from '@components/Header.astro';
```

Vite picks these up automatically — no separate Vite config needed.

## Type Imports

Enable explicit type-import enforcement in `tsconfig.json`:

```json
{ "compilerOptions": { "verbatimModuleSyntax": true } }
```

Then always use `import type` for types:

```ts
import type { APIRoute } from 'astro';
import type { HTMLAttributes } from 'astro/types';
```

This prevents type-only imports from being emitted into runtime bundles.

## Type Checking Commands

| Command | Purpose |
| :--- | :--- |
| `astro check` | One-off type check (TypeScript + `.astro` template type-check). |
| `astro check --watch` | Re-check on file changes. |
| `astro sync` | Regenerate `.astro/types.d.ts` after env / schema / sessions changes. |
| Astro VS Code extension | Editor language server (auto-includes the TypeScript plugin). |

Wire `astro check` into the build in `package.json`:

```json
{
  "scripts": {
    "build": "astro check && astro build"
  }
}
```

❌ Skipping `astro check` lets dev-only type errors slip into production builds. The Astro language server in your editor catches *most* but not all — `astro check` is the canonical CI gate.

## Multiple JSX Frameworks

If a project mixes renderers (e.g. React for some islands, Solid for others), set the primary framework's JSX import source in `tsconfig.json`:

```json
{ "compilerOptions": { "jsxImportSource": "react" } }
```

Then override per-file with a pragma:

```tsx
/** @jsxImportSource preact */
```

```tsx
/** @jsxImportSource solid-js */
```

For **Qwik islands** (`@qwikdev/astro`), `jsxImportSource` must be `@builder.io/qwik` — Qwik does not coexist easily with another JSX renderer in the same `tsconfig.json`. Read [qwik-islands.md](qwik-islands.md).

## Footguns

❌ **Missing `.astro/types.d.ts` from `include`** — content-collection types, env types, and session types all silently disappear. Symptoms: `getCollection('blog')` returns `any`, `import.meta.env.X` untyped.

❌ **Forgetting `astro sync` after schema or env changes** — TypeScript reports stale errors (or fails to report new ones). Fix: `astro sync`, restart the language server.

❌ **Mixing `jsxImportSource` settings across renderers** without per-file pragmas — Qwik + React in the same project is fragile. Pick one renderer per project where possible.

❌ **`App.SessionData` shape changes** crash live users whose sessions still hold the old shape. Either version the key or migrate defensively in middleware.

❌ **Using `interface Props` in a framework component file** (`.tsx`/`.svelte`/`.vue`) — `Astro.props` is Astro-only. Framework components type props via the framework's own conventions.

## Best Practices

- **Default to `astro/tsconfigs/strict`** — opt up to `strictest` only if the project earns it.
- **Always include `.astro/types.d.ts`** in `tsconfig.json` — generated types live there.
- **Run `astro sync`** after editing `src/content.config.ts`, env schema, or `App.Locals`/`App.SessionData`.
- **Type props with `interface Props`** in `.astro`; use `HTMLAttributes<'tag'>` to inherit native attributes.
- **Use `satisfies GetStaticPaths`** + `Infer*Type` helpers for typed dynamic routes.
- **Augment `App.Locals` / `App.SessionData`** in `src/env.d.ts` before relying on locals/session keys.
- **Wire `astro check && astro build` into CI** — language-server hints in editors aren't enough.
- **Use `import type`** for type-only imports (set `verbatimModuleSyntax: true`).

If you need deeper documentation, read <https://docs.astro.build/en/guides/typescript/>.
