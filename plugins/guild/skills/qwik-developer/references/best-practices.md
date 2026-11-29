# Best Practices

The Qwik best-practices guide is built around one principle: **defer work to the moment it's needed**. Every "don't" below is a way the optimizer's lazy-loading is being defeated.

## 1. Inline Expressions in JSX

Pre-computing in the function body forces the entire component to re-execute on every dependency change. Inlining lets the optimizer split updates per-expression.

❌ INCORRECT:
```tsx
export default component$(() => {
  const signal = useSignal(0);
  const label = signal.value > 0 ? 'positive' : 'non-positive';
  return <div>{label} — {signal.value}</div>;
});
```

✅ CORRECT:
```tsx
export default component$(() => {
  const signal = useSignal(0);
  return (
    <div>
      {signal.value > 0 ? 'positive' : 'non-positive'} — {signal.value}
    </div>
  );
});
```

## 2. Derived Values Go in `useComputed$`

Reading `signal.value` in the component body subscribes the **whole component**. Reading inside `useComputed$` subscribes only that computed.

❌ INCORRECT:
```tsx
const count = useSignal(1);
const doubled = count.value * 2;       // forces full component re-execution
return <div>{doubled}</div>;
```

✅ CORRECT:
```tsx
const count = useSignal(1);
const doubled = useComputed$(() => count.value * 2);
return <div>{doubled.value}</div>;
```

## 3. `useVisibleTask$` Is the Last Resort

`useVisibleTask$` is **eager** — it runs on hydration, downloads JS, and blocks the main thread. Almost always there's a better hook.

| Want to... | Use |
|---|---|
| React to signal change (server + client) | `useTask$` |
| Listen to a DOM event on the host | `useOn` |
| Listen to a `window` event | `useOnWindow` |
| Listen to a `document` event | `useOnDocument` |
| Read a value computed from signals | `useComputed$` |
| Run code that **must** touch DOM after paint | `useVisibleTask$` (last resort) |

If you genuinely need `useVisibleTask$`, suppress the lint with `// eslint-disable-next-line qwik/no-use-visible-task` — that comment is your signal that you've considered alternatives.

## 4. `useOn*` Instead of `addEventListener` in `useVisibleTask$`

❌ INCORRECT — eager listener registration:
```tsx
useVisibleTask$(({ cleanup }) => {
  const fn = (e: Event) => console.log((e as MouseEvent).x);
  document.addEventListener('mousemove', fn);
  cleanup(() => document.removeEventListener('mousemove', fn));
});
```

✅ CORRECT — declarative, lazy:
```tsx
useOnDocument('mousemove', $((e) => console.log((e as MouseEvent).x)));
```

The `useOn*` form lets Qwik skip downloading the handler until the event actually fires.

## 5. `useLocation()` Instead of `window.location`

`useLocation()` works on the server (no client JS); `window.location` forces hydration to read it.

❌ INCORRECT:
```tsx
useVisibleTask$(() => {
  if (window.location.href.includes('foo')) { /* ... */ }
});
```

✅ CORRECT:
```tsx
const loc = useLocation();
if (loc.url.href.includes('foo')) { /* runs on server */ }
```

## 6. `useOn*` Captures Decide Whether Core Loads

Closures over signals/refs force the framework core to load when the event fires. Closures over module-level constants don't. Useful for keeping bundles small.

```tsx
import { libId } from 'lib';
const GLOBAL = 'g';

const C = component$(() => {
  const ref = useSignal();
  useOnDocument('qidle', $(() => console.log(ref)));     // loads core
  useOnDocument('qidle', $(() => console.log(GLOBAL)));  // does NOT load core
  useOnDocument('qidle', $(() => console.log(libId)));   // does NOT load core
  useOnDocument('qidle', $(() => console.log('lit')));   // does NOT load core
});
```

## Cheat Sheet

1. **Inline JSX expressions** — never extract derived values into local consts.
2. **`useComputed$` for derived values** — never `const x = signal.value * 2` in the component body.
3. **Avoid `useVisibleTask$`** — prefer `useTask$` / `useOn*`.
4. **Listen via `useOn*`**, not `addEventListener` inside `useVisibleTask$`.
5. **`useLocation()`**, not `window.location`.
6. **`?inline` for `useStyles$`** — without it, CSS imports as a URL.
7. **No dynamic interpolation in `useStyles$`** — use CSS variables in `style={{...}}`.
8. **Always provide a stable `key`** in `.map()`; index only for append-only lists.
9. **`global.css` for resets only** — per-component CSS belongs in `useStyles$`/`useStylesScoped$`/`*.module.css`.
10. **Components live in `src/components/`, pages in `src/routes/`** — putting a UI component under `routes/` accidentally creates a URL.

> See also: <https://qwik.dev/docs/guides/best-practices/>
