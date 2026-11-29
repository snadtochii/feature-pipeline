# Layouts

Layouts are ordinary `.astro` components conventionally placed in `src/layouts/`. They supply the page shell (`<html>`, `<head>`, nav, footer) and render page content via `<slot />`. There's no special "Layout" abstraction — layouts are just components used by convention.

## Canonical Layout

```astro
---
// src/layouts/Layout.astro
import BaseHead from '../components/BaseHead.astro';
import Footer from '../components/Footer.astro';

interface Props {
  title: string;
}
const { title } = Astro.props;
---
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <BaseHead title={title} />
  </head>
  <body>
    <nav>
      <a href="/">Home</a>
      <a href="/posts/">Posts</a>
    </nav>
    <main>
      <slot />
    </main>
    <Footer />
  </body>
</html>
```

## Page Using a Layout

```astro
---
// src/pages/index.astro
import Layout from '../layouts/Layout.astro';
---
<Layout title="Home">
  <p>Page content, wrapped by the layout.</p>
</Layout>
```

## Markdown / MDX Layouts

Markdown uses a `layout:` frontmatter string (a path), not an `import`:

```markdown
---
layout: ../layouts/BlogPostLayout.astro
title: "Hello, World!"
author: "Sarah"
date: "2026-04-01"
---

Body of the post.
```

The layout receives `Astro.props.frontmatter`:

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
    <h1>{frontmatter.title} by {frontmatter.author}</h1>
    <slot />          <!-- compiled markdown injected here -->
    <p>{frontmatter.date}</p>
  </body>
</html>
```

### Typed Markdown layout

```astro
---
import type { MarkdownLayoutProps } from 'astro';

type Props = MarkdownLayoutProps<{
  title: string;
  author: string;
  date: string;
}>;

const { frontmatter, url, file, headings } = Astro.props;
---
```

Available `Astro.props` keys for Markdown layouts:

| Key | Type | Description |
| :--- | :--- | :--- |
| `file` | `string` | Absolute file path |
| `url` | `string` | Page URL path |
| `frontmatter` | `Record<string, any>` | All YAML front matter |
| `headings` | `Array<{ depth, slug, text }>` | TOC data |
| `rawContent()` | `() => string` | Raw markdown |
| `compiledContent()` | `() => Promise<string>` | Compiled HTML |

❌ **`headings` is an array prop, not a `getHeadings()` function.** Don't call it.

## Nested Layouts

```astro
---
// src/layouts/BlogPostLayout.astro
import BaseLayout from './BaseLayout.astro';
const { frontmatter } = Astro.props;
---
<BaseLayout url={frontmatter.url}>
  <h1>{frontmatter.title}</h1>
  <h2>By {frontmatter.author}</h2>
  <slot />
</BaseLayout>
```

Compose hierarchically rather than copying shells.

## Layout with View Transitions

For client-side transitions across pages, mount `<ClientRouter />` once in the root layout. Read [view-transitions.md](view-transitions.md):

```astro
---
import { ClientRouter } from 'astro:transitions';
---
<html lang="en">
  <head>
    <ClientRouter />
  </head>
  <body><slot /></body>
</html>
```

## CRITICAL — Charset Is Not Optional

Markdown content without `<meta charset="utf-8">` in the layout silently mojibakes non-ASCII text in some pipelines. Always include charset and viewport.

❌ INCORRECT:
```astro
<html lang="en">
  <head><title>{title}</title></head>
```

✅ CORRECT:
```astro
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
  </head>
```

## Footguns

❌ **The `layout:` frontmatter property only works for Markdown/MDX**, not for `.astro` pages. `.astro` pages must `import` the layout and wrap content explicitly.

❌ **Wrapping `<html>` inside another tag** breaks the page:
```astro
<div>
  <html>...</html>      <!-- never -->
</div>
```
`<html>` must be the root element of the layout's template.

## Best Practices

- **Place layouts in `src/layouts/`** by convention.
- **Always include `<meta charset="utf-8">` and `<meta name="viewport">`** in the root layout.
- **Type layout props with an explicit `interface Props`**; for Markdown use `MarkdownLayoutProps<Frontmatter>`.
- **Compose layouts hierarchically** (BlogPostLayout → BaseLayout) rather than copying shells.
- **Use a single default `<slot />`** for page content; named slots stay rare in layouts.
- **Mount `<ClientRouter />` once in the root layout** if you want view transitions across the whole site.

If you need deeper documentation, read <https://docs.astro.build/en/basics/layouts/>.
