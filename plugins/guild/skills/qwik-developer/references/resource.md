# Async Resources (`useResource$` + `<Resource>`)

`useResource$` is the right hook for async data that gets shown in JSX. It runs on the server during SSR and streams the resolved value into HTML; on the client it re-runs when tracked dependencies change. Pair it with the `<Resource>` component to render pending / rejected / resolved states.

## Basic Pattern

```tsx
import { component$, useSignal, useResource$, Resource } from '@builder.io/qwik';

export const Products = component$(() => {
  const category = useSignal('plants');

  const products = useResource$<Product[]>(async ({ track, cleanup }) => {
    track(() => category.value);                 // re-runs when category changes
    const ctrl = new AbortController();
    cleanup(() => ctrl.abort());
    const res = await fetch(`/api/p?c=${category.value}`, { signal: ctrl.signal });
    return res.json();
  });

  return (
    <Resource
      value={products}
      onPending={() => <Spinner />}
      onRejected={(err) => <ErrorMessage error={err} />}
      onResolved={(list) => <ProductList items={list} />}
    />
  );
});
```

## Why `useResource$` and Not `useTask$`

| Concern | `useResource$` | `useTask$` |
|---|---|---|
| Streams pending state into HTML during SSR | ✅ | ❌ (blocks SSR until `await` resolves) |
| Renders directly into JSX via `<Resource>` | ✅ | Manual signal management |
| Built-in request cancellation via `cleanup` | Conventional | Conventional |
| Reactivity on tracked deps | ✅ | ✅ |
| Right for in-tree data display | ✅ | Use only for invisible side effects |

## Footgun: `track()` Before `await`

Same rule as `useTask$` — the tracking scope ends at the first `await`. Read all signals you depend on before awaiting anything.

❌ INCORRECT:
```tsx
useResource$(async ({ track }) => {
  await someInit();
  const id = track(() => params.id);   // not tracked
  return fetch(`/x/${id}`).then(r => r.json());
});
```

✅ CORRECT:
```tsx
useResource$(async ({ track }) => {
  const id = track(() => params.id);
  await someInit();
  return fetch(`/x/${id}`).then(r => r.json());
});
```

## Footgun: Always Pass an `AbortController` Signal

Without `cleanup` cancellation, rapid signal changes will fire overlapping `fetch`es. Always wire an `AbortController`:

```tsx
useResource$(async ({ track, cleanup }) => {
  track(() => query.value);
  const ctrl = new AbortController();
  cleanup(() => ctrl.abort());
  const res = await fetch(`/search?q=${query.value}`, { signal: ctrl.signal });
  return res.json();
});
```

## Footgun: Reading the Resource Value Directly

`useResource$` returns a `ResourceReturn`, not the resolved value. Always render via `<Resource>` (or read `.value` and `.loading` carefully). Don't try `products.value` as if it were a signal of the data.

❌ INCORRECT:
```tsx
return <ul>{products.value.map(...)}</ul>;
```

✅ CORRECT:
```tsx
return <Resource value={products} onResolved={(list) => <ul>{list.map(...)}</ul>} />;
```

## Astro+Qwik Note

Inside an Astro+Qwik project, prefer fetching data **in Astro frontmatter** and passing it into the Qwik island as props for the initial render. Use `useResource$` only for client-driven re-fetches (search, filters, pagination) where the user changes a signal. See [astro-integration.md](astro-integration.md).

> See also: <https://qwik.dev/docs/core/tasks/#useresource>
