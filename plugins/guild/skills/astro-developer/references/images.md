# Images (`astro:assets`)

Astro provides first-class image optimization via `astro:assets`: `<Image>`, `<Picture>`, `getImage()`, and the content-collection `image()` helper. Local imports are auto-sized; remote sources require explicit dimensions and authorization.

## `<Image>` — Local, Public, Remote

```astro
---
import { Image } from 'astro:assets';
import localBird from '../../images/subfolder/localBird.png';
---
<Image src={localBird} alt="A bird sitting on a nest of eggs." />
<Image src="/images/bird-in-public.jpg" alt="A bird." width="50" height="50" />
<Image src="https://example.com/remote-bird.jpg" alt="A bird." width="50" height="50" />
```

Local `src/` imports infer dimensions automatically. Remote and `public/` images **require** `width` and `height`.

## `<Picture>` — Multiple Formats

```astro
---
import { Picture } from 'astro:assets';
import myImage from '../assets/my_image.png';
---
<Picture src={myImage} formats={['avif', 'webp']} alt="..." />
```

Generates:

```html
<picture>
  <source srcset="/_astro/my_image.hash.avif" type="image/avif" />
  <source srcset="/_astro/my_image.hash.webp" type="image/webp" />
  <img src="/_astro/my_image.hash.png" width="1600" height="900"
       decoding="async" loading="lazy" alt="..." />
</picture>
```

## Responsive `layout` (Astro 5.10+)

```astro
<Image src={myImage} alt="..." layout="constrained"  width={800} height={600} />
<Image src={myImage} alt="..." layout="full-width" />
<Image src={myImage} alt="..." layout="fixed"       width={800} height={600} />
```

`constrained` produces a `srcset` + `sizes` for responsive sizing; `full-width` covers viewport; `fixed` pins to width/height.

## SVG-as-Component (Astro 5.7+)

```astro
---
import Logo from './logo.svg';
---
<Logo />
<Logo width={64} height={64} fill="currentColor" />
```

## `getImage()` — For CSS Backgrounds, og:image, etc.

```astro
---
import { getImage } from 'astro:assets';
import bg from '../background.png';

const optimized = await getImage({ src: bg, format: 'avif' });
---
<div id="bg" data-src={optimized.src}></div>
```

## Markdown Images

```markdown
![Stars](../assets/stars.png)         <!-- src/ — optimized -->
![Stars](/images/stars.png)           <!-- public/ — NOT optimized -->
![Astro](https://example.com/img.png) <!-- remote -->
```

## Content-Collection `image()` Helper

```ts
// src/content.config.ts
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    cover: image(),
    coverAlt: z.string(),
  }),
});

export const collections = { blog };
```

❌ INCORRECT — `image()` as a free import:
```ts
import { image } from 'astro:assets';
```

✅ CORRECT — destructure from the schema-function argument:
```ts
schema: ({ image }) => z.object({ cover: image() });
```

## CRITICAL — Inside Framework Components, Use Plain `<img>`

`<Image>` is an Astro-only component. Importing `astro:assets` from `.tsx`/`.jsx`/`.svelte`/`.vue` produces broken markup silently.

❌ INCORRECT — `<Image>` from a Qwik island:
```tsx
import { Image } from 'astro:assets';
import stars from '../assets/stars.png';
export default () => <Image src={stars} alt="..." />;
```

✅ CORRECT — import asset, render plain `<img>` with `.src`:
```tsx
import stars from '../assets/stars.png';
export default () => (
  <img src={stars.src} width={stars.width} height={stars.height} alt="..." />
);
```

This applies to React, Vue, Svelte, Solid, and Qwik. For Qwik specifically, read [qwik-islands.md](qwik-islands.md).

## Image Config (Authorization, Service)

```js
// astro.config.mjs
import { defineConfig, passthroughImageService } from 'astro/config';

export default defineConfig({
  image: {
    domains: ['cdn.example.com', 'images.unsplash.com'],
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
    ],
    // service: passthroughImageService(),  // disable optimization (CLS protection only)
  },
});
```

Default service is `sharp`. For platforms without sharp, use `passthroughImageService()`.

## `<Image>` Props (selected)

