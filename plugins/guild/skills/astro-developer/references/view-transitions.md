# View Transitions (`<ClientRouter />`)

Add SPA-style client-side navigation between MPA pages with optional cross-page animations using the browser View Transitions API, lifecycle events, and per-element persistence. Works in `output: 'static'` — no adapter required.

## CRITICAL — Component Name

The component is `<ClientRouter />`, imported from `astro:transitions`. The legacy name `<ViewTransitions />` was renamed; treat `<ClientRouter />` as the only canonical name in new code.

## Setup in the Shared Layout

Mount once in the root layout:

```astro
---
// src/layouts/Layout.astro
import { ClientRouter } from 'astro:transitions';
---
<html lang="en">
  <head>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="generator" content={Astro.generator} />
    <title>{title}</title>
    <ClientRouter />
  </head>
  <body>
    <slot />
  </body>
</html>
```

## Named Transitions

```astro
<!-- old-page.astro -->
<aside transition:name="hero">Content here</aside>

<!-- new-page.astro -->
<aside transition:name="hero">Different content</aside>
```

## Built-in Animations

Values: `fade` (default), `slide`, `initial` (browser default, no crossfade), `none`.

```astro
<html transition:name="root" transition:animate="none">
  <head><CommonHead /></head>
  <body>
    <header>...</header>
    <main transition:animate="slide">...</main>
  </body>
</html>
```

## Custom Animations

```astro
---
import { fade } from 'astro:transitions';
---
<header transition:animate={fade({ duration: '0.4s' })}>Header</header>
```

```astro
---
const anim = {
  old: { name: 'bump', duration: '0.5s', easing: 'ease-in', direction: 'reverse' },
  new: { name: 'bump', duration: '0.5s', easing: 'ease-in-out' },
};
const customTransition = { forwards: anim, backwards: anim };
---
<header transition:animate={customTransition}>...</header>

<style is:global>
  @keyframes bump {
    0%   { opacity: 0; transform: scale(1) translateX(200px); }
    50%  { opacity: 0.5; transform: scale(1.1); }
    100% { opacity: 1; transform: scale(1) translateX(0); }
  }
</style>
```

## Persisting Elements / State

```astro
<!-- Keep video playing across nav -->
<video controls muted autoplay transition:persist>
  <source src="..." type="video/mp4" />
</video>

<!-- Keep an island's internal state -->
<Counter client:load transition:persist initialCount={5} />

<!-- Persist with explicit name when components differ between pages -->
<!-- old: -->
<video controls muted autoplay transition:name="media-player" transition:persist />
<!-- new: -->
<MyVideo controls muted autoplay transition:name="media-player" transition:persist />

<!-- Shorthand -->
<video controls muted autoplay transition:persist="media-player" />
```

`transition:persist` keeps DOM and internal client state. **`transition:persist-props` (Astro 4.5+)** also keeps the original props identical:

```astro
<Counter client:load transition:persist transition:persist-props initialCount={5} />
```

❌ **Without `transition:persist-props`**, fresh prop values overwrite the persisted instance on each navigation, causing stale-state bugs.

## Programmatic Navigation

```astro
<script>
  import { navigate } from 'astro:transitions/client';

  document.querySelector('select').onchange = (event) => {
    navigate(event.target.value);
  };
</script>
```

## Forms & Opt-Out

```astro
<!-- Form takes part in client-side nav by default -->
<form action="/contact" method="POST">...</form>

<!-- Force a full reload -->
<form action="/contact" data-astro-reload>...</form>
<a    href="/articles/x" data-astro-reload>Read</a>
```

## History Control

```astro
<a href="/next" data-astro-history="push">Next</a>      <!-- default -->
<a href="/main" data-astro-history="replace">Main</a>   <!-- back skips this entry -->
<a href="/page" data-astro-history="auto">Auto</a>
```

## Lifecycle Events

All fire on `document`. Order per navigation:

```
astro:before-preparation  →  astro:after-preparation
                          →  astro:before-swap
                          →  astro:after-swap
                          →  astro:page-load
```

