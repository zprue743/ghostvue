# GhostTreeSelect

`GhostTreeSelect` is a form field for one choice from a hierarchy: a category, a
folder, a team. The closed field shows the choice, and the open one a search
field and a tree. Import it from `@ghostvue/themes` for the styled field, or from
`@ghostvue/vue` for your own.

## Category field {#themed-use}

<GhostExample id="tree-select/category-field" />

```vue
<GhostTreeSelect
  v-model="category"
  :items="categories"
  name="category"
  placeholder="Choose a category"
>
  <GhostTreeSelectTrigger aria-label="Category">
    <GhostTreeSelectValue />
  </GhostTreeSelectTrigger>
  <GhostTreeSelectContent />
</GhostTreeSelect>
```

A press on a row chooses it, branches included. A press on the mark in front of a
branch only opens or closes it. When the field opens, the branches around the
current choice open too.

`name`, `form`, `required`, `disabled` and `invalid` work as on a
[GhostSelect](./select.md): one value is submitted, and a form reset restores
`default-value`.

Without a `default-value`, a form reset clears the field, so its `v-model` type is
`string | undefined`. With a string `default-value` a reset restores that string,
so the type narrows to `string`: `<GhostTreeSelect v-model="team" default-value="a">`
binds to a `ref<string>`. For a field that can be empty, keep
`ref<string | undefined>`. If the default itself can be `undefined`, TypeScript
only keeps the wide type with `exactOptionalPropertyTypes`, so pass a value that
is always a string or leave `default-value` out.

The styled parts use the recipes of the select, the input and the tree. If you
import theme CSS per component, add `select.css`, `input.css`, `tree.css` and
`tree-select.css`.

The themed list opens 6px from its trigger, lined up with its start edge (the right
edge in RTL). Set `placement` or `offset` on `GhostTreeSelectContent` to move it.

## Items {#items}

```ts
const categories = [
  {
    value: 'home',
    label: 'Home',
    children: [
      { value: 'kitchen', label: 'Kitchen' },
      { value: 'lighting', label: 'Lighting' },
    ],
  },
  { value: 'archive', label: 'Archive', disabled: true },
]
```

