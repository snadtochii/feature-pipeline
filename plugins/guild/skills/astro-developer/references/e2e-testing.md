# End-to-End Testing with Playwright

Astro doesn't ship a first-party unit-test runner; the canonical pattern is **Playwright for E2E** plus optional Vitest for utility code. This reference covers the Playwright pattern that works well with Astro + framework islands.

## Setup

```bash
npm install -D @playwright/test
npx playwright install
```

## `playwright.config.ts`

Run tests against a built preview server:

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: process.env.CI ? 1 : undefined,
  fullyParallel: !process.env.CI,
  retries: process.env.CI ? 2 : 0,

  use: {
    baseURL: 'http://localhost:4321',
    trace: 'on-first-retry',
  },

  webServer: {
    command: 'npm run preview',          // builds and serves via adapter
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
  },
});
```

`webServer.command: 'npm run preview'` runs `astro build` + `astro preview`, so tests hit the **production build**, not the dev server. This catches build-only bugs (dynamic image imports, content-collection schema mismatches).

## Selectors — `data-testid` Only

Use `data-testid` attributes for test selection. Never CSS classes or tag selectors — they're brittle to styling changes.

```astro
<!-- component -->
<button data-testid="basket-button">Cart</button>
```

```ts
// test
await page.getByTestId('basket-button').click();
```

❌ INCORRECT — CSS-based selectors:
```ts
await page.locator('.basket-button').click();
await page.locator('button.bg-primary').click();
```

✅ CORRECT — `getByTestId`:
```ts
await page.getByTestId('basket-button').click();
```

## CRITICAL — Wait for Hydration on Lazy-Loaded Frameworks

Frameworks that lazy-load (Qwik, parts of React/Vue with `client:visible`/`client:idle`) make the first interaction with a component a **race**:
1. JS bundle downloads
2. Component initializes
3. Component renders
4. Elements become visible / interactive

Different browsers download/parse JS at different speeds — this is the #1 source of flaky tests.

❌ INCORRECT — assumes the component is already loaded:
```ts
await page.getByTestId('basket-button').click();
await expect(page.getByTestId('basket-items-list')).toBeVisible();   // race
```

✅ CORRECT — wait for hydration markers:
```ts
await page.getByTestId('basket-button').click();
await expect(page.getByTestId('basket-dialog-title')).toBeVisible({ timeout: TIMEOUT_MEDIUM });
await expect(page.getByTestId('basket-loading')).not.toBeVisible({ timeout: TIMEOUT_MEDIUM });
await expect(page.getByTestId('basket-items-list')).toBeVisible();
```

✅ BETTER — extract into a helper:
```ts
await openBasketDialog(page);
await expect(page.getByTestId('basket-items-list')).toBeVisible();
```

## Wait Strategies

❌ **Never use `page.waitForTimeout()` to wait on a condition.** It's only acceptable for intentional delays (e.g. throttling an API mock to test loading states).

✅ Use deterministic waits with `expect()` or `.waitFor()`:

```ts
await expect(page.getByTestId('loader')).not.toBeVisible({ timeout: 5000 });
await page.getByTestId('quantity').waitFor({ state: 'visible' });
```

## Timeout Constants

Centralize timeouts in `test-utils/test-constants.ts` and reuse:

```ts
// test-utils/test-constants.ts
export const TIMEOUT_SHORT  = 5000;
export const TIMEOUT_MEDIUM = 8000;
export const TIMEOUT_LONG   = 15000;
```

Use `TIMEOUT_MEDIUM` (or longer) for first interactions with lazy-loaded components — JS bundle download time varies.

## API Mocking

Set up listeners **before** the triggering action:

❌ INCORRECT — race condition:
```ts
page.on('request', (req) => { /* ... */ });
await page.click('button');
```

✅ CORRECT:
```ts
const requestPromise = page.waitForRequest((r) => r.url().includes('/api/validate'));
await page.click('button');
const request = await requestPromise;
```

### Always clean up routes

```ts
try {
  await page.route('**/api/endpoint', async (route) => { /* mock */ });
  // ...
} finally {
  await page.unroute('**/api/endpoint');
}
```

## Helper Functions

Place shared flows in `test-utils/`:

```ts
// test-utils/basket-test-helpers.ts
import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { TIMEOUT_MEDIUM } from './test-constants';

export async function openBasketDialog(page: Page) {
  await page.getByTestId('basket-button').click();
  await expect(page.getByTestId('basket-dialog-title')).toBeVisible({ timeout: TIMEOUT_MEDIUM });
  await expect(page.getByTestId('basket-loading')).not.toBeVisible({ timeout: TIMEOUT_MEDIUM });
}
```

## Read the Test File Before Editing

Before adding a new test, read the entire spec file. Existing patterns to look for:

- ✅ `beforeEach` / `afterEach` hooks already handling navigation, cleanup, or setup.
- ✅ Shared constants (timeouts, selectors, test data) at the top of the file or in `test-utils/`.
- ✅ Helper functions you can reuse instead of inlining.
- ✅ Common assertions used elsewhere in the file.
- ✅ How other tests handle `page.goto()` / `waitForLoadState()`.
- ✅ How localStorage / cookies / state is cleaned between tests.

❌ Adding redundant `page.waitForLoadState()` when `beforeEach` already does it
❌ Defining a local `TIMEOUT_SHORT` that already exists in `test-constants.ts`
❌ Writing a new helper that duplicates one in `test-utils/`

## Strong Assertions

```ts
// ✅ specific
await page.getByTestId('basket-item-increment').click();
expect(quantity).toBe(2);

// ❌ weak — could be any value
const before = await getText();
await page.click('button');
const after = await getText();
expect(after).not.toBe(before);
```

## Best Practices

- **`data-testid` only** for test selection — never CSS classes or tag selectors.
- **Wait for hydration before first interaction** with lazy-loaded components.
- **Deterministic waits**: `expect(...).toBeVisible({ timeout })`, never `waitForTimeout()` for conditions.
- **Centralized timeouts** in `test-utils/test-constants.ts`.
- **Set up `waitForRequest` / `waitForResponse` before the triggering action**.
- **Always `page.unroute()` in `finally`** when mocking.
- **Read the whole spec file** before editing — reuse existing helpers, hooks, and constants.
- **Test against `npm run preview` (built output)**, not just `astro dev` — catches build-only bugs.

If you need deeper documentation, read <https://playwright.dev/docs/intro>.
