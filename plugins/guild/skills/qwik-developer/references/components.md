# Components

A Qwik component is a function wrapped in `component$()`. The `$` matters: it tells the Optimizer the function is a chunk boundary, so the component itself is lazy-loaded.

## Component Definition

```tsx
import { component$, useSignal } from '@builder.io/qwik';

export const Counter = component$<{ step: number; label?: string }>(({ step, label = 'Count' }) => {
  const count = useSignal(0);
  return (
    <button onClick$={() => (count.value += step)}>
      {label}: {count.value}
    </button>
  );
});
```

- The wrapper is `component$(...)` — never `component(...)`.
- Props are typed via the generic: `component$<MyProps>((props) => ...)`.
- Default exports are common but not required; export style matches the rest of the codebase.

## Props Typing

```tsx
import type { QRL, Signal } from '@builder.io/qwik';

type Props = {
  // Plain serializable values
  title: string;
  count: number;

  // Pass a signal so the child stays subscribed to live updates
  selected: Signal<string>;

  // Callback prop (must end in $ and be typed as QRL<...>)
  onSelect$: QRL<(id: string) => void>;
};

export const Item = component$<Props>(({ title, count, selected, onSelect$ }) => (
  <button onClick$={() => onSelect$(title)} class={selected.value === title ? 'on' : ''}>
    {title} ({count})
  </button>
));
```

## File Conventions

| Pattern | Where |
|---|---|
| One component per folder, plus `index.ts` barrel | `src/components/<name>/<name>.tsx` |
| Co-locate styles | `src/components/<name>/<name>.module.css` (or `?inline` import) |
| Page (Qwik City only) | `src/routes/<path>/index.tsx` |
| **Never** put reusable components under `src/routes/` — that creates a URL | — |

Scaffold via the CLI:
```bash
npm run qwik new Button             # → src/components/Button/Button.tsx
npm run qwik new --barrel Card      # → src/components/Card/index.tsx
npm run qwik new /contact           # → src/routes/contact/index.tsx (Qwik City only)
```

## Children Re-Render Only When Props Change

Qwik tracks props at the JSX boundary. Pass primitives or signals; the child won't re-execute unless those values change. **No `memo` / `OnPush` is needed** — it's automatic.

```tsx
// Parent re-renders when count changes, but Heavy only re-renders if `id` changes.
return (
  <>
    {count.value}
    <Heavy id={someStableId} />
  </>
);
```

## Footgun: The `$` Is Not Optional

❌ INCORRECT — plain function:
```tsx
export const Counter = (() => {           // missing component$
  const c = useSignal(0);                 // throws: use* outside component$
  return <button>{c.value}</button>;
});
```

✅ CORRECT:
```tsx
export const Counter = component$(() => {
  const c = useSignal(0);
  return <button>{c.value}</button>;
});
```

## Footgun: Mutating Props

Props are read-only. Treat them as inputs from the parent. To "edit" data, accept a `Signal<T>` or a callback `QRL<...>` and call it.

❌ INCORRECT:
```tsx
component$<{ value: string }>(({ value }) => {
  value = value.toUpperCase(); // does nothing useful; props are not reactive sinks
  return <p>{value}</p>;
});
```

✅ CORRECT:
```tsx
component$<{ value: Signal<string> }>(({ value }) => (
  <input bind:value={value} />
));
```

## See Also

- [rendering.md](rendering.md) — JSX rules, conditionals, lists
- [events.md](events.md) — `onClick$`, `QRL`, callback props
- [slots.md](slots.md) — content projection
- [project-structure.md](project-structure.md) — where components live