```astro
<script is:inline>
  // 1. About to fetch the new page — show spinner, wrap event.loader
  document.addEventListener('astro:before-preparation', (event) => {
    document.querySelector('#loading').classList.add('show');
  });

  // 2. New document fetched — hide spinner
  document.addEventListener('astro:after-preparation', () => {
    document.querySelector('#loading').classList.remove('show');
  });

  // 3. Inside the transition; old DOM still visible — last chance to mutate newDocument
  document.addEventListener('astro:before-swap', (event) => {
    event.newDocument.documentElement.dataset.theme =
      localStorage.getItem('darkMode') ? 'dark' : 'light';
  });

  // 4. New DOM swapped in, before scripts re-run — adjust scroll, classes
  document.addEventListener('astro:after-swap', () => {
    window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  });

  // 5. All scripts loaded — equivalent to DOMContentLoaded for SPA nav
  document.addEventListener('astro:page-load', () => {
    setupEventListeners();
  });
</script>
```

## CRITICAL — Bundled Scripts Run Once

Bundled `<script>` tags only execute on the **first** page load when `<ClientRouter />` is active. Event listeners attached at module top-level are silently dropped on subsequent navigations.

❌ INCORRECT — module-top-level listener:
```astro
<script>
  document.querySelector('.menu').addEventListener('click', toggle);
  // Runs ONCE; the next navigation has no listener
</script>
```

✅ CORRECT — option A: rebind on `astro:page-load`:
```astro
<script>
  document.addEventListener('astro:page-load', () => {
    document.querySelector('.menu')?.addEventListener('click', toggle);
  });
</script>
```

✅ CORRECT — option B: inline + rerun:
```astro
<script is:inline data-astro-rerun>
  document.querySelector('.menu').addEventListener('click', toggle);
</script>
```

## Fallback Control

```astro
---
import { ClientRouter } from 'astro:transitions';
---
<ClientRouter fallback="animate" />  <!-- default: simulate transitions in non-supporting browsers -->
<ClientRouter fallback="swap" />     <!-- swap without animation -->
<ClientRouter fallback="none" />     <!-- full-page navigation -->
```

## Browser Support

- **Native**: Chromium (Chrome, Edge, Brave, Opera).
- **Other browsers**: receive the `fallback` strategy.
- **Without JS**: links work normally as full-page navigations. `<ClientRouter />` only enhances when JS executes.
- **`prefers-reduced-motion: reduce` is auto-respected.**

## Decision Matrix

| Need | Use |
| :--- | :--- |
| SPA-feel navigation, default fade | `<ClientRouter />` in layout |
| One element animates between routes | `transition:name="x"` on both sides |
| Element keeps its DOM/state | `transition:persist` |
| Element keeps state **and** original props | `transition:persist transition:persist-props` |
| External link / different domain | `data-astro-reload` |
| Programmatic nav from script / island | `import { navigate } from 'astro:transitions/client'` |
| Re-run an inline script every nav | `is:inline data-astro-rerun` |
| Re-init bundled JS every nav | `astro:page-load` listener |

## Footguns

❌ **Bundled scripts only run once.** See CRITICAL section above.

❌ **`transition:persist` without `transition:persist-props`** — fresh props overwrite the persisted instance.

❌ **Passing user-controlled URLs to `navigate()`** is an open redirect:
```ts
navigate(new URLSearchParams(location.search).get('next'));   // unsafe
```
Allowlist:
```ts
const allowed = ['/home', '/about'];
if (allowed.includes(next)) navigate(next);
```

❌ **Using `<ViewTransitions />` (legacy name)** — both may compile, but `<ClientRouter />` is the supported name.

## Best Practices

- **Mount `<ClientRouter />` in a single shared layout**, not per-page.
- **Keep `<title>` tags accurate per page** — the route announcer reads them for screen readers.
- **Prefer `astro:page-load` for "run on every navigation" setup**; reserve `astro:after-swap` for DOM tweaks that must precede script execution.
- **Use `transition:persist` only on truly persistent UI** (player, sidebar, basket). Pair with `transition:persist-props` whenever the props derive from the page.
- **Always allowlist URLs before calling `navigate(userInput)`.**
- **Test with `prefers-reduced-motion: reduce`** and with JS disabled (full-page nav must still work).

If you need deeper documentation, read <https://docs.astro.build/en/guides/view-transitions/>.
