# Environment Variables

Astro 5 ships two parallel systems:

1. **`astro:env`** — type-safe schema with explicit `context` × `access` (preferred for new code).
2. **`import.meta.env`** — Vite-style with the `PUBLIC_` prefix convention (still works, less safe).

Pick `astro:env` whenever the schema fits. Fall back to `import.meta.env` for ad-hoc strings or runtime/dynamic names.

## `astro:env` — Schema Declaration

The schema lives **in `astro.config.mjs`** (consumption is in components — see below).

```js
// astro.config.mjs
import { defineConfig, envField } from 'astro/config';

export default defineConfig({
  env: {
    schema: {
      API_URL:     envField.string ({ context: 'client', access: 'public', optional: true }),
      PORT:        envField.number ({ context: 'server', access: 'public', default: 4321 }),
      API_SECRET:  envField.string ({ context: 'server', access: 'secret' }),
      ENVIRONMENT: envField.enum   ({ context: 'server', access: 'public', values: ['dev', 'staging', 'prod'], default: 'dev' }),
      DEBUG_MODE:  envField.boolean({ context: 'server', access: 'public' }),
    },
    validateSecrets: true, // optional — validate at dev/build start
  },
});
```

Field types: `string`, `number`, `boolean`, `enum`. Options: `optional`, `default`, `values` (enum-only), `context`, `access`.

## Context × Access Matrix

This matrix is the load-bearing decision. Pick deliberately.

| Context | Access | Bundle | Import from | Use case |
| :--- | :--- | :--- | :--- | :--- |
| `client` | `public` | Client + server | `astro:env/client` | Public API URLs visible in client JS |
| `server` | `public` | Server only | `astro:env/server` | Non-secret server config (port, log level) |
| `server` | `secret` | Not bundled (runtime) | `astro:env/server` | API tokens, DB passwords, webhook secrets |
| `client` | `secret` | **NOT SUPPORTED** | — | Impossible — there is no safe path to ship a secret to the browser |

## Importing

```astro
---
// Astro frontmatter (server context)
import { API_URL } from 'astro:env/client';
import { API_SECRET, PORT } from 'astro:env/server';

const data = await fetch(`${API_URL}/users`, {
  headers: { Authorization: `Bearer ${API_SECRET}` },
});
---

<!-- In a client <script> block -->
<script>
  import { API_URL } from 'astro:env/client';
  fetch(`${API_URL}/ping`);
</script>
```

For dynamic / unschemed lookup:

```ts
import { getSecret } from 'astro:env/server';

const value = getSecret('FOO'); // string | undefined
```

## Legacy `import.meta.env` (Vite)

```bash
# .env
PUBLIC_POKEAPI="https://pokeapi.co/api/v2"
SECRET_PASSWORD="hidden"
```

```js
import.meta.env.PUBLIC_POKEAPI    // available client + server (build-time replaced)
import.meta.env.SECRET_PASSWORD   // server-only (no PUBLIC_ prefix)
```

Rule: **only `PUBLIC_`-prefixed vars are safe to reference in client code.** Build-time string replacement; no runtime updates.

❌ INCORRECT — referencing a server var from a client script:
```html
<script>
  console.log(import.meta.env.DB_PASSWORD); // undefined in browser bundle
</script>
```

✅ CORRECT — declare via `astro:env` with explicit context, or rename with `PUBLIC_` prefix if it's actually safe to expose.

## Default Env Vars (Always Available)

| Var | Value |
| :--- | :--- |
| `import.meta.env.MODE` | `"development"` (dev) or `"production"` (build) |
| `import.meta.env.DEV` | `true` in dev |
| `import.meta.env.PROD` | `true` in prod |
| `import.meta.env.BASE_URL` | derived from `base` config |
| `import.meta.env.SITE` | derived from `site` config |
| `import.meta.env.SSR` | runtime SSR check |

## `.env` File Conventions

| File | Loaded when |
| :--- | :--- |
| `.env` | Always |
| `.env.production` | `astro build` |
| `.env.development` | `astro dev` |
| `.env.local` | Always; gitignored |
| `.env.<mode>` | When `--mode <mode>` is passed |

CLI overrides:

```bash
astro dev --mode staging        # loads .env.staging
astro build --mode testing      # loads .env.testing
PUBLIC_POKEAPI=... npm run dev  # inline override
```

## Reading Env in `astro.config.mjs`

`.env` files are **not** auto-loaded inside the config file. Use Vite's `loadEnv` — see [config.md](config.md#reading-env-inside-the-config-file).

## TypeScript IntelliSense

For legacy `import.meta.env`:

```ts
// src/env.d.ts
interface ImportMetaEnv {
  readonly DB_PASSWORD: string;
  readonly PUBLIC_POKEAPI: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

For `astro:env`, types are auto-generated from the schema by `astro sync` — no manual `env.d.ts` work needed.

## Validation Behavior

- **Importing one symbol from `astro:env/server` triggers validation of every declared secret**, even unused ones.
- With `validateSecrets: true`, validation runs at dev/build startup instead.
- Missing required vars throw at validation time. `optional: true` or defaulted vars do not.
- During CI builds without secret access, you may need dummy values to satisfy validation, OR scope secrets to runtime (server adapter) rather than build.
- Run `astro sync` to regenerate types after schema changes without a full dev/build.

## Where to Use What

| Where | Use | Notes |
| :--- | :--- | :--- |
| Browser (client `<script>`, framework component) | `astro:env/client` (preferred) or `import.meta.env.PUBLIC_*` | Build-time replacement; secrets impossible |
| Server (Astro frontmatter, endpoint, middleware) | `astro:env/server` (preferred) or `process.env` / `import.meta.env` | Type-safe via schema |
| `astro.config.mjs` | `process.env` or `loadEnv` from `vite` | `.env` not auto-loaded; `astro:env` unavailable |
| Adapter-specific (Cloudflare, Deno) | adapter runtime API (`Deno.env.get`, Cloudflare bindings) | Edge runtimes diverge from Node `process.env` |

## Best Practices

- **Prefer `astro:env`** for new code — type-safe, schema-validated, no `PUBLIC_` prefix gymnastics.
- **Never put secrets behind `context: 'client'`** — the combination is invalid by design but worth checking in review.
- **Use `loadEnv` inside `astro.config.mjs`** — never `import.meta.env` there.
- **Keep `.env.local` gitignored**; commit `.env.example` with placeholder values.
- **Run `astro sync` after schema changes** to refresh generated types.

## Footguns

❌ Putting a secret in `client` context (invalid combination, but easy to typo):
```js
SECRET_KEY: envField.string({ context: 'client', access: 'secret' }), // invalid
```

❌ Validation failing in CI because of an unused, declared secret. Fix by scoping the secret to runtime (server adapter), or by providing a dummy value in CI.

❌ Renaming `PUBLIC_API_URL` → `API_URL` and forgetting that legacy `import.meta.env` consumers in client scripts now silently see `undefined`. Either rename consumers, or migrate the var to `astro:env` with explicit `context: 'client'`.

If you need deeper documentation, read <https://docs.astro.build/en/guides/environment-variables/>.
