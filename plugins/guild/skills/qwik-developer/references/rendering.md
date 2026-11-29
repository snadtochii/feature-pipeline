# Rendering (JSX in Qwik)

Qwik uses JSX but is **not React**: there is no virtual DOM, rendering is async, and reactivity is fine-grained at the signal level. There are **no template directives** (`@if`, `*ngIf`, `v-if`); all control flow is plain JSX expressions. Components are declared with `component$(...)` and event handlers must end with `$`.

```tsx
import { component$, useSignal } from '@builder.io/qwik';

export const Counter = component$<{ step: number }>((props) => {
  const count = useSignal(0);
  return (
    <button onClick$={() => (count.value += props.step)}>
      Count: {count.value}
    </button>
  );
});
```

## HTML Attribute Differences from React

| React | Qwik | Notes |
|---|---|---|
| `className` | `class` | Accepts string, array, or object |
| `htmlFor` | `for` | |
| `onChange` | `onInput$` | The "input changed" event in Qwik is `onInput$` |
| `onClick` | `onClick$` | All event handlers need the `$` suffix |
| `style={{ marginTop: 4 }}` | `style={{ marginTop: 4 }}` | Supported, plus CSS variables: `style={{ '--brand': 'red' }}` |

`class` accepts multiple shapes natively (no `clsx`/`classnames` needed):
```tsx
<div class={['card', { active: open.value }, props.extra]} />
```

## Conditional Rendering

JSX expressions only — no template syntax. Pick the smallest expression that works.

```tsx
{show.value ? <Visible /> : <Hidden />}        {/* ternary */}
{show.value && <Optional />}                    {/* short-circuit */}
{count.value > 0 ? 'Positive' : 'Zero or less'} {/* inline string */}
```

For early returns, use plain `if`:
```tsx
export const Card = component$<{ data?: Data }>((props) => {
  if (!props.data) return <Empty />;
  return <Real data={props.data} />;
});
```

## List Rendering — `key` is Required

```tsx
{items.value.map((item) => (
  <li key={item.id}>{item.name}</li>
))}
```

❌ INCORRECT — array index as key when items can be reordered or inserted:
```tsx
{items.value.map((item, i) => <li key={i}>{item.name}</li>)}
```

✅ CORRECT — stable unique id from the data:
```tsx
{items.value.map((item) => <li key={item.id}>{item.name}</li>)}
```

Index as key is acceptable only when the list is append-only and items never change identity.

## Two-Way Binding

```tsx
const name = useSignal('');
const agreed = useSignal(false);

<input type="text" bind:value={name} />
<input type="checkbox" bind:checked={agreed} />
```

For numeric inputs there is no `bind:valueAsNumber` — bind manually:
```tsx
<input
  type="number"
  value={count.value}
  onInput$={(_, el) => (count.value = el.valueAsNumber)}
/>
```

## Raw HTML — Sanitize First

Qwik supports a raw-HTML escape hatch (the prop takes a plain string, **not** React's `{ __html: ... }` shape). **Treat this as the dangerous primitive it is.** Only render strings that have been passed through an HTML sanitizer such as DOMPurify, `sanitize-html`, or output from a CMS that already sanitizes server-side. Raw user input must never reach this prop.

```tsx
import DOMPurify from 'isomorphic-dompurify';

// untrusted is e.g. user-submitted markdown that has been rendered to HTML
const safe = DOMPurify.sanitize(untrusted);

return <div dangerouslySetInnerHTML={safe} />;
```

If the content can be expressed as plain text or as JSX, do that instead — plain Qwik JSX is auto-escaped and inherently safe. Reach for the raw-HTML prop only when you genuinely need rich HTML you don't control directly (rendered Markdown, sanitized CMS output, etc.).

## Footgun: Inline Expressions, Don't Pre-Compute

Pre-computing in the function body forces the entire component to re-execute on every dependency change. Inlining lets the optimizer split updates per-expression. (See [best-practices.md](best-practices.md) for the full rationale.)

❌ INCORRECT:
```tsx
const label = signal.value > 0 ? 'positive' : 'non-positive';
return <div>{label} — {signal.value}</div>;
```

✅ CORRECT:
```tsx
return <div>{signal.value > 0 ? 'positive' : 'non-positive'} — {signal.value}</div>;
```

## Footgun: Inline `<style>` Tags in JSX

Inline `<style>` elements in JSX double-load on hydration (SSR + re-render both inline). Use `useStyles$`, `useStylesScoped$`, or CSS Modules instead. See [styling.md](styling.md).

## See Also

- [events.md](events.md) — handler patterns, declarative event modifiers
- [reactivity.md](reactivity.md) — why destructuring breaks updates
- <https://qwik.dev/docs/core/rendering/>
