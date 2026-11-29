# Client-Side Scripts

Use plain `<script>` tags inside `.astro` components for vanilla JS interactivity, custom elements, and event handling. No framework runtime needed. Astro processes these scripts by default — TypeScript compilation, import bundling, and deduplication happen automatically.

For framework-component interactivity, read [framework-components.md](framework-components.md).

## Default `<script>` Behavior

A `<script>` tag in any `.astro` file is, by default:

- Treated as a module (`type="module"`).
- Compiled from TypeScript (no config needed).
- Bundled with Vite — local imports and npm packages resolved.
- Deduplicated across the page (one script per unique `<script>` tag, even if the component is used N times).
- Hoisted, deferred, optimized, and possibly inlined when small.

## Canonical Example — Page-wide Handler

```astro
<button data-confetti-button>Celebrate!</button>
<script>
  import confetti from 'canvas-confetti';
  const buttons = document.querySelectorAll('[data-confetti-button]');
  buttons.forEach((button) => {
    button.addEventListener('click', () => confetti());
  });
</script>
```

## Custom Element Pattern (Per-Instance State)

```astro
<astro-heart>
  <button aria-label="Heart">💜</button> × <span>0</span>
</astro-heart>

<script>
  class AstroHeart extends HTMLElement {
    connectedCallback() {
      let count = 0;
      const heartButton = this.querySelector('button')!;
      const countSpan   = this.querySelector('span')!;
      heartButton.addEventListener('click', () => {
        count++;
        countSpan.textContent = String(count);
      });
    }
  }
  customElements.define('astro-heart', AstroHeart);
</script>
```

The `<script>` runs **once** per page; `connectedCallback()` runs **per element instance**. This is the supported escape hatch from the dedup rule.

## Passing Server Data via `data-*`

```astro
---
const { message = 'Welcome' } = Astro.props;
---
<astro-greet data-message={message}>
  <button>Say hi!</button>
</astro-greet>

<script>
  class AstroGreet extends HTMLElement {
    connectedCallback() {
      const message = this.dataset.message;
      const button  = this.querySelector('button')!;
      button.addEventListener('click', () => alert(message));
    }
  }
  customElements.define('astro-greet', AstroGreet);
</script>
```

❌ **Don't interpolate values into the script body.** Use `data-*` attributes — they're trivially readable from `this.dataset`.

## `is:inline`

```astro
<script is:inline src="/my-script.js"></script>
<script is:inline src="https://cdn.example.com/widget.js"></script>
```

`is:inline` opts **out** of all processing:
- No TypeScript transform.
- No import resolution / bundling.
- No deduplication (renders once per usage).
- Output exactly as written.

Use for: assets in `public/`, third-party CDN scripts, snippets that must render byte-identical (e.g. GTM bootstrap).

## Decision Table — Bundled vs `is:inline`

| Aspect | Default (bundled) | `is:inline` |
| :--- | :--- | :--- |
| TypeScript | yes | no |
| Local / NPM imports | bundled | not resolved |
| Deduplication | once per page | duplicated per instance |
| `type="module"` | implicit | rendered verbatim |
| Hashing / cache busting | yes | no |
| Inlined when small | yes | n/a |
| Right tool for | app logic, custom elements | `public/` scripts, third-party CDN, exact-bytes |

## CRITICAL — `<script>` Is Not Scoped (Unlike `<style>`)

A query selector inside `<script>` matches across the whole page. The script body itself runs once per page (deduped), regardless of how many times the host component is used.

❌ INCORRECT — expecting per-instance behavior from a plain script:
```astro
<style>.foo { color: red }</style>     <!-- scoped -->
<script>
  document.querySelector('.foo').addEventListener('click', ...);  <!-- runs once page-wide -->
</script>
```

✅ CORRECT — wrap behavior in a custom element:
```astro
<my-foo>
  <button>Click me</button>
</my-foo>
<script>
  class MyFoo extends HTMLElement {
    connectedCallback() {
      this.querySelector('button').addEventListener('click', /* ... */);
    }
  }
  customElements.define('my-foo', MyFoo);
</script>
```

## Footguns

❌ **`is:inline src="/something.js"` does NOT 404-check at build time.** Wrong paths under `public/` fail silently at runtime.

❌ **Loading a `public/` script without `is:inline`** fails — Astro tries to bundle `/analytics.js` from `src/`:
```astro
<script src="/analytics.js"></script>     <!-- breaks -->
```
Use:
```astro
<script is:inline src="/analytics.js"></script>
```

❌ **Re-registering a custom element from multiple components** throws:
```js
customElements.define('astro-heart', AstroHeart);  // throws on re-define
```
Define once per page, or guard with `if (!customElements.get('astro-heart'))`.

❌ **Bundled scripts run before framework component hydration.** Don't assume an island has mounted when the script runs; wait for events or use a custom element wrapper.

## Best Practices

- **Keep `<script>` tags short**; import heavy lifting from `src/scripts/*.ts` so it gets bundled and tree-shaken.
- **Use custom elements for any behavior that needs per-instance state.**
- **Pass server data via `data-*` attributes**; never interpolate values into the script body.
- **Use `is:inline` only for `public/` files, third-party CDN scripts, or exact-bytes constraints.**
- **Don't reach for a framework island when a 10-line `<script>` will do.**

If you need deeper documentation, read <https://docs.astro.build/en/guides/client-side-scripts/>.
