# Inspect a page with X-Ray

Ghost X-Ray draws an outline around every part of the GhostVue components on
your page. For one part at a time it shows its states, the theme tokens that style
it, and its warnings. It answers questions such as "what do I select to style
this?" and "why does this token do nothing?" without leaving the application.

To see the same in Vue DevTools, [connect it](./devtools.md).

It is for development. The API is experimental in this release: names can still
change.

## Start it {#start}

Add this to the file that mounts your application:

```ts
// main.ts
if (import.meta.env.DEV) {
  void import('@ghostvue/vue/xray').then(({ startGhostXray }) => {
    startGhostXray()
  })
}
```

In Nuxt, use a plugin that runs only in the browser:

```ts
// plugins/ghost-xray.client.ts
export default defineNuxtPlugin(async () => {
  if (import.meta.dev) {
    const { startGhostXray } = await import('@ghostvue/vue/xray')
    startGhostXray()
  }
})
```

Then press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>G</kbd> on the page. The same keys
turn it off.

A production build drops the branch, and with it the import. If you
start X-Ray without the condition, a production page logs one error and shows
nothing.

## Read the page {#read}

- **Dashed outlines** are parts, named like `select · trigger`: the
  component and the value of `data-part`. Open dialogs, menus and shadow roots are
  included.
- **The solid blue outline** labeled "focus" is the part with keyboard focus.
- **The double blue outline** labeled "focus trap" is the dialog or other
  surface that focus cannot leave.

The panel in the corner describes the part under the pointer. After a key press it
describes the part with focus.

| Section                     | Content                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------- |
| Warnings of this component  | What it reported while it was set up, with a link to the [explanation](../warnings.md) |
| State                       | The `data-*` attributes, to use in a selector such as `[data-state='open']`            |
| Accessibility               | `role` and the `aria-*` attributes                                                     |
| Tokens                      | Each `--ghost-*` token that a style rule for this part uses, its value, and the rule   |
| Other warnings on this page | Every other GhostVue warning, newest first                                             |

Hold <kbd>Shift</kbd> to keep the part while you move the pointer into the
panel, for example to scroll it or to open a link. Without
<kbd>Shift</kbd>, the panel moves out of the way.

Using X-Ray does not move focus and does not close an open menu or dialog.

## Use it from the console {#console}

While it runs, the inspector is `__GHOST_XRAY__` in the browser console. This is also
the way to use it with a screen reader, because the overlay is hidden from
assistive technology.

```js
__GHOST_XRAY__.describe($0) // The element that is selected in the inspector
__GHOST_XRAY__.diagnostics() // Warnings since the page loaded, newest first
__GHOST_XRAY__.focusTrap() // The element that holds focus, or null
__GHOST_XRAY__.toggle() // The overlay, on or off
```

`startGhostXray()` returns the same object. A second call returns the
inspector that already runs, and `stop()` removes it from the page.

## Change the shortcut {#shortcut}

<kbd>Alt</kbd>+<kbd>Shift</kbd> switches the keyboard layout on some
systems. Pass other keys, with the names that
[GhostKbd](../components/kbd.md) uses, or `false` for no shortcut:

```ts
startGhostXray({ shortcut: ['mod', 'shift', 'x'] })
```

## Good to know {#rules}

- **"missing" next to a token** means that nothing sets it for this part, and that a
  rule reads it without a fallback. The usual causes are a typing error, a theme
  stylesheet that is not loaded, or a part outside of the themed area.
- **"not set" next to a token** is no error. It is an optional setting such as
  `--ghost-button-background`: every rule that reads it has a fallback, which
  applies until you set the token. In `describe()`, such a token has no `value`, and
  `hasFallback` is `true`.
- **A rule that starts with `@container`** is listed with its condition, because a browser
  does not say whether the condition holds.
- **A warning under "Other warnings"** can still come from the part you look at. X-Ray
  attaches a warning to a component only when it was raised while Vue set
  that component up or rendered it. After an event nothing tells where it came from.
- **Styles from another origin** can be closed to scripts. The panel says how
  many stylesheets it could not read.
- X-Ray keeps the last 100 warnings. To fail a test on a warning, use
  [`onGhostDiagnostic`](./diagnostics.md).
