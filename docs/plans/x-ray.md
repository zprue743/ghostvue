# Ghost X-Ray: a development inspector

**Status:** Approved by @zprue743 on 2026-12-25 as merged in
[PR #1098](https://github.com/zprue743/ghostvue/pull/1098). `@ghostvue/vue/xray` is built, see the
[guide](../tooling/x-ray.md). So is `@ghostvue/vue/devtools`, see
[its guide](../tooling/devtools.md).

**Amendment for 0.10.0:** `hasFallback` and "not set", see
[Tokens without a value](#not-set). Covered by the approval that @zprue743 gave on
2026-12-29 for all 0.10.0 contracts. Not built yet.

## Problem

When a GhostVue component looks or behaves wrong, the answer is usually in the
page already: which part a style selects, which state it is in, which token has
which value, where focus is held, and which warning was logged. Browser tools show
all of it as unlabeled elements and variables.

The documentation site has an X-ray view that outlines each part. It works only
there. This contract makes the inspector available in an application during
development, and later in Vue DevTools.

## Existing coverage

| Need                          | Today                                                   |
| ----------------------------- | ------------------------------------------------------- |
| Outline and name parts        | `DemoXrayLayer.vue` in the docs, for one demo at a time |
| Stable part and state names   | `data-part` and `data-state`                            |
| Warnings with codes and links | The console and the [warnings page](../warnings.md)     |
| Component tree and props      | Vue DevTools                                            |

The inspector reuses the measuring code of the docs layer. The docs then use the
shared copy, so there is one implementation.

## Contract

### Starting it

```ts
// main.ts
if (import.meta.env.DEV) {
  void import('@ghostvue/vue/xray').then(({ startGhostXray }) => {
    startGhostXray()
  })
}
```

```ts
export interface GhostXrayOptions {
  /**
   * GhostKbd tokens, or `false` for none. A string is one key; an array is a
   * combination. @default ['alt', 'shift', 'g']
   */
  shortcut?: string | readonly string[] | false
}

export interface GhostXray {
  /** Whether the overlay is shown. */
  readonly active: boolean
  toggle(active?: boolean): void
  /** What the panel shows for one element, as plain data. */
  describe(element: Element): GhostXrayPart | undefined
  /** GhostVue warnings since the page loaded, newest first, at most 100. */
  diagnostics(): readonly GhostDiagnostic[]
  /** The container that holds focus now, or `null`. */
  focusTrap(): Element | null
  /** Removes the overlay, listeners and observers. */
  stop(): void
}

export interface GhostXrayPart {
  element: Element
  /** The `data-part` value. */
  part: string
  /** The component it belongs to, such as `select`, when it can be told. */
  scope: string | undefined
  /** `data-*` attributes other than `data-part`. */
  states: Readonly<Record<string, string>>
  /** `role` and `aria-*` attributes. */
  aria: Readonly<Record<string, string>>
  tokens: readonly {
    name: string
    /** Resolved value, or `undefined` when nothing sets the token. */
    value: string | undefined
    /** Selector of the rule that uses it. */
    rule: string
    /**
     * Whether every listed use of this token has a fallback,
     * `var(--ghost-x, …)`. Without a value, it is then not set and not missing.
     * Uses in a pseudo-element count apart from those of the element.
     */
    hasFallback: boolean
  }[]
  /** Stylesheets that the browser did not let the inspector read. */
  unreadableSheets: number
  diagnostics: readonly GhostDiagnostic[]
}

export function startGhostXray(options?: GhostXrayOptions): GhostXray
```

`GhostDiagnostic` is the type that
[`onGhostDiagnostic`](../tooling/diagnostics.md) uses.

It is a separate entry point of `@ghostvue/vue`, not a new package. The start is
explicit; nothing starts by itself. A second call returns the running inspector.
On the server it does nothing.

### What it shows

`Alt+Shift+G` turns the overlay on and off, also while a dialog is open. While it
is on:

- **Parts.** Every visible `[data-part]` in the document is outlined and named,
  such as `select · trigger`. This includes teleported dialogs and menus and open
  shadow roots.
- **One part in detail.** The panel follows the pointer, or keyboard focus after a key
  press. While Shift is held it stays on the current part, so that the pointer can
  reach the panel. It shows the part, its `data-*` states and ARIA attributes, and each
  `--ghost-*` token that a matching style rule uses, with the resolved value and
  the rule. A token without a value is marked as [not set or missing](#not-set). If a stylesheet cannot be
  read because it comes from another origin, the panel says how many.
- **Focus.** The active focus trap and the focused part have their own outline,
  told apart by line style and label, not only by color.
- **Diagnostics.** The GhostVue warnings since the page loaded, newest first, with
  their code, text and link. The last 100 are kept. A warning is attached to a
  component only when it was raised in that component; the others are listed for the
  page. The inspector does not guess.

### Tokens without a value {#not-set}

Many recipes read an optional styling hook with a fallback, such as
`var(--ghost-button-background, …)`. Nothing is wrong when nobody sets it. A token that a
rule reads without a fallback is reported as a gap: that `var()` has no value of its own.

| `value`     | `hasFallback` | The panel and DevTools show |
| ----------- | ------------- | --------------------------- |
| a string    | either        | the value                   |
| `undefined` | `true`        | "not set"                   |
| `undefined` | `false`       | "missing"                   |

- `hasFallback` belongs to the token, not to one rule. It is `true` only when every
  use in the matching rules, the ones that `tokens` lists, has a fallback. One use
  without a fallback makes it `false` in every entry of that token.
- The element and each of its pseudo-elements count apart, because each can have its own
  value. A use in `::before` without a fallback does not make a hook of the element
  "missing".
- A rule in `@container` counts, although nothing tells whether its condition
  holds. When only such a rule has no fallback, "missing" applies while the condition holds.
- An empty fallback, `var(--ghost-x,)`, is a fallback.
- A token inside a fallback is a use of its own. In
  `var(--ghost-a, var(--ghost-b))`, `--ghost-a` has a fallback and `--ghost-b` has none.
  When neither has a value, `--ghost-a` is "not set" and `--ghost-b` is "missing".
- It says what the rules contain, not which fallback the browser took. An unset
  `--ghost-b` is "missing" also while `--ghost-a` has a value, because the gap
  shows as soon as that value is removed. A fallback that is reached through another
  custom property, as in `--x: var(--ghost-a); color: var(--x, red)`, is not followed.
- The value of the fallback is not shown.

### It must not change what it inspects

- The overlay is drawn in the shadow root of a `<div>` that is appended to `<html>`,
  beside `<body>`. An open dialog makes the rest of `body` inert, but not this. It
  takes no layout space, and page styles do not reach it.
- It never moves focus and never closes a dialog or menu. A click in the panel,
  for example on a link, does not count as a click outside: the panel carries
  `data-ghost-live`, the existing mark for such content, on an element inside the
  shadow root, and pressing a link in it does not take focus.
- It adds no attribute or class to a component.
- Outlines are redrawn at most once per frame and only while the overlay is on.

### Nothing in production {#production}

- `@ghostvue/vue` does not import the entry. Only the application's own import in a
  development branch loads it.
- The library needs one small addition, in branches that run only in development:
  warnings and active focus traps are also written to a list on `globalThis` that the
  inspector reads. It is there because the entry is a separate bundle and does not
  share module variables with the library. Production builds drop these branches, as
  they drop the warnings today.
- If the entry is started in a production build by mistake, it logs one error and
  returns an inspector that does nothing.

### Accessibility

The overlay is hidden from assistive technology, so that a developer who uses a
screen reader hears the page as its users do. The same information is available as text: while
the inspector runs, it is also `__GHOST_XRAY__` in the browser console, with
`describe($0)` for the selected element, `diagnostics()` and `focusTrap()`. `stop()`
removes that name.
The shortcut can be changed, because `Alt+Shift` switches the keyboard layout on
some systems.

### Vue DevTools {#devtools}

A second step, as its own entry point:

```ts
import { connectGhostDevtools } from '@ghostvue/vue/devtools'

connectGhostDevtools(app)
```

- Selecting a GhostVue component in DevTools adds a "GhostVue" group to its state:
  parts, tokens and warnings, from the same function as `describe()`. A token without a
  value reads "not set" or "missing", as in the panel. The values are read-only.
- Each call belongs to one application. Two applications on a page do not see each
  other's components.
- It returns nothing. In a production build it does nothing.
- It uses `@vue/devtools-api` `^8.0.0` as an optional peer, and only this entry
  imports it. Importing the entry without that package is a build error that names it.
  Version 9 is a release candidate and is added when it is final.
- Without DevTools open in the browser it does nothing. Reconnecting does not add the group
  twice.
- There is no separate DevTools tab and no timeline in this version.

## Behavior and evidence

| Invariant                                  | Violating example                                                       | Evidence the implementation supplies                                                                                                                                    |
| ------------------------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A production build contains nothing of it. | The warnings list is kept in production.                                | Packed Vite build searched for marker strings, plus the bundle budget. A second fixture that keeps the import must fail the search.                                     |
| Teleported parts are shown.                | Only parts inside `#app` are outlined.                                  | Browser test with an open dialog and a select inside it.                                                                                                                |
| The page does not notice it.               | Clicking a link in the panel closes the menu under inspection.          | Browser test: focus, open state and layout are equal before and after toggling, hovering and clicking a link.                                                           |
| Token values are the ones in use.          | The panel shows the palette value although a nested theme overrides it. | Compare with `getComputedStyle` in a nested theme, and one deliberately missing token.                                                                                  |
| Only a gap is marked as missing.           | An optional hook of a themed button reads "missing".                    | Browser test: read without a fallback in one of two rules, read only with fallbacks, nested fallback, a pseudo-element with its own value, and set. Panel and DevTools. |
| Warnings are complete and not invented.    | A page warning is shown under an unrelated component.                   | One warning raised in setup, one from an event, one before the inspector started, and one focus trap, all with the packed package.                                      |
| `stop()` leaves nothing behind.            | A listener still answers the shortcut.                                  | Count listeners, observers and nodes after `stop()` and after a hot reload.                                                                                             |
| DevTools and overlay agree.                | Two implementations round a value differently.                          | Integration test that compares both for the same component, with two applications on the page.                                                                          |

## Compatibility

Additive minor release for `@ghostvue/vue`: two entry points and one optional peer.
The text and layout of the overlay are not a public API. `describe()` and its types
are, and are marked experimental in the first release.

`hasFallback` is a new field of an object that only the inspector creates, so code that
reads it keeps working. `value` stays `undefined` in both cases. In the DevTools
group, a token without a value becomes one of the two texts instead of `undefined`. The
guides to [X-Ray](../tooling/x-ray.md#rules) and [DevTools](../tooling/devtools.md#rules)
change with the implementation.

Supported browsers are the ones GhostVue supports. Reading the rules that match an
element depends on the browser's stylesheet API, so tokens are tested in all three
engines.

## Declined

| Capability                              | Reason                                                                      |
| --------------------------------------- | --------------------------------------------------------------------------- |
| Editing tokens or states from the panel | Browser tools do it. An inspector that edits is hard to trust.              |
| Starting automatically in development   | It would add code and a global shortcut that nobody asked for.              |
| A new package                           | A separate entry point costs users the same and needs no new release setup. |
| A browser extension                     | A second product to publish and keep in step.                               |
| Accessibility audits                    | axe does this.                                                              |
