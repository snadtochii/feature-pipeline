# Astro DB

`@astrojs/db` is Astro's first-party SQL database integration (libSQL/Turso) with a Drizzle-ORM query layer. **Astro DB writes require on-demand rendering** — `output: 'static'` projects can read at build time but cannot insert/update/delete.

If your project already uses Supabase, Firebase, Postgres, or another data layer, **do not introduce Astro DB** — it would duplicate the data layer. This reference exists primarily to steer agents away from accidentally adding it.

## Setup

```bash
npx astro add db
```

```ts
// db/config.ts
import { defineDb, defineTable, column } from 'astro:db';

const Comment = defineTable({
  columns: {
    author: column.text(),
    body: column.text(),
  },
});

export default defineDb({ tables: { Comment } });
```

Column types: `column.text()`, `column.number()`, `column.boolean()`, `column.date()`, `column.json()`. Foreign keys: `references: () => Other.columns.id`.

## Querying (Drizzle)

```ts
import { db, Comment, Author, eq, like } from 'astro:db';

const all      = await db.select().from(Comment);
const filtered = await db.select().from(Comment).where(like(Comment.body, '%Astro%'));
const joined   = await db.select().from(Comment).innerJoin(Author, eq(Comment.authorId, Author.id));

await db.insert(Comment).values({ author, body });
await db.delete(Comment).where(eq(Comment.id, id));
```

## Local vs Remote

| Mode | Connection | Notes |
| :--- | :--- | :--- |
| Local dev | `.astro/content.db` (file) | Recreated each `astro dev` |
| Remote | `ASTRO_DB_REMOTE_URL` + `ASTRO_DB_APP_TOKEN` | Typically Turso |
| Build with remote data | `astro build --remote` | Reads from production at build |

```bash
astro db push --remote                 # apply schema migrations
astro db push --remote --force-reset   # DESTRUCTIVE — wipes data
astro db execute db/seed.ts --remote
```

## CRITICAL — Mutations Require Non-Static Rendering

`output: 'static'` cannot insert/update/delete — it can only read at build time. To use DB writes, the route must opt out of prerendering:

```ts
// src/pages/api/comment.ts
export const prerender = false;
```

…or the project must use `output: 'server'` with an adapter.

## Footguns

❌ **`--force-reset` wipes the remote database.** Never use without backup.

❌ **`astro dev --remote` connects directly to production.** Every local change persists.

❌ **Importing `astro:db` in client code fails** — it's server-only.

## Best Practices (Brief)

- **Use Drizzle's `where()` filters**; never hand-roll SQL unless via the exposed `sql` helper.
- **Batch many inserts via `db.batch([...])`** to reduce round-trips.
- **Reserve `--force-reset` for greenfield databases only.**
- **Don't add Astro DB to a project that already has a data layer** (Supabase, Postgres, Firebase, etc.). Pick one.

If you need deeper documentation, read <https://docs.astro.build/en/guides/astro-db/>.
