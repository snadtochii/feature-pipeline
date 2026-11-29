# Middleware

A single `onRequest(context, next)` function intercepts page and endpoint renders to inject behavior — auth, locals, response transforms, rewrites — on every request.

## File Location

Either path works (pick one, don't use both):

- `src/middleware.ts` (or `.js`)
- `src/middleware/index.ts` (or `.js`)

## Minimal Middleware

```ts
// src/middleware.ts
export function onRequest(context, next) {
  context.locals.title = 'New title';
  return next();
}
```

Read it from a page:

```astro
---
const data = Astro.locals;
---
<h1>{data.title}</h1>
```

## `defineMiddleware` for Typed Context

```ts
// src/middleware.ts
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware((context, next) => {
  // context and next are typed automatically
  return next();
});
```

JSDoc alternative for `.js` files:

```js
/** @type {import('astro').MiddlewareHandler} */
export const onRequest = (context, next) => next();
```

## Typing `App.Locals`

In `src/env.d.ts`:

```ts
type User = { id: number; name: string };

declare namespace App {
  interface Locals {
    user: User;
    welcomeTitle: () => string;
    orders: Map<string, object>;
    session: import('./lib/server/session').Session | null;
  }
}
```

Now `Astro.locals.user`, `context.locals.user` are typed everywhere — middleware, pages, endpoints.

## Composing with `sequence()`

```ts
// src/middleware.ts
import { sequence } from 'astro:middleware';

async function validation(context, next) {
  console.log('validation request');
  const response = await next();
  console.log('validation response');   // unwinds in reverse
  return response;
}

export const onRequest = sequence(validation, auth, greeting);
```

Middlewares run in declared order on the way in; their post-`next()` code unwinds in reverse on the way out.

## Rewrites

### Via `context.rewrite()` (Astro 4.13+)

```ts
export function onRequest(context, next) {
  if (!isLoggedIn(context)) {
    return context.rewrite(
      new Request('/login', {
        headers: { 'x-redirect-to': context.url.pathname },
      }),
    );
  }
  return next();
}
```

### Via `next()`

```ts
return next(new Request('/login'));
// or string form:
return next('/');
```

❌ **`next(new Request(...))` consumes the body** — incompatible with form-based Astro Actions on the same request.

## Modifying the Response

```ts
export const onRequest = async (context, next) => {
  const response = await next();
  const html = await response.text();
  const modified = html.replaceAll('PRIVATE INFO', 'REDACTED');

  return new Response(modified, {
    status: 200,
    headers: response.headers,
  });
};
```

## CRITICAL — Middleware Runs at Build Time on Prerendered Routes

This is the single most agent-relevant footgun in middleware. The same `onRequest` runs in two completely different contexts depending on the route's `prerender` state.

| Route type | When middleware runs | Has user request cookies/headers? |
| :--- | :--- | :--- |
| Prerendered (`output: 'static'` default, or `prerender = true`) | **At build time** | NO — only build-time stub |
| On-demand (`output: 'server'`, or `prerender = false` with adapter) | **Per request** | YES |
| 404/500 page | Adapter-dependent | Adapter-dependent |

❌ INCORRECT — auth gate on a static page:
```ts
// src/middleware.ts
export function onRequest(context, next) {
  // Runs ONCE at build time. context.cookies is a stub.
  if (!context.cookies.get('session')?.value) {
    return context.rewrite('/login');
  }
  return next();
}
```

The build-time stub will either redirect everyone to `/login` or no one — depending on its default — and the prerendered HTML is what every visitor will see. Auth-style middleware on a static page is **silently broken**.

✅ CORRECT — flip the protected page to on-demand:
```ts
// src/pages/admin.astro
export const prerender = false;
```

Now the middleware runs per request and `context.cookies` reflects the visitor.

## Footguns

❌ **Reassigning `locals`** throws at runtime:
```ts
context.locals = { user };          // throws
context.locals.user = user;         // OK — mutate, don't reassign
```

❌ **Forgetting to `return next()`** hangs the request silently — no body, no error.

❌ **Consuming `request.body` and then calling `next(URL)`** → runtime error; body already consumed.

❌ **If middleware throws before reaching the page**, `Astro.locals` is unavailable to the 500 page template.

❌ **Some adapters/platforms route 404s through their own handling** and may bypass middleware.

## Best Practices

- **Mutate `context.locals.x = ...`** — never reassign the whole object.
- **Always `return next()`** (or a `Response`) — forgetting hangs the request.
- **Use `defineMiddleware` for typing**; extend `App.Locals` for autocomplete in pages and endpoints.
- **Compose with `sequence(a, b, c)`** rather than chaining manually.
- **Treat `locals` as per-request scratch space** — it does not persist across requests.
- **For auth/personalization, ensure the protected route is on-demand** (`prerender = false` or `output: 'server'`); middleware on prerendered pages is build-time.

If you need deeper documentation, read <https://docs.astro.build/en/guides/middleware/>.