| Prop | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `src` | `ImageMetadata \| string` | yes | Local import (preferred) or URL |
| `alt` | `string` | yes | Use `""` for purely decorative images |
| `width`, `height` | `number` | for remote / `public/` | Inferred for `src/` imports |
| `widths` | `number[]` | optional | Custom responsive widths |
| `densities` | `(number \| string)[]` | optional | DPR list, e.g. `[1, 2]` |
| `sizes` | `string` | optional | CSS `sizes` attr |
| `format` | `ImageFormat` | optional | `'webp' \| 'avif' \| 'png' \| ...` |
| `quality` | `number \| 'low' \| 'mid' \| 'high' \| 'max'` | optional | Default ~80 |
| `formats` | `ImageFormat[]` | optional | `<Picture>` only |
| `layout` | `'constrained' \| 'full-width' \| 'fixed'` | optional | Astro 5.10+ |
| `fit` | `'cover' \| 'contain' \| 'fill' \| 'scale-down'` | optional | object-fit |
| `inferSize` | `boolean` | optional | Auto-detect remote dimensions |

## Decision Matrix

| Use case | Component |
| :--- | :--- |
| Single optimized local image | `<Image>` |
| Multiple formats (AVIF + WebP fallbacks) | `<Picture>` |
| `public/` folder asset (no transformation possible) | `<Image src="/...">` or `<img>` |
| Remote authorized domain | `<Image>` (still optimized) |
| Remote unauthorized domain | `<Image>` works but unoptimized; or `<img>` |
| Inside React/Vue/Svelte/Qwik component | `<img>` with `import x; <img src={x.src}/>` |
| Dynamic `src` only known at runtime | `<img>` + `getImage()` if optimization needed |
| Background image / og:image | `getImage()` then read `.src` |

## Dynamic Image Imports (Footgun)

❌ **Constructed paths break in production static builds:**
```astro
<Image src={`/src/assets/${slug}.jpg`} alt="..." />     <!-- works in dev, 404 in prod -->
```

The dev server resolves `/src/...` URLs but production builds can't — Vite needs to see the import statically.

✅ **Use `import.meta.glob` with a literal pattern + dynamic key:**
```astro
---
const images = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/products/*.jpg',
  { eager: true },
);
const cover = images[`../assets/products/${slug}.jpg`]?.default;
---
{cover && <Image src={cover} alt="..." />}
```

The pattern is literal so Vite resolves all matches at build; the key lookup is dynamic.

## CRITICAL — `output: 'static'` + Vercel Adapter

In static-output projects, **all `<Image>` transformations happen at `astro build`** and ship as hashed files in `_astro/`. The Vercel image-optimization runtime is **not** used. Two consequences:

1. Many distinct images × many `widths` = long builds and large `dist/`. Tune `widths` deliberately.
2. Remote images (e.g. Supabase Storage) must be authorized via `image.domains` or `image.remotePatterns`, **and** the source URLs must be reachable during the Vercel build (not behind auth).

## Footguns

❌ **`<Image>` and `<Picture>` are NOT available in `.md` files** — only `.mdx` (or use plain `![]()`/`<img>`).

❌ **`public/` images are NEVER optimized.** They serve byte-for-byte. Move to `src/` to get optimization.

❌ **Remote-image authorization is opt-in.** Unauthorized remote URLs render as plain `<img>` (no optimization, but CLS protection still applies if dimensions are given).

❌ **Responsive images explode build artifacts on `output: 'static'`.** Each entry × each width × each format = one file in `_astro/`.

❌ **Cache lives in `node_modules/.astro` (or `cacheDir`).** Delete it to force re-download of remote images.

## Best Practices

- **Import every local image from `src/`**; reserve `public/` for files that must keep their literal path (favicon, robots.txt, OG images served by URL).
- **Always set `alt`**; `alt=""` only for purely decorative images.
- **Use `layout="constrained"` for content imagery** and `layout="full-width"` for hero/banner.
- **Authorize every remote host** via `image.domains` or `image.remotePatterns` before using `<Image>` on it.
- **For `<Picture>`**, prefer `formats={['avif','webp']}` with the original as fallback.
- **In framework islands**, import the asset and use `<img src={asset.src} width={asset.width} height={asset.height}>` to keep CLS-safe dimensions.
- **On `output: 'static'`**, audit `dist/_astro/` size; tune `widths`/`densities` if it explodes.

If you need deeper documentation, read <https://docs.astro.build/en/guides/images/>.
