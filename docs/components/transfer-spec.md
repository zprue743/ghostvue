---
schemaVersion: 1.0.0
component: GhostTransfer
components:
  - GhostTransfer
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting the choices listed under "Open architectural questions", after an independent review whose recommended changes were applied. The approved text merged in PR #1088: https://github.com/zprue743/ghostvue/pull/1088. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-transfer.manifest.json
  - packages/themes/manifests/ghost-transfer.manifest.json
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

# GhostTransfer specification

**Status:** Approved for 0.9.0 on 2026-12-25 and implemented. The manual
screen reader checks are open.

**Related:** [GhostListbox](/specs/listbox), which both lists use,
[GhostCombobox](/specs/combobox) and [GhostDataTable](/specs/data-table).

## Purpose and user problems

`GhostTransfer` assigns items by moving them between two visible lists, such as
available and granted permissions, or people outside and inside a team. Both
sides stay in view, so a user can review the whole assignment before saving.

Two `GhostListbox` components and two buttons give the layout. What applications
then get wrong is the move itself: focus disappears with the moved rows, marks
on rows hidden by a filter are moved unseen or lost, and nothing tells a screen
reader user what happened.

Use a multiple `GhostCombobox` when only the chosen items matter, and
`GhostDataTable` with row selection when a decision needs several columns.

## Non-goals

- Ordering the target list. Items keep the order of `items` on both sides.
- Dragging items between lists, more than two lists, and nested items.
- Virtualized or paged lists.
- Native `required` validation. Validate the model in the application or in
  `GhostForm`.

## Public API

```vue
<GhostTransfer
  v-model="granted"
  :items="permissions"
  source-label="Available permissions"
  target-label="Granted permissions"
  aria-labelledby="permissions-heading"
  filterable
/>
```

### Props and configuration

| Prop            | Type                                      | Default                                 | Contract                                                                                                       |
| --------------- | ----------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `items`         | `readonly TItem[]`                        | required                                | Every item on both sides. `TItem extends GhostTransferItem`. Order is array order.                             |
| `modelValue`    | `readonly string[]`                       | omitted                                 | Controlled values in the target list.                                                                          |
| `defaultValue`  | `readonly string[]`                       | `[]`                                    | Initial uncontrolled values and form reset baseline. Copied at setup.                                          |
| `sourceLabel`   | `string`                                  | required                                | Visible heading and accessible name of the source list.                                                        |
| `targetLabel`   | `string`                                  | required                                | Visible heading and accessible name of the target list.                                                        |
| `filterable`    | `boolean`                                 | `false`                                 | Renders a filter field above each list.                                                                        |
| `filter`        | `(item: TItem, query: string) => boolean` | label contains the query, ignoring case | Matching rule for `filterable`.                                                                                |
| `disabled`      | `boolean`                                 | `false`                                 | Disables lists, filters and buttons. Nothing is submitted. A disabled ancestor `fieldset` has the same effect. |
| `invalid`       | `boolean`                                 | `false`                                 | `aria-invalid` on the target list.                                                                             |
| `name` / `form` | `string`                                  | omitted                                 | One hidden input per target value, as in `GhostTagsInput`.                                                     |
| `messages`      | `Partial<GhostTransferMessages>`          | English                                 | Text overrides.                                                                                                |

```ts
interface GhostTransferItem {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
}

interface GhostTransferMessages {
  add(count: number): string // "Add 2 selected"
  remove(count: number): string // "Remove 2 selected"
  added(count: number, targetLabel: string): string // "2 added to Granted permissions."
  removed(count: number, targetLabel: string): string // "2 removed from Granted permissions."
  filterLabel(listLabel: string): string // "Filter Available permissions"
  filterResults(count: number): string // "4 items"
  count(marked: number, total: number): string // "2 of 14 selected"
  empty: string // "No items"
  noMatches: string // "No matches"
}
```

The themed wrapper adds `size` (`'sm' | 'md'`, default `md`). There is no public
composable in the first version.

### v-model contracts

`v-model` is `string[]`, the values in the target list. Each move emits one new
array and never changes the parent's array.

- Adding keeps the existing model order and appends the added values in `items`
  order. Removing takes values out and keeps the rest as they were.
- A model value with no matching item is not shown, is kept by every move, and
  is still submitted. A temporary gap in the data therefore cannot remove an
  assignment.
- Duplicate model values count once and are collapsed by the next move. Repeated
  item values are a consumer error: the first one wins and development builds
  warn.
- If a controlled parent refuses a move, both lists stay as they were, marks and
  focus stay, and nothing is announced.

### Events, callbacks, slots, and exposed methods

- `update:modelValue(value: string[])`.
- `item` slot with
  `{ item: TItem, side: 'source' | 'target', marked: boolean }`. It must stay
  non-interactive, because an option cannot contain controls.
- Exposed: `element` and `focus()`, which focuses the source list, or the target
  list when the source is empty.

## State model

Each item is in the source or the target, decided only by the model. A **mark**
is a separate, temporary selection inside one list that says what the next move
takes. Marks are not part of the model and are not submitted.

- A move takes the marked, enabled and currently visible items of one list. With
  no filter, all items are visible.
- Marks hidden by a filter are kept and are not moved. The button count covers
  only what will move, and `count` covers all marks, so a difference is visible.
- After a move the moved items are unmarked in both lists. Other marks stay.
- A mark follows its value when `items` is reordered. It is dropped when the
  item disappears, becomes disabled or changes side through the parent.

A disabled item keeps its side and cannot be marked or moved. If it is in the
target, it still counts as assigned.

### Loading, empty, disabled, read-only, and error states

There is no read-only mode, because `GhostListbox` has none. Show a finished
assignment as an ordinary list.

