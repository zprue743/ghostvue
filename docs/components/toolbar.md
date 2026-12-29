# GhostToolbar

`GhostToolbar` groups related controls into a single `role="toolbar"` container
with roving tabindex and arrow-key movement. Import it from `@ghostvue/vue` for
headless use, or from `@ghostvue/themes` for a default flex layout.

## Document formatting toolbar

<GhostExample id="toolbar/editor-actions" />

A single `Tab` stop enters the `GhostToolbar` and arrow keys move focus
across formatting and clear actions, separated by a semantic vertical
`GhostSeparator`.

## Grouped actions

<GhostExample id="toolbar/deployment-actions" />

Wrap related controls in an element with `role="group"` and an `aria-label`.
The themed toolbar gives each group the toolbar's own spacing, sets groups
apart with a wider gap, and wraps a whole group to the next line before it
splits one. Groups don't change the keyboard: the toolbar is still one `Tab`
stop, and arrow keys move across groups and skip disabled actions.

## API

<!-- @generated docs-api:vue/ghost-toolbar begin -->

<!-- Source: packages/vue/manifests/ghost-toolbar.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                                               | Default        | Description                                                                                                |
| ------------- | ------------------------------------------------------------------ | -------------- | ---------------------------------------------------------------------------------------------------------- |
| `as`          | `GhostToolbarElement` `'div' \| 'footer' \| 'header' \| 'section'` | `"div"`        | Root element tag for the toolbar container.                                                                |
| `dir`         | `GhostToolbarDirection` `'ltr' \| 'rtl'`                           | —              | Explicit text direction for horizontal arrow keys. When omitted, they follow the computed CSS `direction`. |
| `label`       | `string`                                                           | —              | Accessible name via aria-label when a visible label element is not used.                                   |
| `loop`        | `boolean`                                                          | `true`         | Wrap arrow and Home/End movement from last enabled item to first.                                          |
| `orientation` | `GhostToolbarOrientation` `'horizontal' \| 'vertical'`             | `"horizontal"` | Toolbar layout and roving arrow axis. Sets aria-orientation when vertical.                                 |

| Slot      | Slot props | Description                                                         |
| --------- | ---------- | ------------------------------------------------------------------- |
| `default` | —          | Toolbar items such as GhostButton, GhostSwitch, and GhostSeparator. |

<!-- @generated docs-api:vue/ghost-toolbar end -->

<!-- @generated docs-api:themes/ghost-toolbar begin -->

<!-- Source: packages/themes/manifests/ghost-toolbar.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostToolbar` API, which it forwards.

<!-- @generated docs-api:themes/ghost-toolbar end -->

Native attributes and listeners fall through to the root. There is no v-model.
`defineExpose` provides `element`, `focus()`, and `blur()` on the toolbar root.

## Vertical layout

<GhostExample id="toolbar/themed" />

Use `orientation="vertical"` for a column of tools. In the annotation example,
`ArrowDown` focuses **Highlight** and `Enter` applies it. **Clear** belongs
to a separate group and the horizontal separator is skipped by arrow keys.

## Separators

Use a vertical separator in a horizontal toolbar and a horizontal separator
in a vertical toolbar. Set `:decorative="false"` when the separator marks a
meaningful grouping, as in the document formatting and annotation examples.

## Themed use

The themed wrapper adds a wrapping flex row or column under `.ghost-theme` or
`.ghost-themed-scope`, so an application toolbar needs no layout CSS of its
own. A `role="group"` child is laid out the same way. Components that render
their own group, such as `GhostToggleGroup`, keep their own layout. To change
the spacing, set `gap` in a class on the toolbar or on the group. See the [default theme guide](../themes/default.md).

## Advanced: headless composition

### Basic use

<GhostExample id="toolbar/basic" />

The default slot accepts focusable controls such as `GhostButton` and
`GhostSwitch`. Arrow keys skip disabled items. The following examples show a
custom vertical layout and separators with consumer CSS.

<GhostExample id="toolbar/vertical" />

<GhostExample id="toolbar/separators" />

To attach the same roving focus behavior to a native host, pass a template ref
as `element` to the composable.

<GhostExample id="toolbar/composable" />

## Styling

The unstyled root uses class `ghost-toolbar`, `data-part="root"`,
`data-ghost-toolbar`, and `data-orientation`. Recipe CSS targets flex direction
from `data-orientation`.

<!-- @generated docs-api:styling/ghost-toolbar begin -->

<!-- Source: styling in packages/vue/manifests/ghost-toolbar.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component      | Hook                                         | Description                                       |
| -------------- | -------------------------------------------- | ------------------------------------------------- |
| `GhostToolbar` | `data-part="root"`                           | Toolbar container with role=toolbar.              |
| `GhostToolbar` | `data-orientation`: `horizontal`, `vertical` | Resolved orientation on the root. Always present. |

<!-- @generated docs-api:styling/ghost-toolbar end -->

## Accessibility

Follow the WAI-ARIA APG
[Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/). Name the
bar with `label` or `aria-labelledby`. Tab enters the group at the current roving
item; arrow keys move among enabled controls; Tab moves focus out of the group.
