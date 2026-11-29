# Astro CLI

The Astro CLI (`astro`) is the primary tool for managing an Astro workspace. Always prefer CLI commands over manual file creation or generic `npm` commands when adding integrations or types.

## Project Bootstrap

```bash
npm create astro@latest                       # interactive scaffold
npm create astro@latest -- --template blog    # specific template
```

Templates worth knowing: `blog`, `minimal`, `starlight`, `basics`. The official template gallery is at <https://astro.build/themes/>.

## Development

```bash
astro dev               # start dev server, default http://localhost:4321
astro dev --host        # expose on LAN
astro dev --port 3000   # custom port
astro dev --mode staging   # load .env.staging
astro dev --config astro.config.vercel.ts  # specific config file
```

## Build & Preview

```bash
astro build             # production build → dist/
astro preview           # serve the built dist/ locally (uses adapter when applicable)
```

`astro preview` requires a built `dist/`. For Node-adapter projects, it spins up the adapter's preview server.

## Type-Check & Sync

```bash
astro check             # TypeScript + Astro template type-check (no emit)
astro sync              # regenerate .astro/types.d.ts (env, content collections, sessions)
```

Run `astro sync` after:
- Adding/changing env vars in `env.schema`.
- Editing `src/content.config.ts` (collections schema or loaders).
- Updating `App.Locals` / `App.SessionData`.

## Adding Integrations

```bash
astro add <name>                       # interactive wizard
astro add react sitemap mdx            # multiple at once
```

`astro add` installs the package, imports it in `astro.config.mjs`, and pushes it onto the `integrations` array. Read [integrations.md](integrations.md).

## Telemetry

```bash
astro telemetry status      # show current state
astro telemetry disable     # opt out
astro telemetry enable      # opt in
```

## Astro DB Commands

(Only if `@astrojs/db` is installed — read [astro-db.md](astro-db.md))

```bash
astro db push --remote                 # apply schema migrations
astro db push --remote --force-reset   # DESTRUCTIVE — wipes data
astro db execute db/seed.ts --remote
```

## Multi-Config Projects

Some projects ship two configs (e.g. `astro.config.vercel.ts` + `astro.config.node.ts`) and select via `--config`:

```json
{
  "scripts": {
    "build": "astro build --config astro.config.vercel.ts",
    "build:node": "astro build --config astro.config.node.ts",
    "preview": "npm run build:node && astro preview --config astro.config.node.ts"
  }
}
```

The Vercel adapter typically targets the production deploy; the Node adapter is useful for `astro preview` (which Playwright's `webServer` runs).

## Environment Mode

`--mode <name>` selects which `.env.<name>` file is loaded. Combine with `NODE_ENV` for fine-grained control:

```bash
NODE_ENV=testing astro dev          # NODE_ENV propagates to plugins
astro build --mode staging          # loads .env.staging
```

Read [env.md](env.md) for full env semantics.

## After Generating Code

Always verify the build succeeds. Type errors and content-collection schema mismatches surface only at build time:

```bash
astro check && astro build
```

Don't skip — agent-generated code that compiles in dev can still fail to build.

## Best Practices

- **Use `astro add` over manual config edits** — it handles peer deps and config injection.
- **Run `astro sync` after schema or env changes** — it regenerates `.astro/types.d.ts` so TypeScript stays accurate.
- **Run `astro check && astro build` after generating code** — neither alone is sufficient.
- **Pin the Astro version** in `package.json`; integration versions follow.
- **For multi-config projects, keep both configs in sync** when changing integrations or output mode.

If you need deeper documentation, read <https://docs.astro.build/en/reference/cli-reference/>.
