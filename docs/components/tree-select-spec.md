---
schemaVersion: 1.0.0
component: GhostTreeSelect
components:
  - GhostTreeSelect
  - GhostTreeSelectTrigger
  - GhostTreeSelectValue
  - GhostTreeSelectContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: proposed
manifests: []
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostTreeSelect specification

**Status:** Proposed for 0.9.0. No production code lands before the maintainer
approves this contract and `specStatus` becomes `approved`.

**Related:** [GhostTree](/specs/tree), [GhostSelect](/specs/select),
[GhostPopover](/specs/popover) and [GhostCombobox](/specs/combobox).

## Purpose and user problems

`GhostTreeSelect` is a form field for one choice from a hierarchy: a category, a
folder, an organizational unit. The closed field shows the choice. The open field
shows a search box and a tree.

A `GhostSelect` with groups covers one level. A `GhostTree` in a `GhostPopover` shows
the hierarchy, but the application still has to add the form value, required
validation and reset, a search that reveals matches in collapsed branches and then
puts the tree back, the path to the chosen item when it opens, and focus between three
widgets.

It also covers the task of a cascader, a set of columns that open to the side. A tree
shows a long path one level at a time, can load children on demand, fits a phone
screen, and has a standard keyboard pattern. GhostVue therefore has no separate
cascader contract.

## Non-goals

- Several choices and checkboxes that cascade to children. The model can grow a
  `multiple` prop later, as `GhostSelect` did.
- Creating, renaming and moving items.
- Fetching. The application loads children and search results.
- Virtualized trees.
- A tree that is always visible: use `GhostTree`.

## Public API

### Parts and exports

- `GhostTreeSelect`: root. Owns the value, the expansion, the search and the form
  field. It renders no visible element.
- `GhostTreeSelectTrigger`: the closed field.
- `GhostTreeSelectValue`: the text of the choice, inside the trigger.
- `GhostTreeSelectContent`: the popover with the search field and the tree.
- Types for props, slots, exposed refs, messages and `GhostTreeSelectItem`.

Both packages export the same names.

```vue
<GhostTreeSelect
  v-model="category"
  :items="categories"
  name="category"
  placeholder="Choose"
>
  <GhostTreeSelectTrigger aria-labelledby="category-label">
    <GhostTreeSelectValue />
  </GhostTreeSelectTrigger>
  <GhostTreeSelectContent />
</GhostTreeSelect>
```

### Props and configuration

#### `GhostTreeSelect` (root)

| Prop                              | Type                                      | Default                                 | Contract                                                                                           |
| --------------------------------- | ----------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `items`                           | `readonly TItem[]`                        | required                                | Root items. `TItem extends GhostTreeSelectItem`. Order is array order.                             |
| `modelValue`                      | `string \| undefined`                     | omitted                                 | Controlled value of the chosen item. A later `undefined` clears it, as in `GhostSelect`.           |
| `defaultValue`                    | `string \| undefined`                     | omitted                                 | Initial uncontrolled value. A form reset restores the current `defaultValue`, as in `GhostSelect`. |
| `open`                            | `boolean`                                 | omitted                                 | Controlled open state (`v-model:open`).                                                            |
| `defaultOpen`                     | `boolean`                                 | `false`                                 | Initial open state.                                                                                |
| `expanded`                        | `readonly string[]`                       | omitted                                 | Controlled expanded branches (`v-model:expanded`).                                                 |
| `defaultExpanded`                 | `readonly string[]`                       | `[]`                                    | Initial expanded branches.                                                                         |
| `search`                          | `string`                                  | omitted                                 | Controlled search text (`v-model:search`).                                                         |
| `defaultSearch`                   | `string`                                  | `''`                                    | Initial search text.                                                                               |
| `searchable`                      | `boolean`                                 | `true`                                  | Renders the search field.                                                                          |
| `filter`                          | `(item: TItem, query: string) => boolean` | label contains the query, ignoring case | Whether an item matches. For results that the server has already filtered, return `true`.          |
| `leafOnly`                        | `boolean`                                 | `false`                                 | Only items without children can be chosen. Activating a branch opens or closes it.                 |
| `loading`                         | `boolean`                                 | `false`                                 | The whole tree is loading.                                                                         |
| `placeholder`                     | `string`                                  | omitted                                 | Text of `GhostTreeSelectValue` without a choice.                                                   |
| `disabled`, `required`, `invalid` | `boolean`                                 | `false`                                 | As in `GhostSelect`.                                                                               |
| `name` / `form`                   | `string`                                  | omitted                                 | Form field name and external form id.                                                              |
| `messages`                        | `Partial<GhostTreeSelectMessages>`        | English                                 | Text overrides.                                                                                    |

