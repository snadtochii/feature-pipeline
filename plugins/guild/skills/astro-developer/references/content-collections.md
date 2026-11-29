# Content Collections (Content Layer API)

Content Collections are Astro's schema-validated content layer — manage local files (Markdown/MDX/JSON/YAML/CSV) or remote data through a unified `getCollection()` / `getEntry()` / `render()` API.

**Astro 5 introduced the Content Layer API** — a major rewrite. Both modes still work, but new code should use the Content Layer.

## CRITICAL — Astro 5 vs Legacy Migration

Several breaking renames between Astro 4 (legacy) and Astro 5 (Content Layer):

| Legacy (Astro 4 / pre-Layer) | Astro 5 (Content Layer) |
| :--- | :--- |
| `src/content/config.ts` | `src/content.config.ts` (top of `src/`, **not** nested) |
| `defineCollection({ type: 'content', schema })` | `defineCollection({ loader: glob({...}), schema })` |
| `entry.render()` returns `{ Content }` | `import { render } from 'astro:content'; await render(entry)` |
| `entry.slug` | `entry.id` (no separate slug field) |
| Files only in `src/content/{collection}/` | Files anywhere — loader specifies `base` |

Mixing the two APIs in one collection silently breaks types and can produce empty arrays at build time. When migrating, move the config file AND switch every render callsite.

## Defining Collections (Astro 5)

```ts
// src/content.config.ts
import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    draft: z.boolean().default(false),
  }),
});

const dogs = defineCollection({
  loader: file('src/data/dogs.json'),
  schema: z.object({
    id: z.string(),
    breed: z.string(),
    temperament: z.array(z.string()),
  }),
});

export const collections = { blog, dogs };
```

### Loader choice

| Source | Loader |
| :--- | :--- |
| Local Markdown/MDX (one file per entry) | `glob()` |
| Single JSON/YAML file with many entries | `file()` |
| CSV / TOML / custom format | `file()` with `parser:` option |
| Build-time fetch from CMS/API | Custom build-time loader |
| Real-time / per-request data | `defineLiveCollection()` in `src/live.config.ts` |

### `glob()` with custom IDs

```ts
const authors = defineCollection({
  loader: glob({
    pattern: '**/*.json',
    base: './src/data/authors',
    generateId: ({ entry }) => entry.replace(/\.json$/, ''),
  }),
});
```

### `file()` parser examples

```ts
import { parse as parseCsv } from 'csv-parse/sync';

const cats = defineCollection({
  loader: file('src/data/cats.csv', {
    parser: (text) => parseCsv(text, { columns: true, skipEmptyLines: true }),
  }),
});

const dogs = defineCollection({
  loader: file('src/data/pets.json', {
    parser: (text) => JSON.parse(text).dogs, // pluck nested array
  }),
});
```

## Querying

```astro
---
import { getCollection, getEntry, getEntries } from 'astro:content';

const allPosts = await getCollection('blog');

const onePost  = await getEntry('blog', 'hello-world');

// Filter (drafts excluded in prod, included in dev)
const visible  = await getCollection('blog', ({ data }) =>
  import.meta.env.PROD ? data.draft !== true : true,
);

// Sort explicitly — collection order is non-deterministic
const sorted   = (await getCollection('blog')).sort(
  (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
);

// Filter by id prefix (subdirectory)
const englishDocs = await getCollection('docs', ({ id }) => id.startsWith('en/'));
---
```

| Need | Function | Returns |
| :--- | :--- | :--- |
| All entries in a collection | `getCollection(name, filter?)` | `Entry[]` |
| One entry by ID | `getEntry(name, id)` | `Entry \| undefined` |
| One entry from a `reference()` field | `getEntry(refValue)` | `Entry` |
| Many entries from `reference([])` | `getEntries(refArray)` | `Entry[]` |

## Rendering — `render(entry)` (top-level helper)

```astro
---
import { getEntry, render } from 'astro:content';

const entry = await getEntry('blog', 'post-1');
const { Content, headings, remarkPluginFrontmatter } = await render(entry);
---
<h1>{entry.data.title}</h1>
<Content />

<aside>
  <ul>
    {headings.map((h) => (
      <li style={`padding-left: ${(h.depth - 1) * 20}px`}>
        <a href={`#${h.slug}`}>{h.text}</a>
      </li>
    ))}
  </ul>
</aside>
```

❌ INCORRECT — Astro 4 / legacy:
```astro
const { Content } = await post.render();
```

✅ CORRECT — Astro 5:
```astro
import { render } from 'astro:content';
const { Content } = await render(post);
```

❌ INCORRECT — `entry.slug`:
```astro
posts.map((p) => ({ params: { slug: p.slug } }));
```

✅ CORRECT — `entry.id`:
```astro
posts.map((p) => ({ params: { id: p.id } }));
```

## Static Routes via `getStaticPaths()`

```astro
---
// src/pages/posts/[id].astro
import { getCollection, render } from 'astro:content';

