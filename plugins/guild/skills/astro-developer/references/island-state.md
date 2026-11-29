# Sharing State Across Islands

Coordinate client-side state across multiple interactive islands — potentially from different frameworks — using a single shared store. Astro's official recipe uses **Nano Stores** (~1KB, framework-agnostic, zero deps).

For Qwik-internal state (`useSignal`, `useStore`, contexts inside a Qwik component), defer to the **`guild:qwik-developer`** skill. This reference covers the Astro-side cross-island bridge.

## Library Choice — Nano Stores

| Framework | Install |
| :--- | :--- |
| React | `npm install nanostores @nanostores/react` |
| Preact | `npm install nanostores @nanostores/preact` |
| Solid | `npm install nanostores @nanostores/solid` |
| Vue | `npm install nanostores @nanostores/vue` |
| Svelte | `npm install nanostores` (Svelte's `$store` syntax works directly) |
| Qwik | `npm install nanostores` — subscribe via `useVisibleTask$` (see below) |

## Defining a Store

### Atom (single primitive value)

```ts
// src/state/cartStore.ts
import { atom } from 'nanostores';

export const isCartOpen = atom(false);
```

### Map (object with keyed updates)

```ts
// src/state/cartStore.ts
import { atom, map } from 'nanostores';

export type CartItem = {
  id: string;
  name: string;
  imageSrc: string;
  quantity: number;
};

export const cartItems = map<Record<string, CartItem>>({});

export function addCartItem({ id, name, imageSrc }: Omit<CartItem, 'quantity'>) {
  const existing = cartItems.get()[id];
  if (existing) {
    cartItems.setKey(id, { ...existing, quantity: existing.quantity + 1 });
  } else {
    cartItems.setKey(id, { id, name, imageSrc, quantity: 1 });
  }
}
```

## Reading from an Island

### React / Preact / Solid / Vue (via `useStore`)

```jsx
import { useStore } from '@nanostores/react';
import { isCartOpen } from '../state/cartStore';

export default function CartFlyoutToggle() {
  const $isCartOpen = useStore(isCartOpen);
  return (
    <button onClick={() => isCartOpen.set(!$isCartOpen)}>
      {$isCartOpen ? 'Close' : 'Open'} cart
    </button>
  );
}
```

### Svelte (auto-subscribes via `$` prefix)

```svelte
<script>
  import { isCartOpen } from '../state/cartStore';
</script>

<button on:click={() => isCartOpen.set(!$isCartOpen)}>
  {$isCartOpen ? 'Close' : 'Open'} cart
</button>
```

### Qwik (subscribe via `useVisibleTask$`)

```tsx
import { component$, useSignal, useVisibleTask$ } from '@builder.io/qwik';
import { cartItems } from '../state/cartStore';

export default component$(() => {
  const count = useSignal(0);

  useVisibleTask$(({ cleanup }) => {
    const unsubscribe = cartItems.subscribe((items) => {
      count.value = Object.keys(items).length;
    });
    cleanup(() => unsubscribe());
  });

  return <span>{count.value}</span>;
});
```

For Qwik internals (when to use `useTask$` vs `useVisibleTask$`, signal patterns, `$()` boundaries), defer to the `guild:qwik-developer` skill.

## Writing Without Subscribing

If you only *write* to the store inside a click handler, skip `useStore` to avoid re-renders:

```jsx
import { isCartOpen } from '../state/cartStore';
import { addCartItem } from '../state/cartStore';

function handleAdd(item) {
  addCartItem(item);
  isCartOpen.set(true);   // .set() write only — no subscription needed
}
```

## Decision Matrix — Which API

| Need | API | Notes |
| :--- | :--- | :--- |
| Single value (boolean / number / string) | `atom(initial)` | Read with `useStore`, write with `.set()` |
| Object with many keys, sparse updates | `map(initial)` | `.setKey(k, v)` updates one key efficiently |
| Derived value | `computed([store1, store2], (a, b) => ...)` | From `nanostores` core |
| Persistence (localStorage) | `@nanostores/persistent` | Separate package |
| Read in render | `useStore(store)` (or `$store` in Svelte) | Triggers re-render on change |
| Read in event handler | `store.get()` | No subscription, no re-render |
| Write | `store.set(value)` / `store.setKey(k, v)` | Direct mutation NOT supported |

## CRITICAL — `.astro` Files Cannot Subscribe

Nano Stores are **client-only reactive primitives**. The official guidance:

> Writing to a store from a `.astro` file will not affect the value received by client-side components.
> You cannot pass a Nano Store as a prop to client-side components.
> You cannot subscribe to store changes from a `.astro` file, since Astro components do not re-render.

The pattern:

1. Define the store in a plain `.ts`/`.js` module (e.g. `src/state/cartStore.ts`).
2. Import it from islands (any framework).
3. Never import it inside `.astro` frontmatter expecting reactivity.
4. Never serialize a store as a prop.

❌ INCORRECT — store mutation inside `.astro`:
```astro
---
import { isCartOpen } from '../state/cartStore';
---
<script>
  isCartOpen.set(true);     // runs in browser, not from frontmatter
</script>
```

✅ CORRECT — set state on the client from an island:
```astro
---
import CartFlyoutToggle from '../components/CartFlyoutToggle.jsx';
---
<CartFlyoutToggle client:load />
```

## Footguns

❌ **Importing the store from `.astro` frontmatter expecting client reactivity** — frontmatter runs at build (or request) time on the server, never in the browser.

❌ **Passing a store instance as a prop**:
```astro
<Island store={isCartOpen} />     <!-- Astro serializes props; the store object becomes garbage -->
```

❌ **Mutating store values directly**:
```js
isCartOpen.value = true;          // silently no-ops
cartItems.get()[id] = newItem;    // mutates the local copy, not the store
```
Use `.set()` / `.setKey()` only.

❌ **Defining the store inside a component module** — every island that imports it would create a separate instance. Always put stores in their own module under `src/state/` or similar.

❌ **Forgetting `client:` directives on islands that need to subscribe** — without hydration the subscription never runs. (Qwik islands don't use `client:*`; Qwik resumability handles it.)

## Custom Stores (Project Alternative)

Some projects roll their own store class for simpler use cases (e.g. localStorage-persisted cart with a small subscriber list). The pattern is:

```ts
class Store<T> {
  private state: T;
  private listeners: Array<(s: T) => void> = [];

  constructor(initial: T) {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      this.state = initial;
      return;
    }
    // hydrate from localStorage…
  }

  subscribe(fn: (s: T) => void) {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter((l) => l !== fn); };
  }

  set(state: T) { this.state = state; this.notify(); this.persist(); }
  get() { return this.state; }
}
```

The SSR guard (`typeof window === 'undefined'`) is **mandatory** — module-scope code touching `window` / `localStorage` would crash during SSR otherwise. Nano Stores handle this internally.

Custom stores are fine for one-off needs; reach for Nano Stores when state grows or multiple frameworks need to share it.

## Best Practices

- **Place all stores in a dedicated module** (e.g. `src/state/cartStore.ts`); never co-locate with a single component.
- **Use `atom` for scalars, `map` for keyed objects, `computed` for derived values.**
- **Read with `useStore` (or framework equivalent) only in render**; use `.get()` in event handlers.
- **Treat the store API as immutable** — always `.set()` / `.setKey()`.
- **Keep stores client-only** — `.astro` files participate by mounting islands, not by subscribing.
- **For Qwik internals, defer to the `guild:qwik-developer` skill** — Nano Stores remain the cross-framework lingua franca, but Qwik state inside the component is its own world.

If you need deeper documentation, read <https://docs.astro.build/en/recipes/sharing-state-islands/>.
