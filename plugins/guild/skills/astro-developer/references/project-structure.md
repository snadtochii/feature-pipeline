# Project Structure

Astro projects follow a conventional layout, but only one directory is actually reserved: `src/pages/`. Everything else is convention — feel free to add `state/`, `hooks/`, `constants/`, `types/` as the project grows.

## Standard Layout

```
project-root/
├── src/
│   ├── pages/              # REQUIRED — file-based routing
│   ├── components/         # convention
│   ├── layouts/            # convention
│   ├── styles/             # convention
│   ├── assets/             # convention — Astro-optimized images, fonts
│   ├── content/            # content collection sources (Markdown/MDX)
│   ├── content.config.ts   # content collections schema (Astro 5+; was src/content/config.ts)
│   └── env.d.ts            # ImportMetaEnv type augmentation
├── public/                 # static, copied verbatim
├── package.json
├── astro.config.mjs        # .js / .mjs / .ts all valid
└── tsconfig.json
```

## `src/` vs `public/` — The Critical Distinction

This is the single most important distinction in an Astro project. Get it wrong and assets either fail to optimize or fail to resolve.

| Concern | `src/` | `public/` |
| :--- | :--- | :--- |
| Processed by Astro/Vite | Yes (bundled, optimized, hashed) | No (copied verbatim) |
| Use for | Components, pages, scripts, styles, optimizable images | `robots.txt`, `favicon.svg`, `manifest.webmanifest`, fonts (sometimes), files that need URL-stable paths |
| Filename hashing | Yes (cache-busting) | No (URL-stable) |
| Import from JS / `.astro` | `import logo from '../assets/logo.svg'` | Reference by URL: `<img src="/favicon.svg" />` |

❌ INCORRECT — putting un-hashed JS/CSS in `public/` and expecting Astro to optimize it:
```
public/
└── styles.css   # served as-is, never bundled, never optimized
```

✅ CORRECT — write source code under `src/`; put only verbatim assets in `public/`.

❌ INCORRECT — importing from `public/` via JS module syntax:
```ts
import favicon from '/public/favicon.svg'; // does not resolve
```

✅ CORRECT — reference public files by URL string:
```astro
<link rel="icon" href="/favicon.svg" />
```

## Special Files

| File | Purpose |
| :--- | :--- |
| `astro.config.mjs` | Main config. `.js`, `.mjs`, `.ts` all work. Read [config.md](config.md). |
| `tsconfig.json` | TS compiler config. Starters extend `astro/tsconfigs/strict`. |
| `package.json` | Deps + scripts (`dev`, `build`, `preview`). |
| `src/content.config.ts` | Content collections schema (Astro 5). Was `src/content/config.ts` in Astro 4 — **the file moved to the top of `src/`**. Read [content-collections.md](content-collections.md). |
| `src/env.d.ts` | TypeScript ambient types for `import.meta.env`. Augment when adding env vars. Read [env.md](env.md). |
| `src/live.config.ts` | Live (request-time) collections schema (Astro 5). Separate file; legacy + content-layer collections live in `content.config.ts`. |

## Conventions Beyond the Reserved Dirs

The following are conventions, not requirements. Real projects extend them freely:

```
src/
├── components/         # often feature-grouped (basket/, checkout/, header/)
├── hooks/              # framework-specific (Qwik, React, …)
├── state/              # cross-island stores (nano-stores, custom)
├── utils/              # framework-agnostic helpers
├── types/              # one .interface.ts per type
├── constants/          # *.constants.ts
├── enums/
└── emails/             # Resend / email templates
```

Astro does not "fix" these — only `src/pages/` is structural. The agent should never reorganize a project's auxiliary folders without a request.

## Multi-Config Setups

Some projects ship two configs (e.g. `astro.config.vercel.ts` + `astro.config.node.ts`) and select via `--config`:

```json
{
  "scripts": {
    "build": "astro build --config astro.config.vercel.ts",
    "build:node": "astro build --config astro.config.node.ts"
  }
}
```

Both configs must stay in sync when changing integrations, output mode, or adapter options.

## Best Practices

- **Treat `src/pages/` as load-bearing**: renaming it breaks routing entirely.
- **Put authored code under `src/`**: never `public/`. Public is for verbatim, URL-stable files.
- **One source of truth per concern**: state in `state/`, types in `types/`, constants in `constants/`. Mixing them across `components/` is a smell.
- **Co-locate by feature, not by file type**, once the app grows past a handful of components — feature folders (`basket/`, `checkout/`) scale better than a single flat `components/` directory.
- **Update `src/env.d.ts` whenever a new env var is referenced via `import.meta.env`** so TypeScript stays accurate. Prefer the `astro:env` schema for new code (auto-typed).

If you need deeper structural reference, see <https://docs.astro.build/en/basics/project-structure/>.
