# Resumability vs Hydration

**Resumability** is Qwik's defining concept. The server renders the page to HTML, serializes all state and event-handler references **into that HTML**, and the browser resumes execution without re-running any component code. There is no hydration pass: components are not re-executed on the client to rebuild state, listeners, or the component tree.

A traditional hydrating framework (React, Angular, Vue) ships and executes every component on the page just to attach listeners and rebuild state. Qwik ships ~1KB of "qwikloader" — a single global event listener that, on first interaction, fetches only the chunk for that one handler.

```html
<!-- What Qwik writes to HTML -->
<button on:click="./chunk-a.js#handler_abc">Click</button>
```

The `$` symbol marks every place where this can happen. `onClick$`, `component$`, `useTask$`, `$(() => ...)` — each is a serialization point: the function gets extracted into its own chunk, replaced with a QRL string (`./chunk.js#symbol`), and only loaded when actually invoked.

## The Serialization Contract

**What gets serialized**: signals, stores, primitive values, `Date`, `URL`, `Map`, `Set`, `Promise`, DOM refs, circular references, function closures (as QRLs).

**What does not**: custom class instances, streams, native objects with private state (e.g. `WebSocket`, `IntersectionObserver`).

**Decision rule**: if a value must survive server → client without re-execution, it must be serializable. Anything non-serializable belongs inside a `$`-wrapped function body (where it is lazy code, not state) or inside a client-only task.

❌ INCORRECT — non-serializable in component state:
```tsx
export const Bad = component$(() => {
  const store = useStore({ socket: new WebSocket('...') }); // serialization error
  return <div />;
});
```

✅ CORRECT — create non-serializables inside a client task:
```tsx
export const Good = component$(() => {
  useVisibleTask$(({ cleanup }) => {
    const socket = new WebSocket('...'); // local to task, never serialized
    cleanup(() => socket.close());
  });
  return <div />;
});
```

✅ CORRECT — use `noSerialize()` if a value must live on a store but cannot be serialized:
```tsx
const store = useStore({ chart: noSerialize<Chart>(undefined) });
useVisibleTask$(() => { store.chart = noSerialize(new Chart(el)); });
```
After resume, `noSerialize`d values are `undefined` on the client — re-initialize them in a client task.

## Footgun: `useVisibleTask$` is the Resumability Escape Hatch

`useVisibleTask$` runs eagerly on the client after render, which downloads code and defeats the lazy model. Reach for it **only** when you genuinely need DOM/browser APIs at mount (third-party libs, IntersectionObserver, etc.).

Prefer `useTask$` (runs server-side or on dependency change) and event handlers (truly lazy) wherever possible. If a Qwik file is full of `useVisibleTask$`, it has been written like a React file. See [tasks.md](tasks.md).

## How This Affects Your Code

- **No `useEffect` mental model.** Qwik does not run components on mount. State and listeners are already wired by the time the browser parses the HTML.
- **No "ready" event to hook into.** If you need to do work on first interaction, do it in the event handler — that's the most resumable place.
- **Serialization happens whether you want it or not.** The optimizer will throw at SSR time if you put something non-serializable on a store, in props, or captured in a `$` closure.

> See also: <https://qwik.dev/docs/concepts/resumable/>
