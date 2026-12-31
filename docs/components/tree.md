# GhostTree

`GhostTree` is a hierarchical list (`role="tree"`) for file explorers, taxonomy
filters, and nested outlines. It follows the
[WAI-ARIA APG Tree View pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).
You render your own nested data with keyed `GhostTreeItem` parts; the tree
tracks only their `value` strings and never reads or mutates your objects.
Import `GhostTree`, `GhostTreeItem`, `GhostTreeTrigger`, and `GhostTreeGroup`
from `@ghostvue/themes` for styled rows. The [headless customization](#headless-customization)
examples use the same interface from `@ghostvue/vue`. For thousands of open rows,
see [Large trees](#large-trees).

## Explore a workspace

<GhostExample id="tree/themed" />

In the workspace explorer, select **Components** by clicking its name, or focus
the row and press <kbd>Enter</kbd>. The **Selected** line shows the value. Click
the chevron to open or close the folder while keeping the selection. With the
folder open, focus **Components** and press <kbd>Right Arrow</kbd> to enter
the list. Use <kbd>Left Arrow</kbd> on a child to return to its parent.

Use **Right-to-left** to try the same sequence with the horizontal arrows
reversed. The tree keeps the selection and expanded folders when direction
changes. Open **Forms** to see how a long filename wraps at a narrow width.

The theme indents rows through `--ghost-tree-level` and draws the focus ring
around the focused row. `GhostTreeGroup` animates its height when motion is
allowed. Set `disable-animation` on a group to disable that motion.

## Plan milestones by initiative {#roadmap-milestones}

<GhostExample id="tree/roadmap-milestones" />

A planner scans milestones by initiative, finds commitments that still need a
date, and inspects the work behind a risk warning. The tree groups milestones
under each initiative. The timeline below it belongs to the example: plain
buttons over a June to August scale, not a GhostVue component. Try it from the
keyboard:

- **Find undated work.** Tab into the tree, which starts on **Reporting**,
  and press `ArrowDown` three times, past **CSV export** and **Scheduled
  reports**, to reach **Undated**. Then press `ArrowRight` to move to **Report
  sharing permissions**. Its row reads **No target date** and **Needs a date**.
  A milestone without a target stays inside its initiative, next to the dated
  commitments it competes with, instead of in a separate list.
- **Inspect a risk.** Move to **CSV export** and press `Enter`. The details
  show **Target** June 12 and the status **At risk · required review scheduled
  for June 14.** Press Tab once to reach the linked work item, **Export
  security review**.
- **Open from the timeline.** Each timeline row is a button that opens the
  same details as the tree and selects the same tree row, opening its
  branches if needed. Focus stays on the button you pressed.

Every date is labeled in text, so a reader never relies on the marker shape:

- A single-day target is a diamond with **Target: June 12**.
- A target window is a bar with **Target window: July 1 – July 31**.
- A completed milestone keeps its original target and adds a filled circle
  with **Actual: June 15**, as in **Invoice PDF redesign** (target June 12)
  and **Usage dashboard beta** (window July 1 – July 31, actual July 18).

The app owns each milestone's dates, status label and reason. The example
prints the assessment it receives and never derives risk from dates, because
only the app knows about reviews, dependencies and staffing.

## Basic use

- `GhostTreeItem` is the `role="treeitem"` node (`<li>` by default) and the
  focus target. Give it a unique, stable `value`.
- `GhostTreeTrigger` is the row label (`<span>`, no role, no `tabindex`). The
  item uses it as its accessible name, so child items are never read as part of
  the parent's name.
- `GhostTreeGroup` holds child items (`<ul role="group">`). An item with a group
  is a branch and gets `aria-expanded` and `aria-controls`; an item without one
  is a leaf.

The tree has one Tab stop. Arrow keys move focus over visible, enabled items in
rendered order; focus never changes selection or expansion on its own.

## Selection and expansion

- `v-model` holds the selection: `string | undefined` with the default
  `selection-mode="single"`, or `string[]` with `selection-mode="multiple"`
  (which also sets `aria-multiselectable="true"`). Omit it and use
  `default-value` for uncontrolled state.
- `v-model:expanded` holds the open branch values (`string[]`); use
  `default-expanded` for uncontrolled state.
- `Enter` and `Space` select the focused item in single mode and toggle it in
  multiple mode, with no modifier keys. In single mode, set `allow-deselect` to
  let reactivation clear the selection.
- Updates always emit new arrays. If a controlled parent ignores an update, the
  DOM and ARIA state keep showing the parent's value, and `ArrowRight` never
  enters a branch that did not actually open.
- Selection is independent per node: selecting a parent never selects its
  children and selecting every child never selects the parent. Your application
  can add that with [checkbox rows](#checkbox-rows). Range selection
  (`Shift+Arrow`) and `Ctrl/Cmd+A` are intentionally not provided.
- `select` and `toggle` events report each requested change as
  `{ value, selected }` and `{ value, expanded }`, for example to load children
  when a branch opens.

## Pointer behavior and split triggers

Clicking a row selects it and, while `expand-on-click` is `true` (the default),
also toggles a branch. `GhostTreeTrigger` takes an `action`:

- `'both'` (default) selects and toggles like a row click.
- `'toggle'` only expands or collapses. Use it for a chevron; it never names the
  item.
- `'select'` only selects.

Clicks that bubble from a nested item never select or toggle its parent.

## Checkbox rows {#checkbox-rows}

<GhostExample id="tree/checkboxes" />

Check **Pay invoices**, then look at **Billing**: it stays partly checked,
because **Close the account** is disabled and off. Clear one permission under
**Members** and check it again to see the parent follow. Check **Reports**
before you open it, and its children start checked once they have loaded.

Set `checkable` on a tree with `selection-mode="multiple"`. Items then have
`aria-checked` in place of `aria-selected`, and the theme draws a box in front
of each label. The box is part of the row, not a second control, so the keys and
the Tab stop stay the same.

```vue
<GhostTree
  :model-value="checked"
  selection-mode="multiple"
  checkable
  :expand-on-click="false"
  aria-label="Permissions"
  @select="({ value, selected }) => (granted = cascade(value, selected))"
>
  <GhostTreeItem value="billing" :indeterminate="isPartlyChecked('billing')">
```

- **Your application owns the cascade.** The tree changes one value for each
  activation, and `select` says what the person asked for. It can't update a
  whole branch itself, because it doesn't know children that aren't rendered.
  Copy `cascade` from the example and change its rules where yours differ.
- **Partly checked** comes from `indeterminate` on the item, which wins over the
  model. Leave such an item out of the model, so that activating it asks to
  check it.
- **Clicks.** With `:expand-on-click="false"` a click on a row only checks it.
  Give branches a chevron with `action="toggle"`, or people who use a pointer
  can't open them.
- In single mode `checkable` has no effect and logs
  [GHOST260](../warnings.md#ghost260) in development.

## Load children on demand {#lazy-children}

<GhostExample id="tree/lazy-children" />

**Source** starts open and answers slowly. Open **Guides** while you wait: its
files arrive first and stay in their own folder. **Archive** fails the first
time. Close it and open it again to retry.

- Render the `GhostTreeGroup` before its children exist. It makes the item a
  branch, so that it can be opened.
- Load for every value in `expanded` that has no children yet, on mount and on
  each change. A branch that starts open fires no `toggle`.
- Set `aria-busy="true"` on the item while it loads, and store an answer under
  the value it was requested for. A late answer then can't reach another branch.
- Name a failure in the branch's label and in one status region outside the
  tree. Don't add a "Retry" row: activating a row also selects it.

## Filter rows {#filter}

<GhostExample id="tree/filter" />

Search for `keys` to see both matches with the rows above them. Close a branch,
clear the field, and the tree is as it was before the search.

Render only the matching items and their ancestors, and bind `expanded` to a
second list while there is a query. The arrow keys then reach only what is
shown, and the first list never changes. A selected item that doesn't match
stays in the model.

## Move rows {#move}

<GhostExample id="tree/move" />

Focus a row and press <kbd>Alt</kbd> + <kbd>Down Arrow</kbd>, or select it and
use the **Move** menu, which can also change its parent. The tree ignores
<kbd>Alt</kbd> with an arrow key, so your application can handle it. Keep each
item's `value` when you change your data: a moved row keeps focus, selection and
its open children. Announce the new position, and say why when a move isn't
possible.

## Large trees {#large-trees}

A nested tree has a row in the page for every item you render, which gets slow after a few
hundred. There are two ways to show more:

| Your tree                                    | Use                                              |
| -------------------------------------------- | ------------------------------------------------ |
| Most branches are closed                     | [Rows only in open branches](#deferred-children) |
| Thousands of rows can be open, or one branch | [`GhostTreeVirtualItems`](#very-long-trees)      |

### Rows only in open branches {#deferred-children}

<GhostExample id="tree/deferred-children" />

Put `v-if="expanded"` on the content of a `GhostTreeGroup`, not on the group, to
keep the rows of closed branches out of the page. Here 168 rows exist only while
their month is open. A selected row in a closed branch stays in the model.
Closing is instant, because there is nothing left to animate.

### Every row of a very long tree {#very-long-trees}

<GhostExample id="tree/long-list" />

Choose **Open all folders** and scroll through 10,000 files, or focus a row and press
<kbd>End</kbd> to jump to the last one. Select a file, scroll away or close its folder, and
**Show in tree** brings it back.

Pass the tree to `GhostTreeVirtualItems` as `items` instead of nesting `GhostTreeItem`. It
puts only the rows near the visible ones in the page. The [keys](#keyboard), typing to find
a row, and the levels and positions for screen readers cover every row in an open branch.

```vue
<GhostTree
  v-model="file"
  v-model:expanded="open"
  class="files"
  aria-label="Files"
>
  <GhostTreeVirtualItems v-slot="{ item }" :items="files">
    <GhostTreeTrigger>{{ item.label }}</GhostTreeTrigger>
  </GhostTreeVirtualItems>
</GhostTree>

<style scoped>
.files {
  max-block-size: 30rem;
  overflow: auto;
}
</style>
```

- **Items.** Each has a `value` that no other item of the tree uses, and a `label`. An item
  with `children` is a branch. `disabled` is optional. Add your own fields for the slot,
  which also gets the slot props of `GhostTreeItem`. Without a slot, the row shows its
  `label`. These are the items of [GhostTreeSelect](./tree-select.md), so the same data
  works in both.
- **A limited height.** Give the tree, or an element around it, a limited height and
  `overflow: auto`. Without a scrolling element, every row is mounted.
- **Only content.** Put the whole tree in `items`. Another `GhostTreeItem` beside this part
  logs [GHOST282](../warnings.md#ghost282) in development.
- **Place.** When rows are added, removed, opened or closed, the first visible row stays
  where it is. That includes a filter: scroll to the first match yourself if you want it in
  view.
- **Loading children.** Set `hasChildren` on a branch whose children you don't have yet.
  When it opens, set `loading`, then fill `children`. A loading row has `aria-busy="true"`.
  [Load children on demand](#lazy-children) has the rest of the recipe.
- **Checkboxes.** In a [`checkable`](#checkbox-rows) tree, pass the values of partly checked
  items as `indeterminate` on this part.
- **Showing a row.** `scrollToItem(value)` on a template ref scrolls to a row and leaves
  focus alone. It returns `false` for a row in a closed branch. Open its branches first,
  then call it after `nextTick`, as the example does.
- **Spacing.** Rows may differ in height. Space them with padding, because a margin or a
  `gap` between them is not counted.

Opening and closing is not animated. The browser's own search on the page and printing reach
only the rows that are in the page. In tests that run without a layout, such as jsdom, every
row is mounted.

## Right-to-left

Pass `dir`, or let the tree follow its computed CSS `direction`, which covers a
`dir` attribute on any ancestor as well as CSS alone. In RTL, `ArrowLeft` opens a branch or enters its first child and
`ArrowRight` closes a branch or moves to the parent. The root reports the result
in `data-dir`.

## Keyboard

| Key                     | Behavior                                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab`     | Moves into and out of the tree (one Tab stop).                                                       |
| `ArrowDown` / `ArrowUp` | Next / previous visible enabled item. Wraps only with `loop`.                                        |
| `ArrowRight` (LTR)      | Opens a closed branch; on an open branch, moves to its first child. Leaves: nothing.                 |
| `ArrowLeft` (LTR)       | Closes an open branch; otherwise moves to the closest enabled ancestor.                              |
| `Home` / `End`          | First / last visible enabled item.                                                                   |
| `Enter`                 | Selects (single) or toggles selection (multiple). Never toggles expansion.                           |
| `Space`                 | Same as `Enter`, unless a typeahead query is active, in which case it is part of the query.          |
| `*`                     | Opens every closed, enabled sibling branch of the focused item.                                      |
| Printable characters    | Typeahead (500 ms) over visible items, using `text-value`, the trigger text, or the item's own text. |
| `Alt` / `Ctrl` / `Meta` | Chords are left to the browser and assistive technology.                                             |
| IME composition         | Ignored until the input method commits text.                                                         |

In RTL the two horizontal arrows swap.

## Focus recovery

- When a branch closes while one of its descendants has focus, focus moves to
  the closest visible enabled ancestor.
- When the focused item unmounts, focus moves to the next visible enabled item,
  then the previous one, then the closest ancestor. No `update:*` event is
  emitted: removing an item never changes the selection or expansion values.
- When you hide the focused item without unmounting it (`hidden`, `v-show`,
  `inert`), focus moves to the next visible enabled item, then the previous
  one. If focus is elsewhere, only the Tab stop moves, and it returns when the
  item is shown again.
- When you reorder rows or move one to another branch, the focused item keeps
  focus and the Tab stop, as long as its `value` stays the same and it moves in
  one update. In a closed branch, focus goes to the closest visible ancestor
  instead. Focus outside the tree is never touched, and navigation always
  follows the rendered order.

## Typed selection

The `v-model` type follows the props. A single tree emits a `string`, a single
tree with `allow-deselect` emits `string | undefined`, and
`selection-mode="multiple"` emits a `string[]`:

```vue
<script setup lang="ts">
import { ref } from 'vue'

const path = ref<string>()
const paths = ref<string[]>([])
</script>

<template>
  <GhostTree v-model="path" aria-label="Files">…</GhostTree>
  <GhostTree v-model="paths" selection-mode="multiple" aria-label="Files">
    …
  </GhostTree>
</template>
```

If the mode is only known at runtime, bind a `GhostTreeValue`. For a handler of
your own, `GhostTreeModelValue<'multiple'>` names the emitted type. A template
ref of the headless tree has the type `GhostTreeExposed`.

## Disabled items

`disabled` on `GhostTree` disables everything. `disabled` on a `GhostTreeItem`
removes that item from selection, expansion, navigation, and typeahead, but not
its children: if a disabled branch is open, its enabled children stay reachable,
and `ArrowLeft` from them skips to the closest enabled ancestor.

## Server rendering

IDs, `aria-expanded`, `aria-controls`, `aria-labelledby`, closed groups
(`hidden`), and the initial `tabindex="0"` are rendered on the server and
hydrate without mismatches. To get branch ARIA in server HTML, put
`GhostTreeGroup` and `GhostTreeTrigger` directly in the item's slot (inside
plain elements is fine); parts nested inside your own wrapper components are
recognized after hydration.

A [very long tree](#very-long-trees) renders its first 20 rows on the server, and the row
with the Tab stop if that comes later.

## Headless customization

Use these examples from `@ghostvue/vue` when your application supplies its own
styling. Each remains available in the playground and as copyable source.

### Single selection

<GhostExample id="tree/basic" />

### Independent multi-selection

<GhostExample id="tree/multi-select" />

### Separate disclosure and selection

<GhostExample id="tree/split-trigger" />

### Right-to-left tree

<GhostExample id="tree/rtl" />

## Styling hooks

<!-- @generated docs-api:styling/ghost-tree begin -->

<!-- Source: styling in packages/vue/manifests/ghost-tree.manifest.json, packages/vue/manifests/ghost-tree-group.manifest.json, packages/vue/manifests/ghost-tree-item.manifest.json, packages/vue/manifests/ghost-tree-trigger.manifest.json, packages/vue/manifests/ghost-tree-virtual-items.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component               | Hook                                     | Description                                                                                                                                                                                                     |
| ----------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostTree`             | `data-part="root"`                       | role="tree" container rendered by GhostTree.                                                                                                                                                                    |
| `GhostTree`             | `data-ghost-tree` (presence)             | Marker present on the GhostTree root.                                                                                                                                                                           |
| `GhostTree`             | `data-dir`: `ltr`, `rtl`                 | Resolved writing direction on the GhostTree root.                                                                                                                                                               |
| `GhostTree`             | `data-disabled` (presence)               | Present on the root when the whole tree is disabled.                                                                                                                                                            |
| `GhostTreeGroup`        | `data-part="group"`                      | role="group" child container rendered by GhostTreeGroup.                                                                                                                                                        |
| `GhostTreeGroup`        | `data-part="group-inner"`                | Animation shell wrapping the slot, rendered only when the group carries data-themed on a block or component host so the theme can transition its height. A headless group without data-themed never renders it. |
| `GhostTreeGroup`        | `data-state="open"`                      | Owning branch is expanded.                                                                                                                                                                                      |
| `GhostTreeGroup`        | `data-state="closed"`                    | Owning branch is collapsed.                                                                                                                                                                                     |
| `GhostTreeGroup`        | `data-animation`: `off`                  | Set when disableAnimation is true; themed height transitions are skipped.                                                                                                                                       |
| `GhostTreeItem`         | `data-part="item"`                       | role="treeitem" node rendered by GhostTreeItem.                                                                                                                                                                 |
| `GhostTreeItem`         | `data-state="checked"`                   | data-state on a selected item.                                                                                                                                                                                  |
| `GhostTreeItem`         | `data-state="disabled"`                  | data-state on a disabled, unselected item.                                                                                                                                                                      |
| `GhostTreeItem`         | `data-state="indeterminate"`             | data-state on a partly checked item in a checkable tree.                                                                                                                                                        |
| `GhostTreeItem`         | `data-ghost-tree-value` (presence)       | GhostTreeItem element; carries the item value string (free-form, so no fixed values are listed).                                                                                                                |
| `GhostTreeItem`         | `data-selected` (presence)               | Present on GhostTreeItem and its GhostTreeTrigger while the item is selected.                                                                                                                                   |
| `GhostTreeItem`         | `data-expanded`: `true`, `false`         | On branch GhostTreeItem elements only; mirrors aria-expanded.                                                                                                                                                   |
| `GhostTreeItem`         | `data-disabled` (presence)               | Present on the root, items, and triggers that are disabled (root or own flag).                                                                                                                                  |
| `GhostTreeItem`         | `data-level`: `1`, `2`, `3`              | 1-based depth on each GhostTreeItem (any positive integer; first levels listed).                                                                                                                                |
| `GhostTreeItem`         | `--ghost-tree-level`                     | 1-based depth set inline on each GhostTreeItem; themes use it for logical indentation. Consumers may override it.                                                                                               |
| `GhostTreeTrigger`      | `data-part="trigger"`                    | Row or disclosure target rendered by GhostTreeTrigger.                                                                                                                                                          |
| `GhostTreeTrigger`      | `data-state="open"`                      | Owning branch is expanded.                                                                                                                                                                                      |
| `GhostTreeTrigger`      | `data-state="closed"`                    | Owning branch is collapsed.                                                                                                                                                                                     |
| `GhostTreeTrigger`      | `data-state="checked"`                   | Owning leaf item is selected.                                                                                                                                                                                   |
| `GhostTreeTrigger`      | `data-state="indeterminate"`             | Owning leaf item is partly checked in a checkable tree.                                                                                                                                                         |
| `GhostTreeTrigger`      | `data-selected` (presence)               | Present while the owning item is selected.                                                                                                                                                                      |
| `GhostTreeTrigger`      | `data-checked`: `true`, `false`, `mixed` | Checked state of the owning item in a checkable tree. Absent on action="toggle" triggers.                                                                                                                       |
| `GhostTreeTrigger`      | `data-disabled` (presence)               | Present when the trigger, its item, or the tree is disabled.                                                                                                                                                    |
| `GhostTreeVirtualItems` | `data-part="item"`                       | role="treeitem" node of each mounted row, from GhostTreeItem.                                                                                                                                                   |
| `GhostTreeVirtualItems` | `data-virtual-spacer` (presence)         | On the hidden blocks that stand in for rows that are not mounted. Do not size or space them.                                                                                                                    |

The components on this page also set `[aria-selected]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-tree end -->

## API

Inside a [config provider](./config-provider.md), the direction follows the provider until
the component mounts and can read its own.

See the [generated component references](/reference/) for props, emits, slots,
exposed members, and styling hooks.

<!-- @generated docs-api:vue/ghost-tree begin -->

<!-- Source: packages/vue/manifests/ghost-tree.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                                              | Default    | Description                                                                                                                                                                                    |
| ----------------- | ------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allowDeselect`   | `boolean`                                         | —          | In single mode, re-activating the selected node clears the selection, so `update:modelValue` can emit `undefined`. Defaults to `false`.                                                        |
| `as`              | `GhostTreeElement`                                | `"ul"`     | Tag name or component rendered for the `role="tree"` container.                                                                                                                                |
| `checkable`       | `boolean`                                         | `false`    | Items are checkboxes, with `aria-checked` in place of `aria-selected`. Needs `selectionMode="multiple"`. Partly checked parents come from `indeterminate` on the item; the tree computes none. |
| `defaultExpanded` | `string[]`                                        | `"[]"`     | Initial expanded branch values when `expanded` is omitted.                                                                                                                                     |
| `defaultValue`    | `GhostTreeValue`                                  | —          | Initial uncontrolled selection.                                                                                                                                                                |
| `dir`             | `GhostTreeDirection` `'ltr' \| 'rtl'`             | —          | Explicit writing direction. When omitted, the root's computed CSS `direction`.                                                                                                                 |
| `disabled`        | `boolean`                                         | `false`    | Disables every interaction in the tree.                                                                                                                                                        |
| `expanded`        | `string[]`                                        | —          | Controlled expanded branch values (`v-model:expanded`).                                                                                                                                        |
| `expandOnClick`   | `boolean`                                         | `true`     | Pointer clicks on a branch row also toggle expansion.                                                                                                                                          |
| `loop`            | `boolean`                                         | `false`    | `ArrowDown` / `ArrowUp` wrap at the ends of the visible node list.                                                                                                                             |
| `modelValue`      | `GhostTreeValue`                                  | —          | Controlled selection (`v-model`). Omit for uncontrolled mode.                                                                                                                                  |
| `selectionMode`   | `GhostTreeSelectionMode` `'multiple' \| 'single'` | `"single"` | `'single'` or `'multiple'` selection. Sets the `update:modelValue` payload: a `string`, or a `string[]` in multiple mode.                                                                      |

| Event    | Payload                  | Description                                                                                                                                                                                                                  |
| -------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `select` | `GhostTreeSelectPayload` | Fires when the selection action on an enabled item proposes a change, with the item `value` and the requested `selected` state. Not emitted when the selected item is re-activated in `single` mode without `allowDeselect`. |
| `toggle` | `GhostTreeTogglePayload` | Fires when an enabled branch is asked to expand or collapse, with the branch `value` and the requested `expanded` state. `*` fires it once for each sibling it expands.                                                      |

| Slot      | Slot props                                                                                                                                                                                                                                                                                              | Description                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `default` | `expandAllSiblings: (value: string) => void`, `expanded: string[]`, `focusedValue: string \| undefined`, `isExpanded: (value: string) => boolean`, `isSelected: (value: string) => boolean`, `modelValue: GhostTreeValue`, `select: (value: string) => void`, `toggleExpanded: (value: string) => void` | GhostTreeItem nodes; receives selection, expansion, and focus state plus select/toggle helpers. |

<!-- @generated docs-api:vue/ghost-tree end -->

<!-- @generated docs-api:themes/ghost-tree begin -->

<!-- Source: packages/themes/manifests/ghost-tree.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostTree` API, which it forwards.

<!-- @generated docs-api:themes/ghost-tree end -->

### `GhostTree`

Props: `as` (default `'ul'`), `selectionMode`, `modelValue`, `defaultValue`,
`expanded`, `defaultExpanded`, `allowDeselect`, `checkable`, `expandOnClick`
(default `true`), `loop`, `dir`, and `disabled`. Emits `update:modelValue`,
`update:expanded`, `select`, and `toggle`. The default slot receives
`{ modelValue, expanded, focusedValue, isSelected, isExpanded, select, toggleExpanded, expandAllSiblings }`.
Sets `data-part="root"`, `data-ghost-tree`, `data-dir`, and `data-disabled`.

### `GhostTreeItem`

Props: `as` (default `'li'`), `value` (required), `disabled`,
`indeterminate`, and `textValue`. The default slot receives
`{ selected, indeterminate, expanded, focused, disabled, expandable, level, select, toggle }`.
Sets `data-part="item"`,
`data-state="checked" | "indeterminate" | "disabled"`, `data-selected`,
`data-expanded` (branches), `data-disabled`, `data-level`, and the inline
`--ghost-tree-level` custom property.

### `GhostTreeTrigger`

Props: `as` (default `'span'`), `action`, and `disabled`. Sets
`data-part="trigger"`, `data-state="open" | "closed"` (branches) or
`"checked" | "indeterminate"` (leaves), `data-selected`, `data-disabled`, and
`data-checked="true" | "false" | "mixed"` in a `checkable` tree. `focus()`
focuses the owning item.

### `GhostTreeGroup`

Props: `as` (default `'ul'`) and `disableAnimation`. Sets `role="group"`,
`data-part="group"`, `data-state="open" | "closed"`, `hidden` while closed, and
`data-animation="off"`.

### `GhostTreeVirtualItems`

The rows of a [very long tree](#very-long-trees). Props: `items` (required),
`indeterminate`, and `overscan` (default `5`). The default slot receives the slot
props of `GhostTreeItem` and `item`. It exposes `scrollToItem(value)`. See its
[generated reference](/reference/vue/ghost-tree-virtual-items).

Every other part exposes `{ element, focus, blur }`.

### `useGhostTree(options?)` and `resolveTreeDir(dir?, element?)`

`useGhostTree` is the state engine behind `GhostTree`: selection, expansion,
the item registry, the roving tab stop, keyboard handling, and typeahead.
`resolveTreeDir` returns `'ltr' | 'rtl'` from an explicit value, then the
computed CSS `direction` of the element (or of `<html>` when none is passed),
and is safe to call during SSR.

## Accessibility

- Name the tree with `aria-label` or `aria-labelledby` on `GhostTree`.
- Mark decorative icons and chevrons `aria-hidden="true"`; they are then left
  out of both the accessible name and typeahead.
- Do not put buttons, links, or other focusable controls inside an item. The
  item is the only focus target.
- A themed selected row has a fill and a bar at its start, as the options of
  GhostSelect have, so color alone does not carry the selection.
- In forced-colors mode, selected rows use `Highlight` / `HighlightText` and
  disabled rows `GrayText`. Checkbox rows keep the row plain and use the same
  colors for the box.

## Specification

See [GhostTree specification](/specs/tree) and
[GhostCollapsible](./collapsible.md).
