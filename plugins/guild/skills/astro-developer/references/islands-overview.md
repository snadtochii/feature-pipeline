# Islands Architecture

Astro renders pages as static HTML by default and ships **zero client JavaScript** unless you opt in. Interactive widgets are isolated **islands**: client-rendered or server-rendered regions that hydrate independently.

Two flavors:

- **Client island** — interactive UI hydrated in the browser via a `client:*` directive.
- **Server island** — UI rendered separately on the server, deferred and streamed in via `server:defer` (Astro 5).

Each island hydrates **independently and in parallel** — there is no global hydration cost. Multiple frameworks (React + Svelte + Vue + Solid + Qwik) can coexist on one page.

## Client Islands — `client:*` Directives

```astro
---
import MyReactComponent from '../components/MyReactComponent.jsx';
---

<!-- No directive: HTML only, all client JS stripped -->
<MyReactComponent />

<!-- Hydrate immediately on page load -->
<MyReactComponent client:load />

<!-- Hydrate when browser is idle (requestIdleCallback) -->
<MyReactComponent client:idle />

<!-- Hydrate when entering viewport (IntersectionObserver) -->
<MyReactComponent client:visible />

<!-- Hydrate when media query matches -->
<MyReactComponent client:media="(min-width: 768px)" />

<!-- No SSR; render only in browser. Required for window/document deps -->
<MyReactComponent client:only="react" />
```

### Decision Matrix

| Scenario | Directive | Reasoning |
| :--- | :--- | :--- |
| Form submit, real-time updates above fold | `client:load` | Must be interactive immediately |
| Image gallery / accordion below fold | `client:visible` | Defer until scroll |
| Tooltip, non-essential interactivity | `client:idle` | Low priority |
| Responsive-only widget (mobile drawer) | `client:media="(...)"` | Conditional on viewport |
| Uses `window` / `document` / browser-only APIs | `client:only="react"` | Cannot SSR |
| Static text/images | (none) | Pure HTML |
| Personalized server data on otherwise-static page | `server:defer` | Server island, see below |

## CRITICAL — Qwik Does NOT Use `client:*`

`@qwikdev/astro` mounts Qwik components as **resumable** islands. Qwik handles its own loading via the `$` lazy boundary and the optimizer. Adding `client:*` to a Qwik component is wrong and breaks the resumability model.

❌ INCORRECT — Qwik with a client directive:
```astro
<MyQwikCounter client:visible />
```

✅ CORRECT — Qwik mounts itself:
```astro
<MyQwikCounter />
```

For everything inside a Qwik component (`component$`, signals, `$()` boundaries, `useSignal`, `useTask$`), defer to the **`guild:qwik-developer`** skill — specifically `qwik-developer/references/astro-integration.md`.

## Server Islands — `server:defer` (Astro 5)

```astro
---
import Avatar from '../components/Avatar.astro';
---
<Avatar server:defer>
  <Fragment slot="fallback">
    <div class="avatar-skeleton" />
  </Fragment>
</Avatar>
```

The page splits: main content streams immediately, the deferred island renders in parallel server-side. Always pair with a `slot="fallback"` to prevent CLS.

Requires non-static rendering for the host page — `output: 'server'` or `export const prerender = false;` on the route. Read [server-islands.md](server-islands.md) for details, security, and `output: 'static'` constraints.

## Props Must Be JSON-Serializable

Hydration serializes props through HTML. Anything non-serializable (functions, class instances, Maps, Sets, DOM refs) silently fails or throws at hydration. The build does not always catch this.

❌ INCORRECT — function prop:
```astro
<Button onClick={() => console.log('clicked')} client:load />
```

✅ CORRECT — pass data; wire the handler inside the framework component:
```astro
<Button label="Click me" count={5} client:load />
```

## `client:only="<framework>"` — Use Sparingly

`client:only` skips SSR entirely. It's the right call when the component genuinely depends on `window` / `document` / browser-only APIs. It's the wrong call when used as a "make it work" escape hatch — you lose initial HTML, hurt TTI, and break no-JS rendering.

The framework name is a string and must match exactly:

```astro
<Card client:only="react"     />
<Card client:only="svelte"    />
<Card client:only="vue"       />
<Card client:only="solid-js"  />
<Card client:only="preact"    />
```

A wrong framework name silently skips SSR and gives no fallback.

## Multiple Frameworks on One Page

Astro can mix frameworks freely:

```astro
---
import ReactCard from '../components/ReactCard.jsx';
import VueButton from '../components/VueButton.vue';
import QwikBasket from '../components/QwikBasket.tsx';
---
<ReactCard client:visible />
<VueButton client:idle />
<QwikBasket />          {/* Qwik resumes itself; no directive */}
```

Each island ships only its framework's runtime, on demand.

## Best Practices

- **Mark interactive only when truly needed.** Every directive has hydration cost.
- **Default to `client:visible`** for below-fold widgets; `client:load` for above-fold critical UI.
- **Never use `client:*` on Qwik components** — Qwik resumes itself.
- **Always provide a fallback for `server:defer`** to prevent layout shift.
- **Treat island props as JSON-serializable inputs** — pass data, wire handlers inside the component.
- **Reach for `client:only` last**, not first. Genuine browser-API dependencies only.

If you need deeper documentation, read <https://docs.astro.build/en/concepts/islands/>.
