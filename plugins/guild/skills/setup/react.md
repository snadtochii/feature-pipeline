# React with TypeScript

These steps are for a new app, whatever lint or format setup its scaffold brought. An app already in use follows [the last section](#an-app-already-in-use) instead.

1. **Install**, from the repository's root:

   ```sh
   pnpm add -D "github:snadtochii/guild-rules#semver:^1.0.0" eslint@^10 typescript@~6.0 prettier vitest jsdom @testing-library/dom @testing-library/jest-dom @testing-library/react @testing-library/user-event
   pnpm peers check
   ```

   TypeScript stays on 6.0 because typescript-eslint refuses 7, which a bare `typescript` installs. `eslint-plugin-jsx-a11y` is the only package the second command may list, and it works. The owner has already chosen these packages, so a project that keeps a `docs/STACK.md` gets one row there, naming them all as adopted.

2. **Copy** everything in `react/files/`, beside this file, over the project, dotfiles included. It replaces `tsconfig.json`, so carry over how the scaffold resolves imports: its `paths` into both `tsconfig.json`, where shadcn reads them, and `tsconfig.app.json`, and its `allowImportingTsExtensions` into `tsconfig.app.json`. Remove the lint and format setup the scaffold brought: its config files, packages and scripts.

3. **Set the scripts.** `build` stays what it is.

   ```sh
   pnpm pkg set 'scripts.format=prettier --write .' 'scripts.lint=eslint .' 'scripts.typecheck=tsc -b' 'scripts.test=vitest run' 'prettier=@snadtochii/guild-rules/prettier'
   ```

4. **Keep server code out of the browser**, in a TanStack Start app. Database code lives in `src/db`, and `vite.config.ts` stops the client from importing it:

   ```ts
   tanstackStart({ importProtection: { client: { files: ['**/*.server.*', '**/src/db/**'] } } });
   ```

   `*.server.*` is the default this list replaces. Types and server functions may still import from `src/db`.

5. **Put the first test**, if you have to write one, outside `src/routes`: the router takes every file there for a route.

The list is `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. In a pnpm workspace the configs sit at the root, and each root script covers every package.

The mistakes are in `react/mistakes/`. Its `build-denied` needs step 4: for an app without TanStack Start, copy the folder and put a broken import in the app's entry file in its place.

## An app already in use

Keep what is true only for this app, and drop what the package repeats.

1. **Save how it is today**, outside the repository: which of its checks pass, the browser files of its build, `pnpm exec eslint --print-config <file>` for one file under each `files:` block of its ESLint config, and `pnpm exec tsc --showConfig -p <file>` for each TypeScript project.

2. **Swap the packages.** Remove the ones the shared rules bring, naming only those the app has, before you add the new ones:

   ```sh
   pnpm remove @eslint/js typescript-eslint eslint-plugin-jsx-a11y eslint-plugin-react-hooks globals
   pnpm add -D "github:snadtochii/guild-rules#semver:^1.0.0" eslint@^10
   pnpm peers check
   ```

   As above, only `eslint-plugin-jsx-a11y` may be listed. `globals` stays when one of the app's own blocks uses it.

3. **Cut the configs** to what the package does not have. ESLint: `defineConfig(react, { … })`, with the app's own blocks after the shared ones. TypeScript: extend the shared files as `react/files/` does, and keep the options they do not set. A comment that the change makes untrue goes too.

4. **Compare** with what you saved, through `jq` because the order changes: `diff <(jq -S .rules before.json) <(jq -S .rules after.json)`, and `.compilerOptions` the same way. No rule may be off or weaker than it was. New ones are expected: ESLint 10 adds a few and gives others new options, and the package adds `curly`. The compiler options stay the same. `pnpm exec eslint . --fix` adds missing braces.

5. **Close the gaps in what is checked.** Read the code under every `eslint-disable`: the rule may be right, and the bug real. Rewrite it so that the rule stays on. Then compare the files that `pnpm exec tsc -p <file> --listFilesOnly` prints for each project with the TypeScript files Git tracks, and widen an `include` until none is left out, except code that ESLint ignores too.

6. **Guard the server code** as in step 4 above, in the folder where this app keeps what the browser must never load. An import rule of its own often names that folder. Then build: the build names any file there that the browser uses on purpose. Such a file goes into `client.excludeFiles`, together with `'**/node_modules/**'`, the default that option replaces, and into the report. The browser files are the ones you saved, apart from the code you fixed.

7. **Leave the rest as it is:** tests, scripts and a CI workflow. Prettier comes in only where the app already uses it, because a first format rewrites most of an old codebase. Without it, the list starts at `pnpm lint`.

For the proof, copy `react/mistakes/`. In `build-denied`, move the planted file into the folder you guarded and point the route's import at it. Add one mistake for every rule of the app's own, such as `lint-no-restricted-imports`: that is what shows a rule lost on the way. A mistake for a check the app does not have is reported as `left out`.