export async function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map((post) => ({
    params: { id: post.id },
    props: { post },
  }));
}

const { post } = Astro.props;
const { Content } = await render(post);
---
<h1>{post.data.title}</h1>
<Content />
```

## On-Demand Rendering (requires adapter + non-static route)

```astro
---
// src/pages/posts/[id].astro
export const prerender = false;

import { getEntry, render } from 'astro:content';

const { id } = Astro.params;
if (!id) return Astro.redirect('/404');

const post = await getEntry('blog', id);
if (!post) return Astro.redirect('/404');

const { Content } = await render(post);
---
<h1>{post.data.title}</h1>
<Content />
```

## Cross-Collection References

```ts
// src/content.config.ts
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    author: reference('authors'),
    relatedPosts: z.array(reference('blog')),
  }),
});

const authors = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/data/authors' }),
  schema: z.object({ name: z.string(), portfolio: z.string().url() }),
});

export const collections = { blog, authors };
```

```astro
---
import { getEntry, getEntries } from 'astro:content';

const post    = await getEntry('blog', 'adventures-in-space');
const author  = await getEntry(post.data.author);          // single ref
const related = await getEntries(post.data.relatedPosts);  // array of refs
---
```

## Zod Schema Patterns

```ts
// Basic + coercion + defaults
schema: z.object({
  title: z.string(),
  pubDate: z.coerce.date(),
  tags: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
})

// image() helper — schema is a FUNCTION receiving { image }
schema: ({ image }) => z.object({
  cover: image(),                // returns ImageMetadata
  coverAlt: z.string(),
})

// Cross-collection references
schema: z.object({
  author: reference('authors'),
  relatedPosts: z.array(reference('blog')),
})

// Transforms + refine
schema: z.object({
  category: z.string().transform((s) => s.toLowerCase()),
  slug: z.string().refine((v) => /^[a-z0-9-]+$/.test(v), 'Slug format'),
})
```

❌ INCORRECT — `image()` as a free import:
```ts
import { image } from 'astro:assets';
schema: z.object({ cover: image() });
```

✅ CORRECT — destructure from the schema-function argument:
```ts
schema: ({ image }) => z.object({ cover: image() });
```

## Live Collections (Request-Time)

```ts
// src/live.config.ts
import { defineLiveCollection } from 'astro:content';
import { z } from 'astro/zod';
import { storeLoader } from '@mystore/astro-loader';

const products = defineLiveCollection({
  loader: storeLoader({
    apiKey: process.env.STORE_API_KEY,
    endpoint: 'https://api.mystore.com/v1',
  }),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    price: z.number(),
  }),
});

export const collections = { products };
```

```astro
---
// src/pages/store/[slug].astro
export const prerender = false;

import { getLiveEntry } from 'astro:content';
import { LiveCollectionValidationError, LiveEntryNotFoundError } from 'astro/content/runtime';

const { entry: product, error } = await getLiveEntry('products', Astro.params.slug);

if (error) {
  if (error instanceof LiveEntryNotFoundError) {
    Astro.response.status = 404;
  } else if (LiveCollectionValidationError.is(error)) {
    return Astro.rewrite('/500');
  }
}
---
<h1>{product?.data.name}</h1>
```

❌ Live collections **cannot render MDX at runtime** and **cannot use `astro:assets` image optimization**. Prerender if you need either.

## Routing Strategy

| Scenario | Approach |
| :--- | :--- |
| Static site, modest content (`output: 'static'`) | `getStaticPaths()` + `render()` |
| Large catalog (10k+) on adapter | `export const prerender = false` per route |
| Frequently-changing data | Live collections + on-demand routes |

## Footguns

❌ **`getCollection()` order is non-deterministic.** Always sort explicitly — never assume filesystem order.

❌ **Schema changes require a dev-server restart or `astro sync`** to be picked up.

❌ **Slashes in custom IDs require a rest-param route file.** `id: "blog/2024/post"` needs `[...id].astro`, not `[id].astro`.

❌ **`draft:` filtering is YOUR responsibility.** Astro does not auto-exclude drafts.

❌ **Content Layer caches between builds** at `node_modules/.astro` (or `cacheDir`). Stale cache after a loader change → delete cache or run `astro sync`.

## Best Practices

- **Always declare a `loader:` and a Zod `schema:`** for every collection.
- **Sort collection results explicitly** — never depend on insertion order.
- **Use `reference('other-collection')`** for cross-links; resolve with `getEntry`/`getEntries`.
- **Filter drafts with `({ data }) => data.draft !== true`** (gate by `import.meta.env.PROD` if you want preview).
- **Keep `src/content.config.ts` and `src/live.config.ts` separate** — build-time vs request-time concerns must not mix.
- **Run `astro sync` after schema edits** to regenerate `.astro/` types.

If you need deeper documentation, read <https://docs.astro.build/en/guides/content-collections/>.