An empty list shows `messages.empty`, or `messages.noMatches` when a filter
hides everything. This text is outside the listbox element, and the list refers
to it with `aria-describedby`. Loading is the consumer's: pass the items when
they arrive.

### Async behavior

None. An application that waits for the server before it updates the model
leaves the items where they are, so the component treats the move as not
accepted. The later update moves them without an announcement, and the
application reports its own progress and result. Pressing again in between emits
an equal array.

If the application updates first and the server then refuses, the parent
restores the model and the items return to their former side without an
announcement.

## Consumer data

Items are read by reference and never cloned, sorted or changed. Additional
fields on `TItem` are available in the `item` slot with their types.
Applications with other field names map their data to `value` and `label` first,
as for `GhostBoard`.

## Accessibility contract

### Semantics and relationships

- The root is `role="group"` and needs `aria-label` or `aria-labelledby`.
- Each side is a [GhostListbox](/specs/listbox) in multiple mode, named by its
  visible heading. `aria-selected` shows marks.
- The two move buttons are native buttons between the lists in reading order:
  the source list, Add, Remove, the target list. Their visible text or
  accessible name includes the number of items they will move.
- When there is nothing to move, a button has `aria-disabled="true"` and stays
  focusable, so focus is not lost when a move uses up the marks.
- One polite live region reports accepted moves and filter result counts.

### Keyboard interaction

| Focus        | Key                                   | Result                                                                                                                              |
| ------------ | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| List         | All `GhostListbox` multiple-mode keys | Movement, `Space` to mark, `Shift` ranges, `Ctrl+A` for all visible items, and typeahead.                                           |
| List         | `Enter`                               | Moves the visible marked items, or the focused item when no visible item is marked. Prevented. Repeated keydown events are ignored. |
| Move button  | `Enter` / `Space`                     | Moves the visible marked items of its side.                                                                                         |
| Filter field | `Escape`                              | Clears a non-empty filter and is prevented. Otherwise not handled.                                                                  |
| Filter field | `Enter`                               | Prevented, so it never submits an owning form.                                                                                      |

There are four Tab stops: source list, Add, Remove, target list. With
`filterable` there are six, with each filter field directly before its list.

### Focus behavior

After `Enter` in a list, focus stays in that list. If the focused item was
moved, focus goes where `GhostListbox` puts it when a focused option is removed:
the next item, else the previous one, else the list itself. After a move button,
focus stays on the button. Items that arrive in the other list never take focus.
Filtering never moves focus out of the filter field.

### Assistive technology expectations

A user hears the list name, its position and size, whether each item is
selected, and "2 added to Granted permissions." after a move. The text direction
of a button label does not carry meaning: "Add" and "Remove" are words, and
arrows are decorative.

## Rendering and customization

Class `ghost-transfer`. Parts `root`, `source`, `target`, `heading`, `count`,
`filter`, `list`, `item`, `empty`, `actions`, `add` and `remove`. Attributes
`data-disabled` and `data-invalid`. The recipe puts the lists side by side when
the component is wide enough and stacks them otherwise, using its own width and
not the page's. Decorative arrows follow the layout and text direction.

## Environment behavior

### SSR and hydration

Both lists render on the server from `items` and the model. Marks and filters
start empty.

### Mobile and touch

A tap toggles a mark, and the buttons move the marks. No gesture is needed.
Stacked lists keep the same reading order and scroll inside a height set by the
recipe.

## Performance

Designed for up to a few hundred items. Splitting and filtering are linear in
the number of items and use a set of model values.

## Composition

Uses `GhostListbox` for each side, including its removal recovery, `GhostInput`
for filters (without a form owner, so they are not submitted or reset by the
form) and `GhostButton` for actions, with their themed versions in the themed
package. Reset follows the [GhostInput policy](/specs/input#v-model-contracts)
and clears marks and filters.

## Test plan

| Guarantee                                 | A violation looks like                                                    | Evidence                                     |
| ----------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------- |
| Several items move both ways by keyboard. | Only the focused item moves, or the emitted values differ from the marks. | Browser: emitted values and `FormData`       |
| Focus is recovered after a move.          | Focus falls to `body` when the last item leaves.                          | Browser: `Enter` and both buttons, last item |
| Hidden marks are never moved.             | Filtering to one row and pressing Add moves three.                        | Browser: count, move, clear the filter       |
| Unknown model values survive.             | A value missing from `items` disappears after an unrelated move.          | Vue                                          |
| Caller arrays are untouched.              | A frozen `items` or model array throws.                                   | Vue with frozen arrays                       |
| Disabled items keep their side.           | `Ctrl+A` and Add move a disabled item.                                    | Browser                                      |
| A disabled `fieldset` stops every route.  | `Enter` in a list still moves items.                                      | Browser                                      |
| A refused move changes nothing.           | The refused move is announced or its marks are cleared.                   | Vue                                          |

Also cover reordering `items` with marks and focus, RTL layout, axe in empty,
filtered and disabled states, hydration, and type fixtures for an extended
`TItem`. Review NVDA with Firefox and VoiceOver with Safari before `stable`.

## Documentation plan

`docs/components/transfer.md` with permissions, a filtered member list, a form,
and guidance on when to use a combobox or a data table instead.

## Compatibility and release impact

Additive minor Changesets for both packages. `GhostListbox` does not change.

## Open architectural questions

None blocking. The approval of 2026-12-25 covers these choices:

1. The target list keeps the order of `items`; ordering is out of scope.
2. A filter limits what moves, and hidden marks wait.
3. No "move all" buttons in the first version. By keyboard, `Ctrl+A` and `Enter`
   move everything. By touch, each item has to be marked, so these buttons are
   the first addition to consider if long lists are common.
