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
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting the choices listed under "Open architectural questions", after an independent review whose recommended changes were applied. The approved text merged in PR #1088: https://github.com/zprue743/ghostvue/pull/1088. Design approval only; not merge approval of any implementation or release inclusion. zprue743 approved the available height amendment on 2026-12-27, as written in PR #1327: https://github.com/zprue743/ghostvue/pull/1327. Design approval only. The 0.10.0 narrowed v-model type amendment is accepted under the instruction zprue743 gave on 2026-12-28 to go ahead with 0.10.0 work without waiting for approvals; zprue743 has not read its text. It was reviewed by an independent agent and is recorded in PR #1369: https://github.com/zprue743/ghostvue/pull/1369. Design approval only.'
manifests:
  - packages/themes/manifests/ghost-tree-select-trigger.manifest.json
  - packages/themes/manifests/ghost-tree-select.manifest.json
  - packages/themes/manifests/ghost-tree-select-content.manifest.json
  - packages/vue/manifests/ghost-tree-select-content.manifest.json
  - packages/vue/manifests/ghost-tree-select-trigger.manifest.json
  - packages/vue/manifests/ghost-tree-select-value.manifest.json
  - packages/vue/manifests/ghost-tree-select.manifest.json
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

**Status:** Approved for 0.9.0 on 2026-12-25 and implemented. The manual
screen reader checks are open.

**Related:** [GhostTree](/specs/tree), [GhostSelect](/specs/select),
[GhostPopover](/specs/popover) and [GhostCombobox](/specs/combobox).