```ts
interface GhostTreeSelectItem {
  /** Unique in the whole tree. */
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
  readonly children?: readonly GhostTreeSelectItem[]
  /** The item has children that are not in `children` yet. */
  readonly hasChildren?: boolean
  /** Its children are being loaded. */
  readonly loading?: boolean
}

interface GhostTreeSelectMessages {
  search: string // "Search"
  tree: string // "Options"
  loading: string // "Loading"
  empty: string // "No options"
  noMatches: string // "No matches"
  matches(count: number): string // "3 matches"
  required: string // "Select a value."
}
```

An application type with typed children extends the interface:
`interface Category extends GhostTreeSelectItem { children?: readonly Category[] }`.

#### Other parts

`GhostTreeSelectTrigger` takes `as` (default `button`) and `disabled`, and its themed
version takes `size` (`'sm' | 'md' | 'lg'`, default `md`) and `block`, as
`GhostSelectTrigger` does. `GhostTreeSelectContent` takes the positioning and portal
props of [GhostPopoverContent](/specs/popover#ghostpopovercontent).

### v-model contracts

| Model        | Emits                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| `modelValue` | `string`, once per new choice. Choosing the current item closes the field and emits nothing.             |
| `open`       | On every requested change.                                                                               |
| `expanded`   | A new array when the user opens or closes a branch outside a search, or when opening reveals the choice. |
| `search`     | On every input event, and `''` when the field closes with text in it.                                    |

The value never changes because `items` changes. A value without an item stays chosen
and is still submitted. `GhostTreeSelectValue` then shows the last label it knew for
it, else the raw value.

### Events, callbacks, slots, and exposed methods

- The four `update:` events above. There is no separate load event: an application
  loads children when a branch with `hasChildren` appears in `expanded`.
- `GhostTreeSelectValue` default slot with
  `{ item: TItem | undefined, value: string, path: readonly TItem[] }`. `path` runs from
  the root to the item, for text such as "Europe / France / Lyon". It is empty when the
  item is unknown. The `placeholder` slot shows when nothing is chosen.
- `GhostTreeSelectContent` `item` slot with
  `{ item: TItem, level: number, selected: boolean, expanded: boolean, match: boolean }`,
  non-interactive.
- Exposed: `element` on each rendered part, and `focus()` on the root, which focuses the
  trigger.

## State model

### Opening and closing

Opening adds the ancestors of the chosen item to `expanded`, scrolls the item into view
and makes it the tree's Tab stop. Closing, by any route, clears the search text. The
tree keeps its expanded branches for the next time.

Everything is keyed by `value`. After items are reordered, renamed or replaced, open or
closed, the choice, the expanded branches and the focused item stay with their values.

### Search

With text in the search field, the tree shows the matching items and their ancestors,
with those ancestors expanded. An ancestor that does not match is shown for context and
can still be chosen, unless `leafOnly` or `disabled` prevents it. The children of a
matching branch that do not match stay hidden.

This view does not change `expanded`. The user can close and open branches in it, and
the next change of the text resets that. Clearing the text returns the tree to the
branches that were expanded before.

### Loading, empty, disabled, read-only, and error states

- An item with `hasChildren` and no `children` is a branch. When it is expanded with
  `loading` set, it has `aria-busy="true"` and visible loading text. Without `loading`
  and without children, it is an open, empty branch.
- Root `loading` shows `messages.loading` and hides the empty text. Items that are
  present can still be chosen.
- No items shows `messages.empty`, and no matches shows `messages.noMatches`.
- A disabled item cannot be chosen, opened or focused. Its children can, if it is
  already open, as in `GhostTree`.
- There is no read-only mode, as in `GhostSelect`.
- Without a value, `required` blocks submission through the form mirror and moves focus
  to the trigger, as in `GhostSelect`.

### Async behavior

Children belong to the item object that holds them, so a slow response for one branch
cannot show up under another. A response for a branch that has been closed updates data
that is not visible and moves nothing.

For server search, the application binds `search`, gates responses itself (for example
with [`useGhostComboboxAsyncSearch`](/specs/combobox#useghostcomboboxasyncsearch) and its
own counter), and replaces `items`. A result never opens a closed field.

## Consumer data

Items are read by reference and never cloned, sorted or changed. The slots keep the
type of `TItem`. Applications with other field names map their data first, as for
`GhostBoard`. Values must be unique in the whole tree: the first item in tree order wins
and development builds warn about the others.

## Accessibility contract

### Semantics and relationships

- **Trigger:** `role="combobox"` with `aria-haspopup="dialog"`, `aria-expanded`,
  `aria-controls`, and `aria-required` and `aria-invalid` when they apply. The name comes
  from the consumer or `GhostField`, whose bindings go on this part. The value text is
  the combobox value.
- **Content:** a non-modal `role="dialog"` named by the trigger's name.
- **Search:** a native text input named by `messages.search`, with `aria-controls` for
  the tree.
- **Tree:** a `GhostTree` in single mode, named by `messages.tree`. The chosen item has
  `aria-selected="true"`.
- One polite live region announces match counts, loading and the empty states.

### Keyboard interaction

| Focus   | Key                                                | Result                                                                                                        |
| ------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Trigger | `Enter` / `Space` / `ArrowDown` / `ArrowUp`        | Opens.                                                                                                        |
| Search  | `ArrowDown`                                        | Moves to the first match, or without a query to the tree's Tab stop.                                          |
| Search  | `Enter`                                            | With a query, the same as `ArrowDown`. Always prevented, so it never submits an owning form.                  |
| Tree    | [GhostTree keys](/specs/tree#keyboard-interaction) | Movement, opening and closing with the horizontal arrows (mirrored in RTL), `Home`, `End`, `*` and typeahead. |
| Tree    | `Enter` / `Space`                                  | Chooses the item, closes, and focuses the trigger. With `leafOnly`, opens or closes a branch.                 |
| Content | `Escape`                                           | Closes without a change and focuses the trigger. One press is enough, also with search text.                  |
| Content | `Tab` / `Shift+Tab`                                | Moves between the search field and the tree, then out, with the popover's order.                              |

Search field keys that belong to an active IME composition are left alone.

### Pointer interaction

A press on an item's row chooses it. A press on the disclosure mark only opens or closes
the branch. With `leafOnly`, a press anywhere on a branch row does that.

### Focus behavior

Opening focuses the search field. Without `searchable`, it focuses the chosen item, else
the first enabled one. If the focused item is removed or filtered out, focus follows the
`GhostTree` recovery rules, and goes to the search field, else to the content, when no
item is left. Leaving the content closes it and keeps focus where the user put it.

### Assistive technology expectations

The closed field reads like a select: "Category, combobox, Lyon". In the tree, level,
position and expanded state come from the nested tree markup.

## Rendering and customization

Classes `ghost-tree-select-trigger`, `ghost-tree-select-content` and
`ghost-tree-select-value`. Parts `trigger`, `value`, `content`, `search`, `tree`, `item`,
`label`, `toggle`, `loading` and `empty`. Attributes `data-state`, `data-placeholder`,
`data-match` and `data-disabled`. The themed trigger looks like `GhostSelectTrigger`,
including its default open mark, and rows use the `GhostTree` recipe.

## Environment behavior

### SSR and hydration

The value text comes from `items`, so the server renders the chosen label. Closed content
is not rendered.

### Mobile and touch

The content fits the visual viewport and scrolls inside. Indentation is limited so that
labels at deep levels stay readable at 320 CSS pixels. Opening focuses the search field and
so shows the on-screen keyboard; `searchable` can be turned off for short trees.

## Performance

Designed for up to about a thousand loaded items. An index by value is built once per
`items` change, search is linear in loaded items, and collapsed branches outside a search
do not render their children.

## Composition

Uses the `GhostPopover` primitives, `GhostInput` and `GhostTree`, and the single-value form
mirror of `GhostSelect`. `GhostTree` gets no new public API: filtering and lazy children are
built with its controlled `expanded` and its parts.

## Test plan

| Guarantee                                         | A violation looks like                                             | Evidence                                       |
| ------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------- |
| Search, expand and choose work by keyboard alone. | A match in a collapsed branch cannot be reached.                   | Browser: full path, `FormData`, LTR and RTL    |
| `Escape` changes nothing.                         | The focused item becomes the value.                                | Browser: from search and tree, inside a dialog |
| The choice survives new data.                     | A refresh without the item clears the field or submits nothing.    | Vue: removed, moved, renamed and restored item |
| Reopening after a reorder finds the choice.       | Focus or scroll goes to the item now at the old position.          | Browser                                        |
| Search does not disturb expansion.                | Clearing the text leaves every branch open, or emits `expanded`.   | Vue and browser                                |
| Late children stay in their branch.               | Opening B while A loads shows A's children under B or moves focus. | Browser: out-of-order responses                |
| `leafOnly` never commits a branch.                | `Enter` on a branch closes the field.                              | Browser: keyboard and pointer                  |

Also cover a refusing parent for each model, duplicate values, disabled branches, form
reset, required, `GhostField` bindings, axe closed, open, searching and empty, hydration, and
type fixtures for an extended item. Review NVDA with Firefox, VoiceOver with Safari and
VoiceOver on iOS before `stable`.

## Documentation plan

`docs/components/tree-select.md` with a category field, a path display, `leafOnly`, children
loaded on demand and server search. Say when a grouped select or a combobox is enough.

## Compatibility and release impact

Additive minor Changesets for both packages. Tree, select and popover contracts do not change.

## Open architectural questions

None blocking. Approving this contract approves these choices:

1. One choice only in the first version.
2. The search field and the tree are separate stops in a small dialog, because the left and
   right arrows cannot serve both a text field and a tree.
3. This contract replaces a separate cascader.
