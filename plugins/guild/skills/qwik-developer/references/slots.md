# Slots

Slots are Qwik's content-projection primitive. Unlike React's `children` (a JS value passed in), slot content stays in the **parent's scope** and is projected into the child's DOM lazily — which is what makes it resumable.

## Basic Usage

```tsx
import { component$, Slot } from '@builder.io/qwik';

export const Card = component$(() => (
  <div class="card">
    <header><Slot name="header" /></header>
    <div class="body"><Slot /></div>     {/* default slot */}
    <footer><Slot name="footer" /></footer>
  </div>
));

// Parent
<Card>
  <h2 q:slot="header">Title</h2>
  <p>Body goes into the default slot.</p>
  <small q:slot="footer">© 2026</small>
</Card>
```

## Decision Rule

| Need | Use |
|---|---|
| Single content area | Default `<Slot />` |
| Multiple regions (header/body/footer) | Named slots + matching `q:slot="…"` on direct children |
| Conditional region | Render `<Slot name="x" />` unconditionally; let the parent omit content |
| Need to read or transform child content | You can't — pass data as props or accept a `QRL` that returns JSX |

## Footgun: Conditional `<Slot />` Thrashes Projection

Wrapping `<Slot />` in a conditional inside the child rebuilds the projection on every state change.

❌ INCORRECT:
```tsx
{open.value && <Slot name="panel" />}
```

✅ CORRECT — render the slot unconditionally and gate visibility:
```tsx
<div hidden={!open.value}><Slot name="panel" /></div>
```

## Footgun: `q:slot` Typos Fail Silently

Mismatched names fall through to the default slot or vanish into a hidden `<q:template>`. The compiler does not warn.

❌ INCORRECT — child declares `"header"`, parent uses `"head"`:
```tsx
// Card.tsx
<Slot name="header" />
// usage
<h2 q:slot="head">…</h2>          {/* never appears in the header */}
```

✅ CORRECT — exact match:
```tsx
<h2 q:slot="header">…</h2>
```

## Footgun: `q:slot` Must Sit on a Direct Child

`q:slot` works only on **direct** children of the slotted component, not on nested descendants.

❌ INCORRECT:
```tsx
<Card>
  <div>
    <h2 q:slot="header">…</h2>     {/* nested — ignored */}
  </div>
</Card>
```

✅ CORRECT:
```tsx
<Card>
  <h2 q:slot="header">…</h2>
</Card>
```

## Footgun: `<Slot />` Only Works Inside `component$`

Inline / non-`component$` functions cannot use `<Slot />`. If you need projection, wrap the function in `component$`.

## Slot Content Lives in the Parent's Scope

A handler defined in the parent that's projected into a child still runs in the parent's reactive context. This is what makes Qwik's resumability work for projection — the child does not need to re-execute to render the projected content.

```tsx
// Parent
const count = useSignal(0);
return (
  <Card>
    <button q:slot="header" onClick$={() => count.value++}>{count.value}</button>
  </Card>
);
```

The button's handler captures the parent's `count` signal — Qwik handles serialization of this cross-component capture transparently.

> See also: <https://qwik.dev/docs/core/slots/>
