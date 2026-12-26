# GhostFloatingActionBar

`GhostFloatingActionBar` shows actions for a selection, such as "3 selected:
Move, Delete", and keeps them in view while a long collection scrolls. Import it
from `@ghostvue/themes` for the default look, or see
[Advanced: headless composition](#advanced-headless-composition).

```vue
<FileGrid v-model:selected="selected" />
<GhostFloatingActionBar :open="selected.length > 0" label="File actions">
  <template #summary>{{ selected.length }} selected</template>
  <GhostButton @click="archive">Archive</GhostButton>
  <GhostButton @click="selected = []">Clear selection</GhostButton>
</GhostFloatingActionBar>
```

Use it for card grids, file lists, trees, boards and your own tables.

::: tip For a data table
`GhostDataTablePreset` has a place for this already. Start with its
[`#bulkActions` slot](./data-table.md#preset-layout-slots) and put a
[`GhostToolbar`](./toolbar.md) in it.
:::

## Files in a folder {#basic-use}

<GhostExample id="floating-action-bar/file-grid" />

The bar does not know what is selected. Set `open` from your selection, and give
the user a way to clear it, because the bar has no close button of its own.
`Escape` does nothing for the same reason.

Put the bar **after** the collection and **inside** the element that scrolls. It
is rendered where you write it, so it comes after the collection in the Tab
order, and at the end of the content it rests below the last item instead of on
top of it.

Keep `open` true until an action has finished. A
[confirmation](./alert-dialog.md) that an action needs goes outside the bar, as
in this example, because the bar goes away while the dialog is still closing.

## Where focus goes {#focus}

Opening the bar never moves focus, because the user is still selecting. When the
bar closes with focus inside, focus goes to the first of these that is still
there:

1. the element that `returnFocus` returns;
2. the element that had focus before it entered the bar;
3. the nearest focusable element before the bar in the document.

Focus in a menu or dialog that was opened from the bar counts as inside, so
Delete, confirm and gone also ends on a usable element. If your own handler has
already moved focus, it stays there.

While the bar is open, it reserves its height as bottom scroll padding on the
element that scrolls, so the browser never leaves the focused element under it.
Your own `scroll-padding-bottom` still counts, and comes back when the bar
closes. It is also back while focus is in the bar itself, so the collection does
not move when the user goes to an action. A widget that moves focus without scrolling has to reveal its items
itself, as `GhostBoard` does.

## A shortcut to the actions {#shortcut}

<GhostExample id="floating-action-bar/shortcut" />

In a list with many Tab stops the bar can be far away. Add a shortcut of your own
that calls the bar's `focus()`, and tell users about it. `focus()` does nothing
while the bar is closed.

This example also uses `returnFocus`. After Archive it returns the message that
took the place of the first archived one, and after Clear it returns `null`, so
focus goes back to where it came from.

## Text {#themed-use}

<!-- @generated docs-api:themes/ghost-floating-action-bar begin -->

<!-- Source: packages/themes/manifests/ghost-floating-action-bar.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostFloatingActionBar` API, which it forwards.

<!-- @generated docs-api:themes/ghost-floating-action-bar end -->

`messages.opened` replaces "File actions available", which a screen reader hears
once each time the bar appears. It is not repeated for each further item. To
announce the count, do that with your selection.

The themed bar is centered, wraps its controls on narrow screens and keeps clear
of the bottom safe area of a phone. Attributes such as `class` and `id` go to the
bar.

Importing from `@ghostvue/themes` loads every style it needs. If you import it
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css` and
`@ghostvue/themes/recipes/floating-action-bar.css`, and the recipes of the
controls you put in it. See
[which import each recipe needs](/themes/default#recipe-imports).

## Accessibility

- The controls are in a toolbar, named by `label` and described by the `summary`
  slot. It is one Tab stop: arrow keys, `Home` and `End` move between the
  controls, as in [`GhostToolbar`](./toolbar.md).
- The bar is announced when it opens, but not when the page loads with it open.
- It is `inert` as soon as it closes, also while it fades out.

NVDA and VoiceOver checks have not been done yet. The server renders the bar when
`open` is true.

See the [GhostFloatingActionBar specification](/specs/floating-action-bar) for
the complete contract.

## Advanced: headless composition {#advanced-headless-composition}

`GhostFloatingActionBar` from `@ghostvue/vue` has the same behavior and no
styles. Position it yourself, for example with `position: sticky` and `bottom`.
The reserved space includes the distance that `bottom` sets.

<GhostExample id="floating-action-bar/headless" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-floating-action-bar begin -->

<!-- Source: styling in packages/vue/manifests/ghost-floating-action-bar.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                | Hook                  | Description                                                                         |
| ------------------------ | --------------------- | ----------------------------------------------------------------------------------- |
| `GhostFloatingActionBar` | `data-part="root"`    | The bar, with class ghost-floating-action-bar. Consumer attributes land here.       |
| `GhostFloatingActionBar` | `data-part="summary"` | Text before the toolbar, rendered only with the summary slot.                       |
| `GhostFloatingActionBar` | `data-part="toolbar"` | The toolbar around the controls.                                                    |
| `GhostFloatingActionBar` | `data-part="status"`  | Visually hidden status that announces the bar. Always rendered, beside the bar.     |
| `GhostFloatingActionBar` | `data-state="open"`   | Applied on data-state of the bar while it is open.                                  |
| `GhostFloatingActionBar` | `data-state="closed"` | Applied on data-state of the bar while its exit motion runs. The bar is inert then. |

<!-- @generated docs-api:styling/ghost-floating-action-bar end -->

## API

<!-- @generated docs-api:vue/ghost-floating-action-bar begin -->

<!-- Source: packages/vue/manifests/ghost-floating-action-bar.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                      | Default  | Description                                                                                                                                                |
| ------------- | ----------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`       | `string`                                  | Required | Names the toolbar inside the bar. Also used in the announcement.                                                                                           |
| `messages`    | `Partial<GhostFloatingActionBarMessages>` | `"{}"`   | Text overrides, merged over the defaults.                                                                                                                  |
| `open`        | `boolean`                                 | Required | Whether the bar is shown. Derive it from your selection, such as `selected.length > 0`. The bar never changes it.                                          |
| `returnFocus` | `(() => HTMLElement \| null)`             | —        | Resolves the element that receives focus when the bar closes with focus inside. Return `null` to use the element that had focus before it entered the bar. |

| Slot      | Slot props | Description                                                        |
| --------- | ---------- | ------------------------------------------------------------------ |
| `default` | —          | The controls, inside the toolbar.                                  |
| `summary` | —          | Text before the toolbar, such as the count. Describes the toolbar. |

<!-- @generated docs-api:vue/ghost-floating-action-bar end -->
