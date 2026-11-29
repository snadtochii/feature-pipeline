# ESLint Rules for Qwik

Install `eslint-plugin-qwik` and extend one of two presets:

- `plugin:qwik/recommended` — warnings.
- `plugin:qwik/strict` — errors.

Each rule below maps to a real footgun in Qwik's resumability/serialization model. The `$` suffix marks a serialization boundary; the optimizer splits the bundle there, so anything captured across that boundary must be serializable.

## `valid-lexical-scope` — The Big One

Captures inside a `$` boundary must be serializable (signals, stores, `QRL`s, primitives) — not raw closures.

❌ INCORRECT:
```tsx
const print = (msg: string) => console.log(msg); // raw fn closure
useTask$(() => { print('hi'); });                 // captured across $
```

✅ CORRECT:
```tsx
const print = $((msg: string) => console.log(msg)); // QRL, serializable
useTask$(() => { print('hi'); });
```

**Prevents**: non-serializable closures crossing `$` boundaries — the most common Qwik bug.

## `use-method-usage`

`use*` hooks may only run inside `component$` (or another `use*`).

❌ `const Counter = () => { const c = useSignal(0); };`

✅ `export const Counter = component$(() => { const c = useSignal(0); });`

**Prevents**: hooks invoked outside Qwik's reactive context.

## `no-react-props`

Qwik uses HTML attribute names, not React aliases.

❌ `<label className="x" htmlFor="id">`

✅ `<label class="x" for="id">`

**Prevents**: props that silently render as unknown attributes.

## `prefer-classlist`

Use the native `class` prop with array/object syntax instead of `classnames`/`clsx`.

❌ `<div class={classnames(s.box, { active })} />`

✅ `<div class={[s.box, { active }]} />`

**Prevents**: unnecessary runtime dependency; Qwik handles conditional classes natively.

## `jsx-key`

Iterated JSX needs stable `key` props.

❌ `{items.map(i => <li>{i}</li>)}`

✅ `{items.map(i => <li key={i.id}>{i.name}</li>)}`

**Prevents**: incorrect re-render and DOM reuse on list updates.

## `jsx-img`

`<img>` needs explicit `width`/`height`.

❌ `<img src="/hero.webp" />`

✅ `<img src="/hero.webp" width="800" height="400" />`

**Prevents**: layout shift; nudges toward ESM image imports for optimization.

## `jsx-a`

`<a>` must have `href`.

❌ `<a onClick$={go}>Go</a>`

✅ `<a href="/target">Go</a>`

**Prevents**: broken semantics, SEO and a11y regressions.

## `jsx-no-script-url`

No `javascript:` URLs in JSX attributes.

❌ `<a href="javascript:alert(1)">x</a>`

✅ `<a href="#" onClick$={() => alert(1)}>x</a>`

**Prevents**: XSS and inconsistent handler patterns.

## `loader-location` (Qwik City only)

`routeLoader$` must live in `src/routes/**`, be exported, and follow `use*` naming.

❌ `// src/components/x.tsx` → `export const getX = routeLoader$(...)`

✅ `// src/routes/x/index.tsx` → `export const useX = routeLoader$(...)`

**Prevents**: loaders the framework cannot discover. **N/A inside Astro+Qwik** — `routeLoader$` does not work there.

## `unused-server` (Qwik City only)

A `server$()` that's never called is dead code.

❌ `const ping = server$(() => 'ok'); // never invoked`

✅ Call it: `const r = await ping();` — or delete it.

**Prevents**: orphaned RPC endpoints shipped for nothing.

## `no-use-visible-task`

`useVisibleTask$` is discouraged because it eagerly executes on the client and undermines resumability.

❌ `useVisibleTask$(() => initThing());`

✅ Prefer `useTask$` with a tracked signal, or `useOn('visible', $(...))` only when truly needed.

**Prevents**: accidental eager client work. See [tasks.md](tasks.md).

## Decision Rule

If lint complains across a `$` boundary, the fix is almost always one of:

1. Wrap the closure in `$()`.
2. Replace a primitive capture with a `useSignal`.
3. Pass the value in via props or a store.

**Never silence the rule.**

## Legacy Escape Hatch

Pre-existing code that violates `valid-lexical-scope` because of a non-serializable third-party object: pull the offending value out of the `$` scope entirely (call it before the boundary, pass only the result in), rather than disabling the rule.

> See also: <https://qwik.dev/docs/advanced/eslint/>
