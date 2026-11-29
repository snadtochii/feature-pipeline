# Sessions

Astro Sessions are server-side, per-user data stores keyed by an automatically-managed cookie, accessible from `Astro.session` / `context.session` in pages, endpoints, actions, and middleware. Stable since Astro 5.7.0.

## CRITICAL — Sessions Require On-Demand Rendering

Each route that reads or writes the session must be on-demand:
- `output: 'server'` globally, OR
- `export const prerender = false;` on the route

On a prerendered route, `Astro.session?.get(...)` returns `undefined` — there is no runtime to read from. The `?.` makes this fail-quiet, hiding the bug. Always mark session-using routes `prerender = false`.

**Sessions are also not available in edge middleware.**

## Configuration

```js
// astro.config.mjs
import { defineConfig, sessionDrivers } from 'astro/config';
import vercel from '@astrojs/vercel';

export default defineConfig({
  adapter: vercel(),
  session: {
    driver: sessionDrivers.redis({ url: process.env.REDIS_URL }),
  },
});
```

The Node, Cloudflare, and Netlify adapters auto-configure a default driver. Other adapters (including Vercel for Redis/KV) require an explicit `driver`.

## Read in an `.astro` Page

```astro
---
export const prerender = false;
const cart = await Astro.session?.get('cart');
---
<a href="/checkout">🛒 {cart?.length ?? 0} items</a>
```

## Write in an API Endpoint

```ts
// src/pages/api/addToCart.ts
import type { APIContext } from 'astro';
export const prerender = false;

export async function POST(context: APIContext) {
  const cart = (await context.session?.get('cart')) || [];
  const data = await context.request.json<{ item: string }>();
  if (!data?.item) return new Response('Item is required', { status: 400 });
  cart.push(data.item);
  await context.session?.set('cart', cart);
  return Response.json(cart);
}
```

## Write Inside an Action

```ts
import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';

export const server = {
  addToCart: defineAction({
    input: z.object({ productId: z.string() }),
    handler: async (input, context) => {
      const cart = (await context.session?.get('cart')) || [];
      cart.push(input.productId);
      await context.session?.set('cart', cart);
      return cart;
    },
  }),
};
```

## Track in Middleware

```ts
// src/middleware.ts
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
  context.session?.set('lastVisit', new Date());
  return next();
});
```

## Type-Safe Sessions

Declare the schema once:

```ts
// src/env.d.ts
declare namespace App {
  interface SessionData {
    user: { id: string; name: string };
    cart: string[];
  }
}
```

Now every read/write is typed:

```astro
---
const cart = await Astro.session?.get('cart');           // string[] | undefined
Astro.session?.set('user', { id: '1', name: 'Houston' }); // OK
Astro.session?.set('user', { id: 1 });                    // type error
---
```

## API Surface

| Method | Effect |
| :--- | :--- |
| `session.get(key)` | Retrieve a value (typed via `App.SessionData`) |
| `session.set(key, value)` | Persist a value |
| `session.has(key)` | Existence check |
| `session.delete(key)` | Remove a key |
| `session.regenerate()` | Rotate the session ID (login / privilege change) |
| `session.destroy()` | Wipe the session and clear the cookie |

Values serialize via **devalue** — `Date`, `Map`, `Set`, `URL`, plain objects, and arrays round-trip correctly. Functions and class instances do not.

## Drivers

- **Adapters with built-in defaults**: Node, Cloudflare, Netlify.
- **Explicit driver via `sessionDrivers.<name>(...)`** — Redis is the documented one. The driver layer is `unstorage`, so additional drivers (KV, fs, memory) are available; consult the configuration reference at the version pinned in `package.json`.

## Footguns

❌ **Reading sessions on a prerendered route** returns `undefined` silently. Always mark the route `prerender = false`:
```astro
---
// no `export const prerender = false`
const cart = await Astro.session?.get('cart');     // always undefined; runs at build time
---
```

❌ **Type changes to `App.SessionData` don't migrate live sessions.** Existing user sessions hold the old shape and crash at runtime. Either version the key or migrate defensively:
```ts
const cart = await context.session?.get('cart_v2')
  ?? migrate(await context.session?.get('cart'));
```

❌ **Using sessions in edge middleware** is not supported.

❌ **Storing PII or secrets in sessions** is risky — drivers can be wiped or accessed by other infrastructure.

## Best Practices

- **Mark every session-using route `prerender = false`** (or set `output: 'server'`).
- **Define `App.SessionData` early** and treat shape changes as breaking migrations.
- **Use `session.regenerate()` on login/privilege change** to defeat session fixation.
- **Use `session.destroy()` on logout.**
- **Don't store secrets or PII** you can't afford to lose if the driver is wiped.
- **For static-output projects**, prefer cookie-based or client-state alternatives until on-demand rendering is adopted.

If you need deeper documentation, read <https://docs.astro.build/en/guides/sessions/>.
