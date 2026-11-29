# Pages

Files in `src/pages/` are routable units. Their location *is* the route table — `src/pages/about.astro` becomes `/about/`. Pages combine routing, data loading, and layout into a single file.

## Supported File Types

| Extension | Purpose |
| :--- | :--- |
| `.astro` | Astro components (canonical for pages) |
| `.md` | Markdown pages (use `layout:` frontmatter) |
| `.mdx` | MDX (requires `@astrojs/mdx`) |
| `.html` | Static HTML pages (limited Astro features) |
| `.js` / `.ts` | Endpoints only — no rendered page. Read [api-routes.md](api-routes.md) |

## Canonical Examples

### Basic Astro page

Astro auto-injects `<!DOCTYPE html>` for files in `src/pages/`. Don't double-emit:

```astro
---
// src/pages/index.astro
---
<html lang="en">
  <head><title>My Homepage</title></head>
  <body><h1>Welcome!</h1></body>
</html>
```

### Page wrapped in a layout

```astro
---
// src/pages/about.astro
import Layout from '../layouts/Layout.astro';
---
<Layout title="About">
  <p>My page content, wrapped in a layout.</p>
</Layout>
```

Read [layouts.md](layouts.md) for the layout pattern.

### Markdown page

Markdown uses `layout:` (string path), not an `import`:

```markdown
---
layout: ../layouts/Layout.astro
title: My Markdown Page
---

# Title

Content in **Markdown**.
```

### Linking between pages

Use root-relative URLs, never relative file paths or framework `<Link>` components:

```astro
<a href="/authors/sonali/">About Sonali</a>
```

### Page partial (HTMX-style swaps)

Setting `partial = true` strips Astro's HTML scaffolding (no `<!DOCTYPE>`, no `<head>`, no scoped styles, no `<script>` tags). Used for HTMX/htmx-style fragment fetches:

```astro
---
// src/pages/_partial.astro
export const partial = true;
---
<li>I'm a partial!</li>
```

❌ Treating a partial like a normal page — it ships no styles or scripts.
✅ Use partials only when fetched and injected into another page.

## Error Pages

| File | Purpose | Mode |
| :--- | :--- | :--- |
| `src/pages/404.astro` | Custom 404 | Any |
| `src/pages/500.astro` | Custom 500 | On-demand only — prerendered builds use the host's default 500 |

The `500.astro` page receives an `error` prop:

```astro
---
// src/pages/500.astro
const { error } = Astro.props;
---
<h1>Something went wrong</h1>
{import.meta.env.DEV && <pre>{String(error)}</pre>}
```

❌ Rendering `error.stack` to users in production — leaks internals.
✅ Render the message conditionally on `import.meta.env.DEV`.

## Best Practices

- **Place every routed page under `src/pages/`** — it's the only reserved directory.
- **Wrap shared chrome (`<html>`, `<head>`, `<nav>`) in a Layout component**, not in each page.
- **Use root-relative `href`** (`/about/`), never relative file paths.
- **Don't double-emit `<!DOCTYPE html>`** — Astro adds it for `src/pages/*.astro`.
- **Mark a page `partial = true` only when intentionally fetched and injected** — partials skip Astro's HTML pipeline entirely.

If you need deeper documentation, read <https://docs.astro.build/en/basics/astro-pages/>.