> **Amendment (approved 2026-12-27, implemented):** the free height of the popup gets a
> public name. See [Available height](#tree-select-available-height).

> **Amendment (accepted 2026-12-28 for `0.10.0`, implemented):** with a string
> `defaultValue`, `v-model` has the type `string`. See
> [Narrowed v-model type](#tree-select-model-type).

## Purpose and user problems

`GhostTreeSelect` is a form field for one choice from a hierarchy: a category, a
folder, an organizational unit. The closed field shows the choice. The open
field shows a search box and a tree.

A `GhostSelect` with groups covers one level. A `GhostTree` in a `GhostPopover`
shows the hierarchy, but the application still has to add the form value,
required validation and reset, a search that reveals matches in collapsed
branches and then puts the tree back, the path to the chosen item when it opens,
and focus between three widgets.

It also covers the main task of a cascader, a set of columns that open to the
side: choosing one item at the end of a long path. A tree shows the path one
level at a time, can load children on demand, fits a phone screen, and has a
standard keyboard pattern. GhostVue therefore has no separate cascader.
Where the same item appears under several parents, the application puts the path
into `value` to keep it unique.

## Non-goals

- Several choices and checkboxes that cascade to children. The model can grow a
  `multiple` prop later, as `GhostSelect` did.
- Creating, renaming and moving items.
- Fetching. The application loads children and search results.
- Virtualized trees.
- A tree that is always visible: use `GhostTree`.

## Public API

### Parts and exports

- `GhostTreeSelect`: root. Owns the value, the expansion, the search and the
  form field. It renders no visible element.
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

| Prop                              | Type                                                             | Default                                 | Contract                                                                                           |
| --------------------------------- | ---------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `items`                           | `readonly TItem[]`                                               | required                                | Root items. `TItem extends GhostTreeSelectItem`. Order is array order.                             |
| `modelValue`                      | `string \| undefined`                                            | omitted                                 | Controlled value of the chosen item. A later `undefined` clears it, as in `GhostSelect`.           |
| `defaultValue`                    | `string \| undefined`                                            | omitted                                 | Initial uncontrolled value. A form reset restores the current `defaultValue`, as in `GhostSelect`. |
| `open`                            | `boolean`                                                        | omitted                                 | Controlled open state (`v-model:open`).                                                            |
| `defaultOpen`                     | `boolean`                                                        | `false`                                 | Initial open state.                                                                                |
| `expanded`                        | `readonly string[]`                                              | omitted                                 | Controlled expanded branches (`v-model:expanded`).                                                 |
| `defaultExpanded`                 | `readonly string[]`                                              | `[]`                                    | Initial expanded branches.                                                                         |
| `search`                          | `string`                                                         | omitted                                 | Controlled search text (`v-model:search`).                                                         |
| `defaultSearch`                   | `string`                                                         | `''`                                    | Initial search text.                                                                               |
| `searchable`                      | `boolean`                                                        | `true`                                  | Renders the search field.                                                                          |
| `filter`                          | `(item: GhostTreeSelectItemOf<TItem>, query: string) => boolean` | label contains the query, ignoring case | Whether an item matches. For results that the server has already filtered, return `true`.          |
| `leafOnly`                        | `boolean`                                                        | `false`                                 | Only items without children can be chosen. Activating a branch opens or closes it.                 |
| `loading`                         | `boolean`                                                        | `false`                                 | The whole tree, or a server search, is loading.                                                    |
| `placeholder`                     | `string`                                                         | omitted                                 | Text of `GhostTreeSelectValue` without a choice.                                                   |
| `disabled`, `required`, `invalid` | `boolean`                                                        | `false`                                 | As in `GhostSelect`.                                                                               |
| `name` / `form`                   | `string`                                                         | omitted                                 | Form field name and external form id.                                                              |
| `messages`                        | `Partial<GhostTreeSelectMessages>`                               | English                                 | Text overrides.                                                                                    |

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

/** TItem and the types of all its descendants. */
type GhostTreeSelectItemOf<TItem> =
  | TItem
  | (TItem extends { readonly children?: readonly (infer TChild)[] | undefined }
      ? [TChild] extends [TItem]
        ? never
        : GhostTreeSelectItemOf<TChild>
      : never)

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

An application type extends the interface and redeclares its children, as in
`interface Category extends GhostTreeSelectItem { icon: string; children?: readonly Category[] }`.
`GhostTreeSelectItemOf<Category>` is then `Category`. For children of another
type it is a union, so a callback cannot read a field that only the root items
have.

#### Other parts

`GhostTreeSelectTrigger` takes `as` (default `button`) and `disabled`, and its themed
version takes `size` (`'sm' | 'md' | 'lg'`, default `md`) and `block`, as
`GhostSelectTrigger` does. `GhostTreeSelectContent` takes the positioning and portal
props of [GhostPopoverContent](/specs/popover#ghostpopovercontent). With the theme,
`offset` defaults to `6` and `placement` to `bottom-start`; see [Popup
position](../standards/public-api.md#convention-popup-position).

### v-model contracts

| Model        | Emits                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| `modelValue` | `string`, once per new choice. Choosing the current item closes the field and emits nothing.             |
| `open`       | On every requested change.                                                                               |
| `expanded`   | A new array when the user opens or closes a branch outside a search, or when opening reveals the choice. |
| `search`     | On every input event, and `''` when the field closes with text in it.                                    |

The value never changes because `items` changes. A value without an item stays
chosen and is still submitted. `GhostTreeSelectValue` then shows the last label
it knew for it, else the raw value.

### Events, callbacks, slots, and exposed methods

- The four `update:` events above.
- `toggle({ value, expanded })` when the user opens or closes a branch, with or
  without a search. It has the name and shape of the `GhostTree` event. An
  application loads the children of a branch with `hasChildren` when it is
  opened. Branches that start expanded come from the application, which loads
  them itself.
- The content slots are on `GhostTreeSelect`, next to its default slot, because
  only the root knows the item type. Below, `Item` is
  `GhostTreeSelectItemOf<TItem>`.
- `value` slot, rendered in `GhostTreeSelectValue`, with
  `{ item: Item | undefined, value: string, path: readonly Item[] }`. `path`
  runs from the root to the item, for text such as "Europe / France / Lyon". It
  is empty when the item is unknown. Without a choice, `placeholder` shows
  instead.
- `item` slot, rendered in each tree row, with
  `{ item: Item, level: number, selected: boolean, expanded: boolean, match: boolean }`,
  non-interactive.
- Exposed: `element` on each rendered part, and `focus()` on the root, which
  focuses the trigger.

## State model

### Opening and closing

Opening adds the ancestors of the chosen item to `expanded`, scrolls the item
into view and makes it the tree's Tab stop. A themed branch that is open at that
moment has its full height at once, and only one opened later grows. Closing, by
any route, clears the search text. The tree keeps its expanded branches for the
next time.

Everything is keyed by `value`. After items are reordered, renamed or replaced,
open or closed, the choice, the expanded branches and the focused item stay with
their values.

### Search

With text in the search field, the tree shows the matching items and their
ancestors, with those ancestors expanded. An ancestor that does not match is
shown for context and can still be chosen, unless `leafOnly` or `disabled`
prevents it. A matching branch starts closed if none of its descendants match.
When the user opens it, all its children show, so finding "France" leads to
Lyon.

This view does not change `expanded`. The user can close and open branches in
it, and the next change of the text resets that. Clearing the text returns the
tree to the branches that were expanded before.

### Loading, empty, disabled, read-only, and error states

- An item with `hasChildren` and no `children` is a branch. When it is expanded
  with `loading` set, it has `aria-busy="true"` and visible loading text.
  Without `loading` and without children, it is an open, empty branch.
- Root `loading` shows `messages.loading` and hides the empty text. Items that
  are present can still be chosen. During a search, the view and the match count
  wait until `loading` is false again, so a server search does not first open
  the whole tree.
- No items shows `messages.empty`, and no matches shows `messages.noMatches`.
- A disabled item cannot be chosen, opened or focused. Its children can, if it
  is already open, as in `GhostTree`.
- There is no read-only mode, as in `GhostSelect`.
- Without a value, `required` blocks submission through the form mirror and
  moves focus to the trigger, as in `GhostSelect`.

### Async behavior

Children belong to the item object that holds them, so a slow response for one
branch cannot show up under another. A response for a branch that has been
closed updates data that is not visible and moves nothing.

For server search, the application binds `search`, sets `loading` in the same
handler, gates responses itself (for example with
[`useGhostComboboxAsyncSearch`](/specs/combobox#useghostcomboboxasyncsearch) and
its own counter), and replaces `items`. A result never opens a closed field.

## Consumer data

Items are read by reference and never cloned, sorted or changed. The slots and
`filter` are typed from `TItem`. Applications with other field names map their
data first, as for `GhostBoard`. Values must be unique in the whole tree: the
first item in tree order wins and development builds warn about the others.

## Accessibility contract

### Semantics and relationships

- **Trigger:** `role="combobox"` with `aria-haspopup="dialog"`, `aria-expanded`,
  `aria-controls`, and `aria-required` and `aria-invalid` when they apply. The
  name comes from the consumer or `GhostField`, whose bindings go on this part.
  The value text is the combobox value.
- **Content:** a non-modal `role="dialog"` with the trigger's label: its
  `aria-label`, its `aria-labelledby`, or the `GhostField` label. It does not
  refer to the trigger itself, whose text is the choice. With a plain
  `<label for>` the consumer names the content with `aria-label`.
- **Search:** a native text input named by `messages.search`, with
  `aria-controls` for the tree.
- **Tree:** a `GhostTree` in single mode, named by `messages.tree`. The chosen
  item has `aria-selected="true"`.
- One polite live region announces match counts, loading and the empty states.

### Keyboard interaction

| Focus   | Key                                                | Result                                                                                                                                    |
| ------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Trigger | `Enter` / `Space` / `ArrowDown` / `ArrowUp`        | Opens.                                                                                                                                    |
| Search  | `ArrowDown`                                        | Moves to the first match, or without a query to the tree's Tab stop.                                                                      |
| Search  | `Enter`                                            | With a query, the same as `ArrowDown`. Always prevented, so it never submits an owning form.                                              |
| Tree    | [GhostTree keys](/specs/tree#keyboard-interaction) | Movement, opening and closing with the horizontal arrows (mirrored in RTL), `Home`, `End`, `*` and typeahead.                             |
| Tree    | `Enter` / `Space`                                  | Chooses the item, closes, and focuses the trigger. With `leafOnly`, opens or closes a branch.                                             |
| Content | `Escape`                                           | Closes without a change and focuses the trigger. One press is enough, also with search text.                                              |
| Content | `Tab` / `Shift+Tab`                                | Moves between the search field and the tree. Past either end, focus goes to the stop after or before the trigger, and the content closes. |

Search field keys that belong to an active IME composition are left alone.

### Pointer interaction

A press on an item's row chooses it. A press on the disclosure mark only opens
or closes the branch. With `leafOnly`, a press anywhere on a branch row does
that.

### Focus behavior

Opening focuses the search field. Without `searchable`, it focuses the chosen
item, else the first enabled one. If the focused item is removed or filtered
out, focus follows the `GhostTree` recovery rules, and goes to the search field,
else to the content, when no item is left. Leaving the content by `Tab` or by a
press elsewhere closes it, and focus stays where the user put it. This differs
from `GhostPopover`, which stays open, and matches `GhostSelect`.

### Assistive technology expectations

The closed field reads like a select: "Category, combobox, Lyon". In the tree,
level, position and expanded state come from the nested tree markup.

## Rendering and customization

Classes `ghost-tree-select-trigger`, `ghost-tree-select-content` and
`ghost-tree-select-value`. Parts `trigger`, `value`, `content`, `search`,
`tree`, `item`, `label`, `toggle`, `loading` and `empty`. Attributes
`data-state`, `data-placeholder`, `data-match` and `data-disabled`. The themed
trigger looks like `GhostSelectTrigger`, including its default open mark, and
rows use the `GhostTree` recipe.

## Environment behavior

### SSR and hydration

The value text comes from `items`, so the server renders the chosen label.
Closed content is not rendered.

### Mobile and touch

The content fits the visual viewport and scrolls inside. Indentation is limited
so that labels at deep levels stay readable at 320 CSS pixels. Opening focuses
the search field and so shows the on-screen keyboard; `searchable` can be turned
off for short trees.

## Performance

Designed for up to about a thousand loaded items. An index by value is built
once per `items` change, search is linear in loaded items, and collapsed
branches outside a search do not render their children.

## Composition

Uses the `GhostPopover` primitives with the close behavior of
`GhostSelectContent`, `GhostInput` and `GhostTree`, and the single-value form
mirror of `GhostSelect`. The search field has no form owner, so it is not
submitted and a form reset does not reach it. `GhostTree` gets no new public
API: filtering and lazy children are built with its controlled `expanded` and
its parts.

## Test plan

| Guarantee                                         | A violation looks like                                             | Evidence                                             |
| ------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------- |
| Search, expand and choose work by keyboard alone. | A match in a collapsed branch cannot be reached.                   | Browser: full path, `FormData`, LTR and RTL          |
| `Escape` changes nothing.                         | The focused item becomes the value.                                | Browser: from search and tree, inside a dialog       |
| The choice survives new data.                     | A refresh without the item clears the field or submits nothing.    | Vue: removed, moved, renamed and restored item       |
| Reopening after a reorder finds the choice.       | Focus or scroll goes to the item now at the old position.          | Browser                                              |
| Search does not disturb expansion.                | Clearing the text leaves every branch open, or emits `expanded`.   | Vue and browser                                      |
| Late children stay in their branch.               | Opening B while A loads shows A's children under B or moves focus. | Browser: out-of-order responses                      |
| Lazy branches load during a search too.           | Opening a found branch requests nothing and stays empty.           | Browser: `toggle` in both views                      |
| A found branch leads to its children.             | "France" is found with `leafOnly`, and opening it shows nothing.   | Browser                                              |
| Leaving keeps the new focus.                      | `Tab` to the next field jumps back to the trigger.                 | Browser: `Tab`, `Shift+Tab` and press, three engines |
| `leafOnly` never commits a branch.                | `Enter` on a branch closes the field.                              | Browser: keyboard and pointer                        |

Also cover a refusing parent for each model, duplicate values, disabled
branches, form reset, required, `GhostField` bindings, axe closed, open,
searching and empty, hydration, and type fixtures for an extended item. Review
NVDA with Firefox, VoiceOver with Safari and VoiceOver on iOS before `stable`.

## Documentation plan

`docs/components/tree-select.md` with a category field, a path display,
`leafOnly`, children loaded on demand and server search. Say when a grouped
select or a combobox is enough.

## Compatibility and release impact

Additive minor Changesets for both packages. Tree, select and popover contracts
do not change.

## Open architectural questions

None blocking. The approval of 2026-12-25 covers these choices:

1. One choice only in the first version.
2. The search field and the tree are separate stops in a small dialog, because
   the left and right arrows cannot serve both a text field and a tree.
3. This contract replaces a separate cascader.

## Available height (approved) {#tree-select-available-height}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1327](https://github.com/zprue743/ghostvue/pull/1327). Design approval only. Implemented in
> [PR #1342](https://github.com/zprue743/ghostvue/pull/1342).

**Problem.** A headless app has to keep the popup inside the window itself. The number it needs is
there, but under a private name. The select, the combobox and the menus have public
names for it, and the [date picker](/specs/date-picker) gets one for `0.10.0`.

**Contract.** The property on `GhostTreeSelectContent` gets a public name. What it
measures does not change: the height between the trigger and the edge of the window, on
the side where the popup is.

| Public name                            | Private name today                      |
| -------------------------------------- | --------------------------------------- |
| `--ghost-tree-select-available-height` | `--_ghost-tree-select-available-height` |

```css
.my-tree-select-popup {
  max-block-size: var(--ghost-tree-select-available-height);
  overflow: auto;
}
```

- **The private name goes away, without an alias.** Names that start with `--_` are not
  public, and both packages are released together.
- **The themed tree select** looks and scrolls as it does now. It reads the new name.
- **Keyboard and screen reader.** Nothing changes.
- **`--_ghost-tree-select-trigger-width`** stays private. Nobody asked for it.

**Size.** None: one name changes.

**Tests.** A browser test at 375px with 200% text on the headless example, which gains the
CSS above: the popup is inside the window, and the search field and the last item can be
reached by touch, wheel and keyboard. A Vue test that the name is set while open and gone
after close. The screenshots stay as they are.

**Compatibility.** Minor Changesets for both packages. The guide and the manifest list the
name. An app that copied the private name from the recipe has to rename it; the Changeset
says so.

## Narrowed v-model type (accepted) {#tree-select-model-type}

> [!NOTE]
> **Accepted for `0.10.0`** under the instruction @zprue743 gave on 2026-12-28 to go ahead
> with `0.10.0` work without waiting for approvals. The maintainer has not read this text;
> an independent agent reviewed it. Recorded in
> [PR #1369](https://github.com/zprue743/ghostvue/pull/1369). Design approval only. Implemented in
> [PR #1387](https://github.com/zprue743/ghostvue/pull/1387).

**Problem.** Under `strictTemplates`,
`<GhostTreeSelect v-model="team" default-value="a">` does not compile with a
`ref<string>`, because the payload is always `string | undefined`. The same line compiles
with `GhostSelect`, which got this in its
[narrowed v-model typing amendment](/specs/select#narrowed-model-typing-amendment).

**Contract.** The rule of `GhostSelect` applies. Only types change.

| Template                                                              | Payload                           |
| --------------------------------------------------------------------- | --------------------------------- |
| No `default-value`                                                    | `string \| undefined` (unchanged) |
| A string `default-value`                                              | `string`                          |
| `:default-value` with the type `string \| undefined`, see "Third row" | `string \| undefined` (unchanged) |

- **Why it holds.** A person can only choose an item, which sends its string. The one
  way to `undefined` is a form reset, and that restores `defaultValue`, in controlled mode
  too.
- **Third row.** It needs `exactOptionalPropertyTypes`. Without that option TypeScript
  drops `undefined` when it infers the type of an optional prop, so the payload is
  `string` and a reset can still write `undefined`. `GhostSelect` has the same limit. The
  guide says to leave `default-value` out, or to pass a value that is always a string.
- **Not for empty fields.** `default-value=""` also gives `string`, but `''` counts as a
  value: the placeholder does not show. A field that can be empty keeps
  `ref<string | undefined>`.
- **Types.** The root gets a second type parameter, `Seed`, the type of `defaultValue`. It
  defaults to `string | undefined`, so `GhostTreeSelect<Item>` and
  `GhostTreeSelectProps<Item>` keep their meaning. `defaultValue` is typed
  `defaultValue?: Seed`, without `| undefined`, for the reason the select amendment gives.
  A new exported type, `GhostTreeSelectModelValue<Seed>`, names the payload, as
  `GhostSelectModelValue` does.
- **Explicit type arguments.** `GhostTreeSelect<Item, string>` in a render function is a
  promise by the author that `defaultValue` is passed. It is not checked, because both
  packages export the same root. Templates infer the type and need no arguments.
- **Unchanged.** `modelValue` accepts `string | undefined`, the item type is still inferred
  from `items`, and the values stay strings.
- **Themed.** `@ghostvue/themes` exports the same root, so it gets the same types.

**Tests.** In the strict-templates fixture `ModelNarrowing.vue`, for both exports: each row
of the table with a matching ref and with a `ref<string | undefined>`, and a `ref<string>`
that must still fail in the first and third row. A Vue test that a controlled field with a
`defaultValue` emits that string, never `undefined`, on a form reset.

**Size and accessibility.** No effect.

**Documentation.** The guide says it as the guide of `GhostSelect` does.

**Compatibility.** Type-only. A `ref<string | undefined>` and a handler for
`string | undefined` compile in every row. Under `exactOptionalPropertyTypes`, an object
typed `GhostTreeSelectProps<Item>` may still hold `defaultValue: undefined`. Minor
Changesets for both packages.
