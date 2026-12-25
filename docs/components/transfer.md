# GhostTransfer

`GhostTransfer` assigns items by moving them between two lists that stay in view,
such as available and granted permissions. Import it from `@ghostvue/themes` for
the layout, or from `@ghostvue/vue` for your own.

## Assign permissions {#themed-use}

<GhostExample id="transfer/permissions" />

```vue
<GhostTransfer
  v-model="granted"
  :items="permissions"
  source-label="Available permissions"
  target-label="Granted permissions"
  aria-labelledby="permissions-heading"
/>
```

`v-model` holds the values in the target list. Name the whole control with
`aria-label` or `aria-labelledby`; the two labels name the lists.

People mark items first. A move then takes the marked items of one list. Marks
are temporary, so they are not part of `v-model` and are not submitted.

## Items {#items}

Each item has a unique `value`, a `label` and an optional `disabled`. If a value
repeats, only its first item is shown, and development builds log
[GHOST194](../warnings.md#ghost194).

- Both lists keep the order of `items`. People cannot reorder them.
- A disabled item stays on its side. In the target list it still counts as
  assigned.
- A value in `v-model` without an item is not shown, but moves keep it and the
  form submits it. An assignment is therefore not lost while items load.

## Filter long lists {#filter}

<GhostExample id="transfer/team-members" />

`filterable` adds a field above each list. It searches labels; pass `filter` for
your own rule, as here to search roles too.

A move takes only what the filter shows. Marks on hidden items wait until they
are visible again: the button counts what will move, and the text beside the
heading counts all marks.

The `item` slot replaces the label of an option and receives your item with its
own fields. Do not put links or buttons in it.

## In a form {#form}

<GhostExample id="transfer/form" />

With `name`, the form submits one entry per target value. A reset returns to
`defaultValue` and clears marks and filters. A `fieldset disabled` around the
component disables the lists too.

For a required choice, check the values yourself and set `invalid`, which marks
the target list as invalid for screen readers. Show the reason next to it.

## Save each move on the server {#save-on-the-server}

Update your value when `update:modelValue` arrives, and set the old one again if
the server refuses. If you wait for the server first, the items stay where they
are until you update the value. That later change is not announced, so report the
result yourself.

## Translate it {#translate}

```vue
<GhostTransfer
  :messages="{
    add: (count) => t('transfer.add', { count }),
    remove: (count) => t('transfer.remove', { count }),
    added: (count, list) => t('transfer.added', { count, list }),
    removed: (count, list) => t('transfer.removed', { count, list }),
    filterLabel: (list) => t('transfer.filter', { list }),
    filterResults: (count) => t('transfer.results', { count }),
    count: (marked, total) => t('transfer.count', { marked, total }),
    empty: t('transfer.empty'),
    noMatches: t('transfer.noMatches'),
  }"
/>
```

## Keyboard and screen readers {#keyboard-and-screen-readers}

| Focus  | Key                                 | Result                                                   |
| ------ | ----------------------------------- | -------------------------------------------------------- |
| List   | `ArrowDown` / `ArrowUp`             | Focuses the next or previous item. `Home` and `End` work |
| List   | `Space`                             | Marks the item, or takes the mark away                   |
| List   | `Shift+ArrowDown` / `Shift+ArrowUp` | Moves focus and toggles the mark there                   |
| List   | `Ctrl+A` (`Cmd+A` on macOS)         | Marks all visible items                                  |
| List   | `Enter`                             | Moves the marked items, or the focused one without marks |
| Button | `Enter` / `Space`                   | Moves the marked items of its list                       |
| Filter | `Escape`                            | Clears the filter                                        |

- Lists also support the other keys of [GhostListbox](./listbox.md), such as
  typing the first letters of an item.
- After `Enter`, focus goes to the next item of the same list. After a button, it
  stays on the button.
- A screen reader hears "2 added to Granted permissions."
- On touch screens, a tap marks an item and the buttons move the marks.

NVDA with Firefox, and VoiceOver with Safari, have not been checked by hand yet.
See the [GhostTransfer specification](/specs/transfer) for the full contract.

## When not to use it

- **When only the chosen items matter.** A multiple
  [GhostCombobox](./combobox.md) takes less space.
- **When people compare several columns to decide.** Use a
  [GhostDataTable](./data-table.md) with row selection.
- **For thousands of items.** It renders every item and is made for up to a few
  hundred.

## Advanced: headless use {#advanced-headless-use}

<GhostExample id="transfer/headless" />

`GhostTransfer` from `@ghostvue/vue` renders both lists and the buttons without
styles. Marked options have `aria-selected="true"`. Show the mark with more than
a color.

## Styling hooks

<!-- @generated docs-api:styling/ghost-transfer begin -->

<!-- Source: styling in packages/vue/manifests/ghost-transfer.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                       | Description                                                       |
| --------------- | -------------------------- | ----------------------------------------------------------------- |
| `GhostTransfer` | `data-part="root"`         | The group around both lists.                                      |
| `GhostTransfer` | `data-part="source"`       | The available items: heading, count, filter and list.             |
| `GhostTransfer` | `data-part="target"`       | The assigned items, built like source.                            |
| `GhostTransfer` | `data-part="heading"`      | Visible name of a list.                                           |
| `GhostTransfer` | `data-part="count"`        | How many items of a list are marked.                              |
| `GhostTransfer` | `data-part="filter"`       | The filter field. Absent without filterable.                      |
| `GhostTransfer` | `data-part="list"`         | Box around a GhostListbox and its empty text.                     |
| `GhostTransfer` | `data-part="item"`         | Content of one option.                                            |
| `GhostTransfer` | `data-part="empty"`        | Text of a list that shows no items.                               |
| `GhostTransfer` | `data-part="actions"`      | Box around the two move buttons.                                  |
| `GhostTransfer` | `data-part="add"`          | GhostButton that moves marked items into the target list.         |
| `GhostTransfer` | `data-part="remove"`       | GhostButton that moves marked items out of the target list.       |
| `GhostTransfer` | `data-disabled` (presence) | The transfer is disabled, by its prop or by a fieldset around it. |
| `GhostTransfer` | `data-invalid` (presence)  | The invalid prop is set.                                          |

<!-- @generated docs-api:styling/ghost-transfer end -->

## API

<!-- @generated docs-api:vue/ghost-transfer begin -->

<!-- Source: packages/vue/manifests/ghost-transfer.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                                        | Default  | Description                                                              |
| -------------- | ------------------------------------------- | -------- | ------------------------------------------------------------------------ |
| `defaultValue` | `readonly string[]`                         | —        | Initial uncontrolled values and form reset baseline. Copied at setup.    |
| `disabled`     | `boolean`                                   | `false`  | Disables lists, filters and buttons. Nothing is submitted.               |
| `filter`       | `((item: TItem, query: string) => boolean)` | —        | Matching rule. Defaults to labels that contain the query, ignoring case. |
| `filterable`   | `boolean`                                   | `false`  | Shows a filter field above each list.                                    |
| `form`         | `string`                                    | —        | Id of an external form.                                                  |
| `invalid`      | `boolean`                                   | `false`  | Marks the target list as invalid.                                        |
| `items`        | `readonly TItem[]`                          | Required | Every item of both lists, in the order they are shown.                   |
| `messages`     | `Partial<GhostTransferMessages>`            | —        | Text overrides.                                                          |
| `modelValue`   | `readonly string[]`                         | —        | Controlled values in the target list.                                    |
| `name`         | `string`                                    | —        | Submits one entry per target value under this form field name.           |
| `sourceLabel`  | `string`                                    | Required | Visible heading and accessible name of the source list.                  |
| `targetLabel`  | `string`                                    | Required | Visible heading and accessible name of the target list.                  |

| Slot   | Slot props                                                  | Description                                                              |
| ------ | ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| `item` | `item: TItem`, `marked: boolean`, `side: GhostTransferSide` | Content of an option. Must not contain links, buttons or other controls. |

<!-- @generated docs-api:vue/ghost-transfer end -->

<!-- @generated docs-api:themes/ghost-transfer begin -->

<!-- Source: packages/themes/manifests/ghost-transfer.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostTransfer` API, which it forwards:

| Prop   | Type           | Default | Description                            |
| ------ | -------------- | ------- | -------------------------------------- |
| `size` | `'sm' \| 'md'` | `"md"`  | Size of the filter fields and buttons. |

<!-- @generated docs-api:themes/ghost-transfer end -->
