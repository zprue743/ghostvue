# Test support helpers

## SSR hydration (Vitest)

`tests/support/ssr-hydration.ts` provides `expectSsrHydration`, which renders with
`vue/server-renderer`, mounts the HTML in jsdom, hydrates with `createSSRApp`, and
asserts that SSR and hydration log no warnings or errors and that `id` values
match. Import it directly (not from `index.ts`, which is Playwright-only).

See `docs/standards/testing.md` and `tests/integration/ssr-hydration.test.ts`.

## WCAG contrast (Vitest)

`tests/support/wcag-contrast.ts` provides `wcagContrastRatio` for opaque
`#rrggbb` colors, used by `tests/integration/token-contrast.test.ts` and
`tests/integration/line-chart-examples-styles.test.ts`. Import it directly.

## Theme token definitions (Vitest)

`tests/support/ghost-tokens.ts` provides `collectEmittedTokens` (every
`--ghost-*` property in `packages/themes/src/generated/tokens.css`) and
`RUNTIME_GHOST_VARS` (properties set at runtime or by the consumer rather than
emitted by the token compiler). `tests/integration/recipe-tokens.test.ts` and
`tests/integration/example-theme-tokens.test.ts` share them, so theme recipes
and docs examples agree on which properties are defined. Declare a new runtime
property in `styling.cssProperties` of the component's manifest. It counts when
package source sets it or reads it with a fallback; compiler tokens in the same
list do neither, so a removed token still fails. For a property without a
manifest entry, or one a recipe reads without a fallback on purpose, add it with
a note on who sets it to the family's file in
`tests/support/runtime-properties/`. Import the helpers directly.

## Playwright

Shared browser-test utilities for GhostVue e2e specs. Import from
`tests/support` (or `tests/support/index.ts`) instead of duplicating static
server setup and accessibility scans.

## Quiet recipe buttons (Playwright)

`tests/support/recipe-buttons.ts` provides `expectQuietButton` and
`expectQuietButtonDefers` for the built-in per-row buttons that the board,
Gantt, query builder and scheduler recipes paint as neutral outline buttons:
transparent paint, 4.5:1 label, hover layer, 3:1 focus ring, a consumer rule
winning and forced colors. Import it directly.

## Playground fixture

`playgroundTest` extends `@playwright/test` with a `playgroundUrl` fixture that
starts `apps/playground/dist` via `startStaticServer` and closes it after each
test. Use `gotoPlayground(page, playgroundUrl)` for the composite playground
home. Example previews use `waitForExamplePreview` or `axeScan`.

Prefer `gotoPlaygroundSection(page, playgroundUrl, 'Dialog')` for a test that stays
inside one section: it opens `DialogReference.vue` alone. The home renders every
component, and WebKit on a loaded CI runner is then slow enough to miss timeouts.

Docs pages are server-rendered. Await `waitForHydration(page)` before the first key
press or click, or it can arrive before the handlers do and get lost.

Axe scans of the playground home must be scoped with
`expectNoAxeViolations(page, { include: playgroundAxeScope('popover') })`.
The scope is the component's `<section aria-labelledby="<component>-heading">`
plus its `<component>-*-content` and `<component>-*-overlay` test ids, which
cover panels that portal to `<body>`. A full-page scan of the home walks every
component's section and is slow enough to time tests out on loaded CI runners.

```typescript
import { expect, gotoPlayground, playgroundTest } from '../support'

playgroundTest('section behavior', async ({ page, playgroundUrl }) => {
  await gotoPlayground(page, playgroundUrl)
  await expect(page.getByRole('heading', { name: 'GhostButton' })).toBeVisible()
})
```

## Keyboard helpers

- `expectFocus(locator)` — assertion wrapper for focused elements.
- `pressSequence(page, ['Tab', 'Shift+Tab', 'Enter'])` — ordered key dispatch.

## Gantt helpers

`tests/support/gantt.ts` finds the rest of a chart from its treegrid, which a test gets by
role and name. Bars are not inside their row, so `ganttBar(treegrid, 'Design')` goes to the
lane beside it. `ganttView` is the element that scrolls. Import it directly.

## Scrollbar helpers

- `classicScrollbarLaunchOptions` — `test.use({ launchOptions })` value that
  shows classic scrollbars in headless Chromium and launches Firefox and WebKit
  (0px overlay scrollbars only) with defaults.
- `expectMeasuredScrollbar(browserName, width)` /
  `expectScrollbarCompensation(paddingRight, width, original)` — per-engine
  scroll-lock assertions. See the cross-browser matrix in
  `docs/standards/testing.md`.

## Accessibility helpers

- `axeScan(page, playgroundUrl, exampleId, { mode?: 'light' | 'dark' })` —
  opens a registered example on the docs-equivalent token host (`default`, unset
  density) in the given mode and asserts zero axe violations.
- `exampleUrl` / `waitForExamplePreview` — lower-level example navigation used
  by registry scans and component specs. Pass `{ theme, density, mode }` to
  pick another token host through the `/examples.html` query; never add
  `.ghost-theme` to `<html>`, which would theme headless examples.

- `waitForAnimationsToSettle(page, selectors)` — waits for running, finite
  CSS animations and transitions inside the matched elements to finish. Call it
  before an axe scan of anything that fades in (menus, toasts, overlays): axe
  samples rendered colors, so a mid-fade scan reports contrast that never
  exists at rest and flakes on loaded CI runners.

Registry-wide scans live in `tests/e2e/examples.spec.ts`. Visual baselines
(`@visual`) stay in `examples-visual.spec.ts` and are not run twice in CI.
