# Context

Pass values down a subtree without prop drilling. The context ID is a typed handle; the value is provided per-subtree by a parent that calls `useContextProvider`. Children read with `useContext`.

## Minimal Example

```tsx
import {
  component$, useStore, createContextId,
  useContextProvider, useContext, Slot,
} from '@builder.io/qwik';

type Cart = { items: string[] };
export const CartCtx = createContextId<Cart>('app.cart'); // unique namespaced string

export const CartProvider = component$(() => {
  const cart = useStore<Cart>({ items: [] });
  useContextProvider(CartCtx, cart);
  return <Slot />;
});

export const AddButton = component$(() => {
  const cart = useContext(CartCtx);
  return <button onClick$={() => cart.items.push('🌿')}>Add</button>;
});
```

There is no JSX `<Provider>` wrapper — the parent component itself becomes the provider via `useContextProvider`, and children render inside its `<Slot />`.

## Decision Rule

| Need | Use |
|---|---|
| Mutable shared state for a subtree | `useContextProvider` with a `useStore` value |
| Single shared signal | Provide a `useSignal` |
| Global app state | Provider near the root layout (e.g. `root.tsx`, top-level Astro layout, or a Qwik City `layout.tsx`) |
| Avoid prop drilling for 1–2 levels | Just pass props — context has a serialization cost |

## Footgun: Providing a Primitive Is Not Reactive

A primitive value is a snapshot at provision time; descendants will see the initial value forever. Wrap in a signal or store.

❌ INCORRECT:
```tsx
useContextProvider(ThemeCtx, 'dark');     // string, never changes for consumers
```

✅ CORRECT:
```tsx
const theme = useSignal('dark');
useContextProvider(ThemeCtx, theme);      // consumers read theme.value, get updates
```

## Footgun: Reusing Context Name Strings

The string passed to `createContextId` is a namespace key. Two separate `createContextId` calls with the same string will collide — Qwik does not check.

❌ INCORRECT:
```tsx
export const AuthCtx = createContextId<User>('user');     // generic
export const ProfileCtx = createContextId<Profile>('user'); // collides
```

✅ CORRECT — namespace explicitly:
```tsx
export const AuthCtx = createContextId<User>('auth.user');
export const ProfileCtx = createContextId<Profile>('profile.current');
```

## Footgun: Providing After SSR

If a child only reads a context value after a client interaction, the value still resumes — but if you rely on lazy provision, ensure the provider is in the SSR tree. Providers that only run on the client (inside `useVisibleTask$`, for instance) won't be available to children that ran during SSR.

✅ CORRECT — provide synchronously in the component body so SSR sees it:
```tsx
export const Provider = component$(() => {
  const state = useStore({ ... });
  useContextProvider(StateCtx, state); // runs during SSR
  return <Slot />;
});
```

## Comparing to React Context

| React | Qwik |
|---|---|
| `<Context.Provider value={...}>{children}</Context.Provider>` | `useContextProvider(ctx, value)` + `<Slot />` |
| `useContext(MyContext)` | `useContext(myCtxId)` |
| Provider re-renders all consumers on value change | Consumers re-render only if the property they read changes (because the value is a store/signal) |

> See also: <https://qwik.dev/docs/core/context/>