Items show in the order of the arrays. Map your own data to this shape first.
Every `value` must be unique in the whole tree. If one repeats, only its first
item shows, and development builds log [GHOST196](../warnings.md#ghost196).

The choice never changes because `items` changes. A value without an item stays
chosen and is still submitted, with the last label the field knew for it, else
the value itself.

## Show the path and your own rows {#path}

<GhostExample id="tree-select/path-display" />

The `value` slot receives the `path` from the root to the choice, and the `item`
slot renders the content of a row. Both are slots of `GhostTreeSelect`, so they
know the type of your items. Extend `GhostTreeSelectItem` for extra fields and
declare `children` with your own type.

The same name can appear in several branches, as "Drafts" does here. Put the
path into `value` to keep the values unique.

Do not put buttons or links into a row.

## Only items at the end {#leaf-only}

<GhostExample id="tree-select/leaf-only" />

With `leaf-only`, a branch cannot be chosen. `Enter` or a press anywhere on its
row opens or closes it.

This field also sets `:searchable="false"`, which suits short trees: on a phone
the search field opens the on-screen keyboard.

## Load children when a branch opens {#load-children}

<GhostExample id="tree-select/load-children" />

Give a branch `hasChildren` until its `children` are there. `toggle` fires when
someone opens or closes a branch, also during a search. Set `loading` on the item
while you fetch, then put the children into the same item. A late answer cannot
end up in another branch or move focus.

`toggle` does not fire for branches that start open, or that open to show the
choice. Load those yourself.

The search only finds items that are loaded. To search everything, ask the
server.

## Search {#search}

A search shows the matching items and the branches that lead to them. A found
branch is closed at first; open it to see everything below it. Clearing the text,
or closing the field, brings back the tree as it was.

By default an item matches when its label contains the text, ignoring case. Pass
`filter` for another rule. It receives the text without spaces around it.

### Search on a server {#server-search}

<GhostExample id="tree-select/server-search" />

Handle `update:search`, set `loading` in the same step, and replace `items` when
the answer arrives. Return the matches together with their parents. The server
has already filtered, so `filter` returns `true`.

While `loading` is set, the tree keeps its last view. Drop answers to older
questions yourself, as this example does with a counter.

## Translate it {#translate}

```vue
<GhostTreeSelect
  :items="categories"
  :messages="{
    search: t('tree.search'),
    tree: t('tree.options'),
    loading: t('tree.loading'),
    empty: t('tree.empty'),
    noMatches: t('tree.noMatches'),
    matches: (count) => t('tree.matches', { count }),
    required: t('tree.required'),
  }"
/>
```

## Keyboard and screen readers {#keyboard-and-screen-readers}

| Focus on     | Key                                         | Result                                                                     |
| ------------ | ------------------------------------------- | -------------------------------------------------------------------------- |
| Field        | `Enter` / `Space` / `ArrowDown` / `ArrowUp` | Opens it                                                                   |
| Search field | `ArrowDown` / `Enter`                       | Goes to the first match. Without a text, only `ArrowDown` goes to the tree |
| Tree         | Arrow keys, `Home`, `End`, `*`, letters     | Move, and open or close branches, as in a [GhostTree](./tree.md)           |
| Tree         | `Enter` / `Space`                           | Chooses the item and closes. With `leaf-only`, opens or closes a branch    |
| Search, tree | `Tab` / `Shift+Tab`                         | Go between the two, then on from the field, which closes it                |
| Search, tree | `Escape`                                    | Closes without a change, also with a text in the search field              |

- Name the trigger with `aria-label`, `aria-labelledby` or a `GhostField` label.
  The open content takes the same name. With a plain `<label for>`, also set
  `aria-label` on `GhostTreeSelectContent`.
- A screen reader hears the field as a combobox with the choice as its value,
  and the number of matches while you search.
- `Enter` in the search field never submits the form around it, and the search
  text is not submitted.

NVDA with Firefox, VoiceOver with Safari, and VoiceOver on iOS have not been
checked by hand yet. See the [GhostTreeSelect specification](/specs/tree-select)
for the full contract.

## When not to use it

- **For one level of groups.** Use a [GhostSelect](./select.md) with groups.
- **When people know the name and not the place.** A
  [GhostCombobox](./combobox.md) finds it in a flat list with fewer keys.
- **When the tree is always visible.** Use a [GhostTree](./tree.md).
- **For several choices.** The field holds one value.

It is meant for up to about a thousand loaded items. Load more on demand.

## Advanced: headless use {#advanced-headless-use}

<GhostExample id="tree-select/headless" />

The parts from `@ghostvue/vue` have the same behavior without styles. Draw the
mark of a branch on `[data-part="toggle"]`, which is empty, and indent rows with
`--ghost-tree-level`.

While it is open the content carries
`--ghost-tree-select-available-height`, the room between the field and the edge
of the window. Cap its `max-block-size` with it and let it scroll, as the
example does, so a long tree or large text stays inside the window.

## Styling hooks

<!-- @generated docs-api:styling/ghost-tree-select begin -->

<!-- Source: styling in packages/vue/manifests/ghost-tree-select.manifest.json, packages/vue/manifests/ghost-tree-select-content.manifest.json, packages/vue/manifests/ghost-tree-select-trigger.manifest.json, packages/vue/manifests/ghost-tree-select-value.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                | Hook                                   | Description                                                                                                                               |
| ------------------------ | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostTreeSelectContent` | `data-part="content"`                  | The floating dialog. data-placement names the resolved side.                                                                              |
| `GhostTreeSelectContent` | `data-part="search"`                   | The search field, a GhostInput. Absent without searchable.                                                                                |
| `GhostTreeSelectContent` | `data-part="tree"`                     | Scroll container around a GhostTree, whose items and rows have the hooks of GhostTreeItem and GhostTreeTrigger. Absent without rows.      |
| `GhostTreeSelectContent` | `data-part="toggle"`                   | Empty mark of a branch that only opens or closes it. Draw it yourself; its data-state is open or closed.                                  |
| `GhostTreeSelectContent` | `data-part="label"`                    | The label, or the item slot.                                                                                                              |
| `GhostTreeSelectContent` | `data-part="loading"`                  | Text while the tree, or the children of a branch, are loading.                                                                            |
| `GhostTreeSelectContent` | `data-part="empty"`                    | Text while there is nothing to show.                                                                                                      |
| `GhostTreeSelectContent` | `data-state="open"`                    | On the content, and on the row and the mark of an open branch.                                                                            |
| `GhostTreeSelectContent` | `data-state="closed"`                  | On the row and the mark of a closed branch.                                                                                               |
| `GhostTreeSelectContent` | `data-match` (presence)                | Present on an item that matches the search.                                                                                               |
| `GhostTreeSelectContent` | `data-selected` (presence)             | Present on the chosen item and its row.                                                                                                   |
| `GhostTreeSelectContent` | `data-disabled` (presence)             | Present on an item that cannot be chosen, and its row.                                                                                    |
| `GhostTreeSelectContent` | `--ghost-tree-select-available-height` | Set by the component while open: room in pixels for the popup on the side it opened on. Cap its max-block-size with it and let it scroll. |
| `GhostTreeSelectTrigger` | `data-part="trigger"`                  | The combobox, a button by default.                                                                                                        |
| `GhostTreeSelectTrigger` | `data-state="open"`                    | The content is open.                                                                                                                      |
| `GhostTreeSelectTrigger` | `data-state="closed"`                  | The content is closed.                                                                                                                    |
| `GhostTreeSelectTrigger` | `data-disabled` (presence)             | Present while the field or the trigger is disabled.                                                                                       |
| `GhostTreeSelectValue`   | `data-part="value"`                    | The text element.                                                                                                                         |
| `GhostTreeSelectValue`   | `data-state="checked"`                 | There is a choice.                                                                                                                        |
| `GhostTreeSelectValue`   | `data-placeholder` (presence)          | Present while there is no choice.                                                                                                         |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-tree-select end -->

The items and rows of the tree have the [hooks of `GhostTree`](./tree.md#styling-hooks):
`data-part="item"` for an item with everything below it, and `data-part="trigger"`
for its row.

## API

<!-- @generated docs-api:vue/ghost-tree-select begin -->

<!-- Source: packages/vue/manifests/ghost-tree-select.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                                                               | Default  | Description                                                                                                                              |
| ----------------- | ------------------------------------------------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultExpanded` | `readonly string[]`                                                | `"[]"`   | Initial expanded branches.                                                                                                               |
| `defaultOpen`     | `boolean`                                                          | `false`  | Initial open state.                                                                                                                      |
| `defaultSearch`   | `string`                                                           | `""`     | Initial search text.                                                                                                                     |
| `defaultValue`    | `string`                                                           | —        | Initial uncontrolled value. A form reset restores the current one, also in controlled mode. A string narrows the v-model type to string. |
| `disabled`        | `boolean`                                                          | `false`  | Disables the field. Nothing is submitted.                                                                                                |
| `expanded`        | `readonly string[]`                                                | —        | Controlled values of the expanded branches.                                                                                              |
| `filter`          | `((item: GhostTreeSelectItemOf<TItem>, query: string) => boolean)` | —        | Whether an item matches. Defaults to labels that contain the query, ignoring case.                                                       |
| `form`            | `string`                                                           | —        | Id of an external form.                                                                                                                  |
| `invalid`         | `boolean`                                                          | `false`  | Marks the trigger as invalid.                                                                                                            |
| `items`           | `readonly TItem[]`                                                 | Required | Root items, shown in array order.                                                                                                        |
| `leafOnly`        | `boolean`                                                          | `false`  | Only items without children can be chosen.                                                                                               |
| `loading`         | `boolean`                                                          | `false`  | The whole tree, or a server search, is loading.                                                                                          |
| `messages`        | `Partial<GhostTreeSelectMessages>`                                 | —        | Text overrides.                                                                                                                          |
| `modelValue`      | `string`                                                           | —        | Controlled value of the chosen item.                                                                                                     |
| `name`            | `string`                                                           | —        | Form field name.                                                                                                                         |
| `open`            | `boolean`                                                          | —        | Controlled open state.                                                                                                                   |
| `placeholder`     | `string`                                                           | —        | Text of GhostTreeSelectValue without a choice.                                                                                           |
| `required`        | `boolean`                                                          | `false`  | Native validation. Needs `name`.                                                                                                         |
| `search`          | `string`                                                           | —        | Controlled search text.                                                                                                                  |
| `searchable`      | `boolean`                                                          | `true`   | Shows the search field.                                                                                                                  |

| Event    | Payload                                 | Description                                                   |
| -------- | --------------------------------------- | ------------------------------------------------------------- |
| `toggle` | `{ value: string; expanded: boolean; }` | The user opened or closed a branch, with or without a search. |

| Slot      | Slot props                                                                                                          | Description                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `default` | —                                                                                                                   | GhostTreeSelectTrigger and GhostTreeSelectContent.                      |
| `item`    | `expanded: boolean`, `item: GhostTreeSelectItemOf<TItem>`, `level: number`, `match: boolean`, `selected: boolean`   | Content of a tree row, instead of the label. Must not contain controls. |
| `value`   | `item: GhostTreeSelectItemOf<TItem> \| undefined`, `path: readonly GhostTreeSelectItemOf<TItem>[]`, `value: string` | Text of the choice in GhostTreeSelectValue, instead of the label.       |

<!-- @generated docs-api:vue/ghost-tree-select end -->

<!-- @generated docs-api:themes/ghost-tree-select begin -->

<!-- Source: packages/themes/manifests/ghost-tree-select.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostTreeSelect` API, which it forwards.

<!-- @generated docs-api:themes/ghost-tree-select end -->

`GhostTreeSelect` renders no element around its parts, so put `class` and other
attributes on `GhostTreeSelectTrigger` or `GhostTreeSelectContent`.

### `GhostTreeSelectTrigger`

<!-- @generated docs-api:vue/ghost-tree-select-trigger begin -->

<!-- Source: packages/vue/manifests/ghost-tree-select-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                                       | Default    | Description                                          |
| ---------- | ------------------------------------------ | ---------- | ---------------------------------------------------- |
| `as`       | `GhostTreeSelectTriggerElement \| TTarget` | `"button"` | Tag name or component rendered for the closed field. |
| `disabled` | `boolean`                                  | `false`    | Disables the trigger only.                           |

| Slot      | Slot props | Description                              |
| --------- | ---------- | ---------------------------------------- |
| `default` | —          | GhostTreeSelectValue and any decoration. |

<!-- @generated docs-api:vue/ghost-tree-select-trigger end -->

The themed trigger also takes `size` (`sm`, `md` or `lg`, default `md`) and
`block`, which fills the width of its container.

### `GhostTreeSelectValue`

`GhostTreeSelectValue` takes no props. It shows the `value` slot of
`GhostTreeSelect`, else the label.

### `GhostTreeSelectContent`

<!-- @generated docs-api:vue/ghost-tree-select-content begin -->

<!-- Source: packages/vue/manifests/ghost-tree-select-content.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop        | Type                                                                                                                                                                             | Default      | Description                                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `flip`      | `boolean \| GhostPopoverFlipOptions`                                                                                                                                             | `true`       | Moves the content to the other side when it would overflow. With `true`, it counts the last 8px before the edge as full. |
| `offset`    | `boolean \| GhostPopoverOffsetOptions`                                                                                                                                           | —            | Distance from the trigger, in pixels or as Floating UI offsets.                                                          |
| `placement` | `Placement` `'bottom' \| 'bottom-end' \| 'bottom-start' \| 'left' \| 'left-end' \| 'left-start' \| 'right' \| 'right-end' \| 'right-start' \| 'top' \| 'top-end' \| 'top-start'` | `"bottom"`   | Preferred placement relative to the trigger.                                                                             |
| `portal`    | `boolean`                                                                                                                                                                        | `true`       | Renders the content in `portalTo` instead of in place.                                                                   |
| `portalTo`  | `GhostPortalTarget`                                                                                                                                                              | —            | Where the open content is rendered. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.              |
| `shift`     | `boolean \| GhostPopoverShiftOptions`                                                                                                                                            | `true`       | Moves the content sideways to keep it in view. With `true`, it stays 8px away from the edge.                             |
| `strategy`  | `Strategy` `'absolute' \| 'fixed'`                                                                                                                                               | `"absolute"` | CSS positioning strategy.                                                                                                |

<!-- @generated docs-api:vue/ghost-tree-select-content end -->

<!-- @generated docs-api:themes/ghost-tree-select-content begin -->

<!-- Source: packages/themes/manifests/ghost-tree-select-content.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostTreeSelectContent` API, which it forwards.

<!-- @generated docs-api:themes/ghost-tree-select-content end -->
