# State

Qwik state is reactive only when read/written through Qwik's proxy primitives. Reads are tracked automatically inside templates, tasks, and computed values.

## `useSignal`, `useStore`, `useComputed$`

```tsx
import { component$, useSignal, useStore, useComputed$ } from '@builder.io/qwik';

export default component$(() => {
  const count = useSignal(0);                                       // single value
  const user  = useStore({ name: 'Ada', tags: ['qwik'] });          // deep-reactive object
  const label = useComputed$(() => `${user.name}: ${count.value}`); // sync derived value

  return (
    <button onClick$={() => { count.value++; user.tags.push('!'); }}>
      {label.value}
    </button>
  );
});
```

## Decision Rule

| Need | Use | Notes |
|---|---|---|
| Single primitive / single object reference | `useSignal(v)` | Read/write via `.value` |
| Object or array with deep nested mutation | `useStore(obj)` | Proxy applied recursively; pass `{ deep: false }` for shallow |
| Synchronous derived value from other signals | `useComputed$(() => …)` | Memoised; returns `.value` |
| Async derived value (fetch, await) | `useResource$` | `useComputed$` is sync-only — see [resource.md](resource.md) |
| Class instance / `Date` / `Map` / function on a store | Wrap in `noSerialize()` | Becomes `undefined` after resume — re-init in a client task |

## Exposing Read-Only State

When exposing state from a context provider or a parent, pass the signal directly so children stay subscribed. To prevent external mutation, accept a callback `QRL<...>` for changes instead of exposing `.set` on the consumer side.

```tsx
const _count = useSignal(0);
const inc = $(() => _count.value++);
useContextProvider(CounterCtx, { count: _count, inc });
```

Children read `count.value` and call `inc()` — they cannot reassign `count.value` on the producer (well, they technically can, but the type signature signals intent).

## Footgun: Destructuring a Store Loses Reactivity

The proxy lives on the parent reference. Destructuring captures a value snapshot.

❌ INCORRECT:
```tsx
const { count } = useStore({ count: 0 });
count++;                              // detached number, no reactivity
```

✅ CORRECT:
```tsx
const state = useStore({ count: 0 });
state.count++;
```

## Footgun: `useSignal` for Arrays You Mutate

`useSignal<T[]>([])` holds a reference; in-place mutations (`push`, `splice`) do not always notify subscribers reliably. Use `useStore` for arrays you intend to mutate.

❌ INCORRECT:
```tsx
const items = useSignal<string[]>([]);
items.value.push('x');                // unreliable
```

✅ CORRECT — store with a list field:
```tsx
const items = useStore<{ list: string[] }>({ list: [] });
items.list.push('x');
```

✅ ALSO CORRECT — replace the whole array:
```tsx
items.value = [...items.value, 'x'];
```

## Footgun: `useComputed$` Cannot Be Async

```tsx
// ❌ INCORRECT
const data = useComputed$(async () => fetch('/api').then(r => r.json()));

// ✅ CORRECT — use useResource$
const data = useResource$(async ({ track }) => {
  track(() => id.value);
  return (await fetch(`/api/${id.value}`)).json();
});
```

## Footgun: Non-Serializable Values on a Store

Class instances, streams, and DOM nodes cannot be serialized. Either wrap with `noSerialize()` (and accept that they will be `undefined` after resume) or construct them in a client task.

❌ INCORRECT:
```tsx
const store = useStore({ chart: new Chart(canvas) }); // serialization error
```

✅ CORRECT:
```tsx
const store = useStore({ chart: noSerialize<Chart>(undefined) });
useVisibleTask$(() => {
  store.chart = noSerialize(new Chart(canvas));
});
```

## Footgun: Passing Whole Signal vs `.value`

Passing the whole signal as a prop creates a subscription in the child — useful when the child needs live updates. Passing `.value` passes a snapshot — useful when the child only renders once with that value and you want a re-render only when the parent decides.

```tsx
<Child total={total} />          // Child subscribes to total
<Child total={total.value} />    // Child gets a number snapshot
```

> See also: <https://qwik.dev/docs/core/state/>
