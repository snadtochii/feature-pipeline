# Actions

Astro Actions are type-safe, server-only RPC functions defined once and callable both from client islands (`actions.foo({...})`) and from `<form action={actions.foo}>` HTML forms with progressive enhancement and Zod-validated inputs. Stable since Astro 4.15; advanced middleware features added in 5.0.

## CRITICAL — Form-Mode Actions Need On-Demand Rendering

Forms posting to `actions.x` POST to `/_actions/<name>`, a server endpoint. The page hosting the form (or the route the form posts to) must opt into SSR:
- `output: 'server'` globally, OR
- `export const prerender = false;` on the page

JS-mode RPC calls from islands also hit `/_actions/...`, so the same constraint applies — the **action endpoint** needs an adapter, regardless of the page's render mode.

In `output: 'static'` without an adapter, `<form action={actions.x}>` 404s in production silently.

## File Structure

```
src/
├── actions/
│   ├── index.ts          # required — exports `server`
│   ├── user.ts           # optional — namespace by domain
│   └── blog.ts
├── middleware.ts         # optional — gate / persist results
└── pages/
```

Minimum:

```ts
// src/actions/index.ts
import { defineAction } from 'astro:actions';

export const server = {
  // actions go here
};
```

## Define an Action

```ts
import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';

export const server = {
  getGreeting: defineAction({
    input: z.object({ name: z.string() }),
    handler: async (input) => `Hello, ${input.name}!`,
  }),
};
```

## Call from a Client Island (RPC)

```ts
import { actions } from 'astro:actions';

const { data, error } = await actions.getGreeting({ name: 'Houston' });
if (!error) console.log(data);
```

## Call from an HTML Form (Progressive Enhancement)

```astro
---
import { actions } from 'astro:actions';

const result = Astro.getActionResult(actions.createProduct);
if (result && !result.error) {
  return Astro.redirect(`/products/${result.data.id}`);
}
---
<form method="POST" action={actions.createProduct}>
  <input type="text" name="productName" required />
  <button type="submit">Create</button>
</form>
```

## Form Input Validation with Surfaced Errors

```astro
---
import { actions, isInputError } from 'astro:actions';

const result      = Astro.getActionResult(actions.newsletter);
const inputErrors = isInputError(result?.error) ? result.error.fields : {};
---
{result?.error && !isInputError(result.error) && (
  <p class="error">Unable to sign up. Please try again later.</p>
)}

{inputErrors.email && (
  <p id="error">{inputErrors.email.join(', ')}</p>
)}

<form method="POST" action={actions.newsletter}>
  <label>
    E-mail
    <input required type="email" name="email" aria-describedby="error" />
  </label>
  <button>Sign up</button>
</form>
```

## Form-Shaped Input

```ts
export const server = {
  comment: defineAction({
    accept: 'form',                    // <-- parse FormData instead of JSON
    input: z.object({
      email: z.email(),
      message: z.string(),
    }),
    handler: async (input) => ({ success: true }),
  }),
};
```

## Custom Errors

```ts
import { defineAction, ActionError } from 'astro:actions';

export const server = {
  likePost: defineAction({
    input: z.object({ postId: z.string() }),
    handler: async (input, context) => {
      if (!context.cookies.has('user-session')) {
        throw new ActionError({ code: 'UNAUTHORIZED', message: 'Login required' });
      }
      return { success: true };
    },
  }),
};
```

```ts
const { data, error } = await actions.likePost({ postId });
if (error?.code === 'UNAUTHORIZED') {
  // show login prompt
} else if (error) {
  // generic
}
```

## Calling from `.astro` Server-Side

```astro
---
import { actions } from 'astro:actions';

const searchQuery = Astro.url.searchParams.get('search');
if (searchQuery) {
  const { data, error } = await Astro.callAction(actions.findProduct, {
    query: searchQuery,
  });
}
---
```

## Form Input → Zod Cheatsheet

| HTML input | Zod validator |
| :--- | :--- |
| `<input type="text">` | `z.string()` |
| `<input type="number">` | `z.number()` |
| `<input type="checkbox">` | `z.coerce.boolean()` |
| `<input type="file">` | `z.instanceof(File)` |
| Multiple inputs same `name` | `z.array(...)` |
| Empty text input | becomes `null` — use `.nullable()` / `.optional()` |

Omit `input` entirely to receive raw `FormData` in the handler.

## Result Shape

```ts
{ data: T | undefined, error: ActionError | undefined }
```

`ActionError`:

```ts
{
  code: 'BAD_REQUEST' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND'
      | 'CONFLICT' | 'INTERNAL_SERVER_ERROR' | string,
  message: string,
  fields?: { [name: string]: string[] },   // only on input errors
}
```

Use `isInputError(error)` to distinguish Zod input failures from business errors.

## Decision Matrix — Form vs RPC

| Scenario | Use | Why |
| :--- | :--- | :--- |
| Submit needs to work with JS disabled | `<form action={actions.x} method="POST">` | Browser-native fallback |
| Triggered by a UI event in an island | `await actions.x({...})` | No page navigation |
| Need to redirect after success | Form mode + `Astro.getActionResult` + `Astro.redirect` | Server-driven |
| Multi-step wizard, optimistic UI | RPC from island | Keep state in the client |
| File upload | Form mode + `enctype="multipart/form-data"` | FormData parsing built-in |

## Footguns

❌ **`Astro.redirect` is not available inside an action handler.** Return data, redirect on the page or in middleware:
```ts
handler: async (input, context) => ({ id: created.id });
```
```astro
---
const result = Astro.getActionResult(actions.createProduct);
if (result && !result.error) return Astro.redirect(`/products/${result.data.id}`);
---
```

❌ **Empty form input is `null`, not `""`.** A bare `z.string()` fails validation for blank fields. Use `.nullable()` or `.optional()`.

❌ **Every action is reachable at `/_actions/<name>` without auth.** If the handler doesn't authorize, anyone can call it. Always check `context.cookies` / `context.locals` and throw `ActionError({ code: 'UNAUTHORIZED' })`.

❌ **`<form action={actions.x}>` on a static page** silently 404s in production. Mark the page `prerender = false` (or use `output: 'server'`).

## Best Practices

- **Always validate with Zod**; never trust handler input unchecked.
- **Authorize inside the handler** (or gate in middleware via `getActionContext`).
- **Use `accept: 'form'` for `<form>` flows** and pair with `Astro.getActionResult` + `isInputError`.
- **Throw `ActionError` with a known `code`** rather than returning `{ error: ... }` ad hoc.
- **For form flows that redirect, persist results via session middleware** so the post-redirect page can render the result without "confirm resubmission" warnings.
- **Mark form fields with `transition:persist`** if combined with view transitions, to retain values after errors.

If you need deeper documentation, read <https://docs.astro.build/en/guides/actions/>.
