# Events

Every JSX handler ending in `$` is a separate lazy chunk. Qwik downloads it only when the event fires — that is the resumability payoff. Custom callback props follow the same rule.

## Inline and Extracted Handlers

```tsx
import { component$, $, useSignal } from '@builder.io/qwik';

export const Counter = component$(() => {
  const count = useSignal(0);

  // Inline — $ on the prop makes the closure a QRL automatically
  return <button onClick$={() => count.value++}>{count.value}</button>;
});
```

Extracted handlers must be wrapped in `$()` to become QRLs:
```tsx
export const Counter = component$(() => {
  const count = useSignal(0);
  const inc = $(() => count.value++);
  const dec = $(() => count.value--);
  return (
    <>
      <button onClick$={inc}>+</button>
      <button onClick$={dec}>-</button>
    </>
  );
});
```

## Callback Props

Custom event-style callbacks must:
1. Be **typed as `QRL<...>`** (or the alias `PropFunction<...>`).
2. **End with `$`** in the prop name.

```tsx
import { component$, $, type QRL, Slot } from '@builder.io/qwik';

type ButtonProps = { onPress$: QRL<(id: string) => void> };

export const Button = component$<ButtonProps>(({ onPress$ }) => {
  const handle = $((e: MouseEvent, el: HTMLButtonElement) => onPress$(el.id));
  return <button onClick$={handle}><Slot /></button>;
});

// Usage
<Button onPress$={(id) => console.log('pressed', id)}>Go</Button>;
```

## Decision Rule

| Pattern | Use |
|---|---|
| Inline handler | `onClick$={() => …}` |
| Reused handler in same component | `const fn = $(() => …)` then `onClick$={fn}` |
| Callback prop on a component | Type as `QRL<…>` (or `PropFunction<…>`); name with trailing `$` |
| Stop propagation / prevent default | Declarative attrs: `preventdefault:click`, `stoppropagation:click` |
| `window` / `document` listener | `<div window:onScroll$={…} />` JSX, or `useOnWindow('scroll', $(…))` |
| Listener on the host element | `useOn('click', $(…))` |
| Synchronous browser event needed (e.g. `dragstart`) | `useVisibleTask$` + native `addEventListener` (last resort) |

## Declarative Event Modifiers

Calling `event.preventDefault()` inside an async handler is too late — Qwik handlers run after the event is dispatched. Use the declarative attribute instead.

❌ INCORRECT:
```tsx
<a href="/x" onClick$={(e) => e.preventDefault()}>…</a>
```

✅ CORRECT:
```tsx
<a href="/x" preventdefault:click onClick$={() => navigate()}>…</a>
```

Same for `stoppropagation:<event>`.

## `event.currentTarget` Is Null After `await`

Inside an async handler, `event.currentTarget` is `null` after the first `await`. Use the **second handler argument** instead:

```tsx
<button onClick$={(event, currentTarget) => {
  // currentTarget is the typed element, even after await
  fetch(`/x?id=${currentTarget.dataset.id}`);
}}>x</button>
```

## Footgun: Handler Must Be a QRL

Plain function references cannot cross the lazy boundary.

❌ INCORRECT:
```tsx
const handle = () => count.value++;
return <button onClick$={handle}>+</button>;  // optimizer error
```

✅ CORRECT:
```tsx
const handle = $(() => count.value++);
return <button onClick$={handle}>+</button>;
```

## Footgun: `useOn*` vs `addEventListener`

Prefer `useOn`/`useOnWindow`/`useOnDocument` over registering listeners inside `useVisibleTask$`. The `useOn*` form is declarative and lets Qwik defer downloading the handler until the event actually fires; the `useVisibleTask$` form forces eager hydration.

❌ INCORRECT — eager listener:
```tsx
useVisibleTask$(({ cleanup }) => {
  const fn = (e: Event) => console.log((e as MouseEvent).x);
  document.addEventListener('mousemove', fn);
  cleanup(() => document.removeEventListener('mousemove', fn));
});
```

✅ CORRECT — lazy, declarative:
```tsx
useOnDocument('mousemove', $((e) => console.log((e as MouseEvent).x)));
```

## Footgun: Closing Over Non-Serializable Values

A handler runs on the client after the chunk loads, so any captured value must be reachable from the new chunk and serializable. Capture only IDs/primitives or wrap things in `noSerialize()` on a store.

> See also: <https://qwik.dev/docs/core/events/>
