# Reactivity Model

Qwik's reactivity is **fine-grained and proxy-based**. State is created with `useSignal()` (single value) or `useStore()` (object proxy). Reads inside a render or task subscribe that render/task to the value. Writes notify only those subscribers.

```tsx
export const Counter = component$(() => {
  const count = useSignal(0);
  const user = useStore({ name: 'Ana', visible: true });

  return (
    <>
      <button onClick$={() => count.value++}>{count.value}</button>
      {user.visible && <p>{user.name}</p>}
    </>
  );
});
```

Reading `signal.value` or `store.prop` during render registers a subscription. The subscription graph is **serialized into HTML**, so the client knows which DOM node depends on which signal without re-running the component on load.

## What Triggers What

- Mutating a signal/store property re-runs only the render scopes that read that exact property.
- Updates are batched and flushed on the next `requestAnimationFrame`.
- Components render **out of order**: a parent re-rendering does not re-render children unless their props changed. A child re-rendering does not touch the parent.
- **Branches matter**: if a component's current render didn't read `store.x`, mutating `store.x` doesn't re-render it, even if a previous render did read it.

## `useStore` Wraps Deeply

`useStore` returns a deep proxy. Object identity is broken on assignment — `store.user = u; store.user === u` is `false`.

❌ INCORRECT — assuming reference equality:
```tsx
const store = useStore({ user: null as User | null });
const u = { name: 'A' };
store.user = u;
console.log(store.user === u); // false — store.user is a proxy
```

✅ CORRECT — treat assigned objects as opaque after assignment, or pass `{ deep: false }` if you need shallow proxying for reference equality.

## Footgun: Destructuring Loses Reactivity

A signal's `.value` and a store's properties must be read **through the proxy each time**. Destructuring captures the value at that moment; subsequent updates won't propagate.

❌ INCORRECT:
```tsx
const { name } = user;            // snapshot, won't update
return <p>{name}</p>;
```

✅ CORRECT:
```tsx
return <p>{user.name}</p>;        // proxy read, subscribes to .name
```

## Footgun: Derived Values Must Be `useComputed$`

A `const x = signal.value * 2` at the top of `component$` is computed once per render. Worse, reading `signal.value` in the component body subscribes the **whole component** to that signal, forcing a full re-execution on every change.

❌ INCORRECT — stale and over-subscribed:
```tsx
const double = count.value * 2;   // computed once; entire component re-runs when count changes
return <p>{double}</p>;
```

✅ CORRECT — narrow subscription, automatic updates:
```tsx
const double = useComputed$(() => count.value * 2);
return <p>{double.value}</p>;
```

✅ ALSO CORRECT — inline the expression in JSX so only that text node re-renders:
```tsx
return <p>{count.value * 2}</p>;
```

## Footgun: Mutating a Signal-Held Array

`useSignal<T[]>([])` holds a reference; pushing into the array mutates in place but does not always notify subscribers reliably. Use `useStore` for arrays/objects you intend to mutate.

❌ INCORRECT:
```tsx
const items = useSignal<string[]>([]);
items.value.push('x');
```

✅ CORRECT:
```tsx
const items = useStore<{ list: string[] }>({ list: [] });
items.list.push('x');
```

✅ ALSO CORRECT — replace the array via `.value`:
```tsx
const items = useSignal<string[]>([]);
items.value = [...items.value, 'x'];
```

> See also: <https://qwik.dev/docs/concepts/reactivity/>
