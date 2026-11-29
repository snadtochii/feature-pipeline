# Mental Model: Think Qwik

If you come from React, Angular, or Vue, the following habits will produce broken or slow Qwik code. Unlearn them.

| Old habit | Why it breaks Qwik | Do instead |
|---|---|---|
| `useEffect` / `ngOnInit` for setup | Implies hydration; Qwik avoids it | Server work in `useTask$`; DOM work in `useVisibleTask$` only when unavoidable |
| Top-level `import { Heavy } from '...'` for interactive-only code | Pulled into the parent chunk regardless of use | Trust `component$` boundaries — children are auto-split. Use dynamic `import()` inside an event handler for genuinely heavy on-demand work |
| Defining a handler as a plain `() => {}` and passing it via props | Not a QRL; optimizer errors | Wrap with `$()` or inline as `onEvent$={...}` |
| Destructuring signals/stores | Loses reactivity | Read `.value` / `.prop` directly in JSX |
| Computing derived values in the component body | Computed once, stale forever; over-subscribes | Inline in JSX or `useComputed$` |
| `useState` + `useEffect` to sync to localStorage / propagate state | Effects shouldn't propagate state | `useTask$({ track })` for sync to external systems; `useComputed$` for derivation |
| Class instances on state | Not serializable | Plain objects, or construct inside `useVisibleTask$` |
| Worrying about code-splitting | Already done by `$` | Just write components |
| `className`, `htmlFor`, `onChange` | React aliases — not HTML | `class`, `for`, `onInput$` |
| `addEventListener` inside `useVisibleTask$` | Eagerly downloads JS | `useOn`, `useOnWindow`, `useOnDocument` |
| `window.location` to read URL | Forces hydration | `useLocation()` (works on the server) |

## The Core Rule

Every place where the code "transitions" — server-to-client, render-to-event, parent-to-child render — is a `$` boundary, which is a chunk boundary, which is a serialization boundary. If you're tempted to write something that doesn't fit those boundaries, you're writing the framework against its grain.

## What a Working File Looks Like

```tsx
import { component$, useSignal, useStore, useComputed$ } from '@builder.io/qwik';

export default component$(() => {
  const count = useSignal(0);
  const items = useStore<{ list: string[] }>({ list: [] });
  const label = useComputed$(() => `${count.value} (${items.list.length})`);

  return (
    <section>
      <h2>{label.value}</h2>
      <button onClick$={() => count.value++}>Inc</button>
      <button onClick$={() => items.list.push(`#${count.value}`)}>Add</button>
      <ul>
        {items.list.map((s) => <li key={s}>{s}</li>)}
      </ul>
    </section>
  );
});
```

A working file has:

- A single `component$(() => { ... })` at the top, default-exported or named-exported.
- One or two `useSignal` / `useStore` calls.
- JSX that reads `.value` / `.prop` directly (no destructuring, no extracted derived consts).
- Event handlers as inline `onEvent$={...}` or named `$(() => ...)`.
- At most one `useTask$` for cross-signal sync.
- **Zero** `useVisibleTask$` unless DOM access at mount is genuinely required.

Anything more — multiple `useVisibleTask$`s, manual `addEventListener`, plain handlers passed around, derived state computed in the body — is a smell. Treat each one as a code-review question: "is there a more resumable way?"

> See also: <https://qwik.dev/docs/concepts/think-qwik/>
