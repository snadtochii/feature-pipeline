# Lazy Boundaries (the `$` suffix)

The `$` suffix is not just convention — it is a compile-time directive to the **Qwik Optimizer**. The Optimizer extracts every `$`-wrapped function into a top-level export in a separate chunk and rewrites the call site as a QRL reference (a string of the form `./chunk.js#symbol`).

```tsx
// What you write
export const Counter = component$(() => {
  const count = useSignal(0);
  return <button onClick$={() => count.value++}>{count.value}</button>;
});

// What the Optimizer produces (conceptually)
// chunk-a.js: export const Counter_render = () => { ... }
// chunk-b.js: export const onClick_xyz = () => { count.value++ }
// HTML:      <button on:click="./chunk-b.js#onClick_xyz">0</button>
```

The handler chunk is not fetched until the user clicks. **This is the entire bundling strategy.** There is no manual `React.lazy` / dynamic-import equivalent for normal interactivity, because every `$` already is one.

## Where `$` Appears

| Form | Meaning |
|---|---|
| `component$(() => { ... })` | Component is a chunk |
| `onClick$={() => ...}` | Event handler is a chunk |
| `$(() => { ... })` | Manually wrap a function as a QRL |
| `useTask$`, `useVisibleTask$`, `useResource$`, `useComputed$` | Hook callbacks are chunks |
| `onPress$: QRL<...>` (in props) | Callback prop is a QRL |

## Capture Rules for `$`-Wrapped Closures

A `$` function is extracted to a separate file, so anything it references must be reachable from that file. The Optimizer enforces this:

| Reference type | Allowed inside `$`? | How |
|---|---|---|
| Top-level imports from the same module | Yes | Re-imported in the new chunk |
| Local lexical variables | Yes, but **must be serializable** | Captured via the QRL's lexical scope |
| Signals, stores, `props` | Yes | Serialized like any state |
| Mutable local `let` updated from outside | No | Use a signal/store instead |
| Non-serializable values (class instances, closures over DOM nodes) | No | Move construction into the `$` body |

## Footgun: Plain Handlers Cannot Cross the Boundary

Handlers defined outside a `$` boundary cannot be passed as event listeners or callback props. The optimizer needs every handler to either be inline (`onClick$={() => ...}`) or already be a QRL (a `$()`-wrapped function or a `PropFunction<>`/`QRL<>` from props).

❌ INCORRECT — plain function passed as a handler:
```tsx
export const Bad = component$(() => {
  const handler = () => console.log('hi'); // not a $ function
  return <button onClick$={handler}>x</button>; // optimizer error
});
```

✅ CORRECT — wrap with `$()` so it becomes its own chunk:
```tsx
export const Good = component$(() => {
  const handler = $(() => console.log('hi'));
  return <button onClick$={handler}>x</button>;
});
```

✅ CORRECT — or inline it:
```tsx
return <button onClick$={() => console.log('hi')}>x</button>;
```

## Footgun: Capturing Non-Serializable Values

If a `$` closure references a value that cannot be serialized (a class instance, a closure over a DOM node, an active stream), the build fails. Either construct the value inside the closure, or wrap it with `noSerialize()` and accept that it will be `undefined` on the client until re-initialized.

❌ INCORRECT:
```tsx
const formatter = new Intl.NumberFormat('en'); // class instance at module top level — fine
component$(() => {
  const date = new Date();          // class instance in component body
  const fn = $(() => date.toISOString()); // captures non-serializable
});
```

✅ CORRECT — top-level imports/constants are fine; component-local non-serializables go inside the `$`:
```tsx
component$(() => {
  const fn = $(() => new Date().toISOString()); // constructed inside the chunk
});
```

> See also: <https://qwik.dev/docs/concepts/progressive/>
