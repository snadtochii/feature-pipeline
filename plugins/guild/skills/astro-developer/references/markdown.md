# Markdown in Astro

Astro renders GitHub-Flavored Markdown with YAML/TOML frontmatter through `.md` files in `src/pages/` (auto-routed) or via the Content Collections layer (`src/content/...`). Plugin pipeline is `remark` + `rehype`.

For schema-validated, queryable Markdown, read [content-collections.md](content-collections.md). For MDX-specific patterns, also read content-collections.

## Default Pipeline

Out of the box:
- **`remark-gfm`** — GitHub-flavored extensions (autolinks, tables, strikethrough, task lists).
- **`remark-smartypants`** — typographic punctuation.
- **Heading IDs** — auto-generated via `github-slugger`.

## Auto-Routed Markdown Page (with `layout:`)

Markdown frontmatter `layout:` is a string path, not an `import`:

```markdown
---
layout: ../../layouts/BlogPostLayout.astro
title: Astro in brief
author: Sarah
description: What makes Astro tick.
---

This is a post written in Markdown.
```

```astro
---
// src/layouts/BlogPostLayout.astro
const { frontmatter } = Astro.props;
---
<html>
  <head>
    <meta charset="utf-8" />
    <title>{frontmatter.title}</title>
  </head>
  <body>
    <h1>{frontmatter.title}</h1>
    <h2>By {frontmatter.author}</h2>
    <p>{frontmatter.description}</p>
    <slot />
  </body>
</html>
```

❌ **`layout:` only works for `.md` files in `src/pages/`.** It is **not** honored by Content Collections — collection rendering goes through `render(entry)` instead.

## Importing Markdown Files Directly

Single-file import:

```astro
---
import * as greatPost from './posts/great-post.md';
---
<p>{greatPost.frontmatter.title}</p>
<p>By {greatPost.frontmatter.author}</p>
{greatPost.compiledContent()}
```

Glob multiple files (Vite):

```astro
---
const posts = Object.values(import.meta.glob('./posts/*.md', { eager: true }));
---
<ul>
  {posts.map((post) => (
    <li><a href={post.url}>{post.frontmatter.title}</a></li>
  ))}
</ul>
```

❌ **`Astro.glob()` is the legacy file-glob API.** Use `import.meta.glob()` (Vite) or Content Collections in new code.

## Configuring Plugins

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import remarkToc from 'remark-toc';
import { rehypeAccessibleEmojis } from 'rehype-accessible-emojis';

export default defineConfig({
  markdown: {
    remarkPlugins: [[remarkToc, { heading: 'toc', maxDepth: 3 }]],
    rehypePlugins: [rehypeAccessibleEmojis],
  },
});
```

### Plugin order matters for heading IDs

Custom rehype plugins that read heading `id`s must come **after** `rehypeHeadingIds`:

```js
import { rehypeHeadingIds } from '@astrojs/markdown-remark';

export default defineConfig({
  markdown: {
    rehypePlugins: [rehypeHeadingIds, otherPluginThatReliesOnHeadingIDs],
  },
});
```

### Modifying frontmatter from a remark plugin

```js
// example-remark-plugin.mjs
export function exampleRemarkPlugin() {
  return function (tree, file) {
    file.data.astro.frontmatter.customProperty = 'Generated property';
  };
}
```

## MDX Inheritance

`@astrojs/mdx` extends Markdown config by default. Override per-integration if needed:

```js
import mdx from '@astrojs/mdx';

export default defineConfig({
  markdown: { syntaxHighlight: 'prism', remarkPlugins: [remarkPlugin1], gfm: true },
  integrations: [
    mdx({
      remarkPlugins: [remarkPlugin2],
      gfm: false,
      // extendMarkdownConfig: false,   // disable inheritance entirely
    }),
  ],
});
```

## Remote Markdown — Astro's Pipeline Does NOT Run

Markdown fetched from a remote URL bypasses Astro's `remark`/`rehype` config entirely. Use your own parser:

```astro
---
import { marked } from 'marked';

const response = await fetch('https://example.com/page.md');
const markdown = await response.text();
const content = marked.parse(markdown);
---
<article set:html={content} />
```

## Decision Matrix

| Need | Approach |
| :--- | :--- |
| Single ad-hoc page (auto-routed) | `.md` file in `src/pages/` with `layout:` frontmatter |
| Organized set with schema/types | Content Collections (`getCollection` + `render`) |
| Read one specific file inline | `import * as post from './foo.md'` |
| Loop over files matching a glob | `import.meta.glob('./posts/*.md', { eager: true })` |
| Markdown fetched from remote URL | External parser (`marked`, `remark`) — Astro's pipeline does not run |

## `.md` vs `.mdx`

| Feature | `.md` | `.mdx` |
| :--- | :--- | :--- |
| `<Image>` / Astro components | NO (only `<img>` works) | YES |
| JSX expressions in body | NO | YES |
| Frontmatter | YES | YES |
| Plugin pipeline | YES | YES (extends Markdown by default) |

## Footguns

❌ **`<meta charset="utf-8">` is NOT auto-injected** into Markdown layouts. Add it manually in the `.astro` layout's `<head>`.

❌ **Astro's Markdown pipeline does NOT run on remote-fetched Markdown.** Configured plugins are skipped.

❌ **`layout:` frontmatter is not honored by Content Collections.** It only works for `.md` files in `src/pages/`.

❌ **`Astro.glob()` is legacy** — use `import.meta.glob()` or Content Collections.

## Best Practices

- **Use Content Collections for any structured set** (blog, wiki, products) — file imports only for ad-hoc one-offs.
- **Always include `<meta charset="utf-8">`** manually in Markdown layouts.
- **Register `rehypeHeadingIds` before any rehype plugin** that reads heading anchors.
- **Prefer `.mdx` when content needs Astro components** (e.g. `<Image>`); `.md` for pure prose.
- **Generate TOC from `getHeadings()`**, not by re-parsing the body.

If you need deeper documentation, read <https://docs.astro.build/en/guides/markdown-content/>.
