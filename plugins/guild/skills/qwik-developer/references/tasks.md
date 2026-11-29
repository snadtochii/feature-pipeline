# Tasks (`useTask$` and `useVisibleTask$`)

Two hooks for side effects with very different runtime guarantees. **Pick the most resumable option that still works.** For async data fetching shown in JSX, see [resource.md](resource.md) instead.

## `useTask$` — Server-Safe, Dependency-Tracked

`useTask$` runs **on the server during SSR** and **on the client when tracked dependencies change**. It does not run again on simple resume — only when one of the values it tracks actually changes.

```tsx
import { component$, useSignal, useTask$ } from '@builder.io/qwik';
import { isServer } from '@builder.io/qwik';

export const Search = component$(() => {
  const query = useSignal('');
  const debounced = useSignal('');

  useTask$(({ track, cleanup }) => {
    const v = track(() => query.value);
    if (isServer) return;                    // skip browser-only effects on the server
    const id = setTimeout(() => (debounced.value = v), 300);
    cleanup(() => clearTimeout(id));
  });

  return <input bind:value={query} />;
});
```

## `useVisibleTask$` — Eager, Client-Only, Last Resort

`useVisibleTask$` runs **on the client after the component is first visible**. It downloads JS eagerly and partially defeats resumability — Qwik's whole point. **Use only when you genuinely need DOM access at mount.**

```tsx
useVisibleTask$(({ cleanup }) => {
  const id = setInterval(tick, 1000);
  cleanup(() => clearInterval(id));
});
```

## Decision Rule

| Need | Use |
|---|---|
| Async data fetch shown in JSX | `useResource$` + `<Resource>` (streams during SSR) |
| One-shot init or sync-with-signal that's safe on the server | `useTask$` |
| State-derived effect that should also run on first render | `useTask$` + `track` |
| Browser-only API (`window`, `setInterval`, third-party DOM lib) | `useTask$` with `if (isServer) return;` first; only `useVisibleTask$` if you genuinely need post-mount client execution |
| Reaction to user input | An event handler — most resumable, no JS until interaction |
| Listen to an event from `window`/`document`/host | `useOnWindow` / `useOnDocument` / `useOn` — see [events.md](events.md) |

## Footgun: `useVisibleTask$` Is a Code Smell

```tsx
// ❌ INCORRECT — eagerly downloads JS just to set a flag
useVisibleTask$(() => { ready.value = true; });

// ✅ CORRECT — same effect with no eager client code
useTask$(() => {
  if (isServer) return;
  ready.value = true;
});

// ✅ CORRECT — for genuinely interactive needs, use an event
<div onClick$={() => doThing()} />
```

If you genuinely need it (third-party DOM library, IntersectionObserver), suppress the lint with:
```tsx
// eslint-disable-next-line qwik/no-use-visible-task
useVisibleTask$(() => { /* DOM init */ });
```
That comment is your signal that you've considered alternatives. See [eslint.md](eslint.md).

## Footgun: `track()` Is Lost After `await`

Subscriptions are only registered during the **synchronous prefix** of the callback. Once you `await`, you are no longer inside the tracking scope.

❌ INCORRECT — tracking dropped before signal is read:
```tsx
useTask$(async ({ track }) => {
  await fetch('/warmup');
  const v = track(() => query.value);   // not tracked!
});
```

✅ CORRECT — track first, then await:
```tsx
useTask$(async ({ track }) => {
  const v = track(() => query.value);
  await fetch(`/q?v=${v}`);
});
```

## Footgun: Long Work Inside `useTask$` Blocks SSR

A long `await` inside `useTask$` delays the SSR HTML response. Use `useResource$` for anything that should stream — `<Resource>` renders the pending state into HTML and resolves on the client without blocking.

## Footgun: Conditional Hooks

Hooks must always run unconditionally. Put the condition **inside** the task body.

❌ INCORRECT:
```tsx
if (props.enabled) useTask$(() => doThing());
```

✅ CORRECT:
```tsx
useTask$(() => {
  if (!props.enabled) return;
  doThing();
});
```

> See also: <https://qwik.dev/docs/core/tasks/>
