# GhostListbox

`GhostListbox` is a visible list where one or more rows are the current
selection and the user moves through the rows with the keyboard: a mail
message list beside a reading pane, a list of files or saved views, or a
picker panel that stays open on the page. It follows the
[WAI-ARIA APG listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/):
one <kbd>Tab</kbd> stop, arrow, <kbd>Home</kbd> / <kbd>End</kbd>, and
typeahead movement, single or multiple selection with the APG multi-select
keys, desktop-style pointer selection, and a supported route to a context
menu on a row.

Import `GhostListbox`, `GhostListboxOption`, `GhostListboxGroup`, and
`GhostListboxLabel` from `@ghostvue/themes` for styled rows. The
[advanced section](#advanced-headless-composition) uses the same interface
from `@ghostvue/vue`.

## Read mail with a reading pane

<GhostExample id="listbox/mail-list" />

The inbox above imports from `@ghostvue/themes`. It uses
`selection-follows-focus`, so <kbd>Down Arrow</kbd>, <kbd>End</kbd>, and
typing a sender's first letter move the selection and the reading pane
follows. Archive and Delete live in the toolbar above the list and in a
context menu on the row: right-click a message, or focus it and press
<kbd>Shift</kbd>+<kbd>F10</kbd> or the <kbd>Menu</kbd> key. After a delete,
focus moves to the next message.

```vue
<GhostToolbar label="Message actions">
  <!-- aria-disabled, not disabled: the last message leaves focus here. -->
  <GhostButton :aria-disabled="selected ? undefined : 'true'" @click="archive(selected)">
    Archive
  </GhostButton>
</GhostToolbar>
<GhostContextMenu>
  <GhostContextMenuTrigger as="div" focus-target="descendant">
    <GhostListbox v-model="selected" aria-labelledby="inbox-heading" aria-describedby="inbox-hint">
      <GhostListboxOption v-for="message in messages" :key="message.id" :value="message.id">
        …
      </GhostListboxOption>
    </GhostListbox>
  </GhostContextMenuTrigger>
  <GhostContextMenuContent>
    <GhostContextMenuItem @select="archive(selected)">Archive</GhostContextMenuItem>
  </GhostContextMenuContent>
</GhostContextMenu>
```

## Select several messages

<GhostExample id="listbox/mail-list-multiple" />

`multiple` makes the model a `string[]`. With
`selection-behavior="replace"`, a plain click selects only that row as in a
desktop mail client, <kbd>Shift</kbd>+click selects a range, and
<kbd>Ctrl</kbd>+click (<kbd>Cmd</kbd>+click on macOS) adds or removes one
row. Touch has no modifiers, so the **Select** button switches plain taps to
the default `toggle` behavior. The polite status line announces the
selection count, because range and select-all changes are not announced row
by row.

## Pick several options

<GhostExample id="listbox/multiple" />

The default `selection-behavior="toggle"` adds or removes a row on click,
tap, or <kbd>Space</kbd>, like a multiple `GhostSelect`. The model keeps
selection order: a new value is appended, and a range or select-all appends
the new values in rendered order.

## Group options

<GhostExample id="listbox/groups" />

`GhostListboxGroup` renders `role="group"` named by the `GhostListboxLabel`
inside it. Labels are not focusable. Disabled options are skipped by the
arrow keys, typeahead, ranges, and <kbd>Ctrl</kbd>+<kbd>A</kbd>.

## Lay options out in a row

<GhostExample id="listbox/horizontal" />

`orientation="horizontal"` moves focus with <kbd>Left Arrow</kbd> and
<kbd>Right Arrow</kbd> in reading order, flipped when the list is
right-to-left.

## When to use something else

| Need                                                  | Use                                                    |
| ----------------------------------------------------- | ------------------------------------------------------ |
| A value picked from a popup, or submitted with a form | `GhostSelect` (or `GhostCombobox` to filter by typing) |
| One choice from a few, always visible, inside a form  | `GhostRadioGroup`                                      |
| Several independent checkboxes in a form              | `GhostCheckboxGroup`                                   |
| Nested items with expand and collapse                 | `GhostTree`                                            |
| Rows with cells, or buttons and inputs inside rows    | `GhostDataGrid`                                        |
| A focus-only composite with no selection              | `useRovingFocus`                                       |

The listbox has no `name` and renders no hidden inputs. Forms submit the
model themselves or use the form controls above.

## Selection

- **Single mode.** `v-model` is `string | undefined`. Clicking the selected
  option, or pressing <kbd>Space</kbd> on it, keeps it selected and emits
  nothing; clear the selection in code by setting `undefined`.
- **Multiple mode.** `v-model` is `string[]`, never `undefined`. The
  listbox never mutates the array you pass, emits a new array for every
  change, and tolerates frozen arrays.
- **One emit per gesture.** A range, <kbd>Shift</kbd>+click, or
  <kbd>Ctrl</kbd>+<kbd>A</kbd> emits once with the whole new array. A
  gesture that changes nothing emits nothing.
- **Hidden rows.** Filtering or removing an option never removes its value
  from the model. Toggles, ranges in `toggle` behavior, and
  <kbd>Ctrl</kbd>+<kbd>A</kbd> keep values whose option is not mounted; a
  replacing gesture (a plain or <kbd>Shift</kbd>+click with
  `replace`, or opening the context menu on an unselected row) drops them,
  so an action never reaches rows the user cannot see. To make "delete
  removes from the selection" true, update the model in the same handler
  that removes the data.
- **Consumer shortcuts.** Your `@keydown`, `@click`, and `@contextmenu`
  listeners on the root or an option run first. Call `preventDefault()` to
  skip the listbox's handling, for example to open a message on
  <kbd>Enter</kbd> or delete it on <kbd>Delete</kbd>.

## Row actions and context menus

Options cannot contain buttons, so row actions take two routes:

1. **A visible control outside the list that acts on the selection** (a
   toolbar or a menu button). Every action in a row's context menu must also
   be here. It is the route that works for every user, including keyboards
   with no <kbd>Menu</kbd> key on macOS and touch screen reader users.
2. **A context menu on the row**, as a shortcut. Wrap the listbox in
   `GhostContextMenuTrigger` with `focus-target="descendant"`. The wrapper
   is not a tab stop, the menu opens for the option under the pointer or the
   focused option, and focus returns to that option on close.

When the menu opens on an option that is **not selected**, the selection
becomes that option; on a selected option the whole selection is kept. So
the menu always acts on the selection and always includes the row it was
opened on. In multiple mode, opening it from the keyboard on an unselected
row collapses a multi-row selection to that row; announce the new count in a
live region, as the mail examples do. Disabled options, group labels, the
list's padding, an empty list, and a disabled list do not open the menu.

A short hint such as "Press Shift+F10 or the Menu key for message actions"
can be referenced with `aria-describedby` on the listbox. It is a
supplement: screen readers do not reliably read a listbox description when
focus lands on an option.

## Keyboard

Keys act on the focused option. On macOS, <kbd>Cmd</kbd> takes the place of
<kbd>Ctrl</kbd> in every <kbd>Ctrl</kbd> chord. Unlisted chords and keys that
belong to an IME composition are left to the browser.

| Key                                                               | Single mode                                                   | Multiple mode                                      |
| ----------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------- |
| <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd>                  | Enter or leave the list through its one tab stop.             | Same.                                              |
| <kbd>Down Arrow</kbd> / <kbd>Up Arrow</kbd>                       | Focus the next or previous enabled option.                    | Same; the selection does not change.               |
| <kbd>Home</kbd> / <kbd>End</kbd>                                  | Focus the first or last enabled option.                       | Same.                                              |
| Printable characters                                              | Typeahead on `textValue` (500 ms buffer).                     | Same.                                              |
| <kbd>Space</kbd>                                                  | Select the focused option.                                    | Toggle it and set the range anchor.                |
| <kbd>Enter</kbd>                                                  | Select the focused option.                                    | Not handled; use it for your own action.           |
| <kbd>Shift</kbd>+<kbd>Down Arrow</kbd> / <kbd>Up Arrow</kbd>      | Same as without <kbd>Shift</kbd>.                             | Move and toggle the newly focused option.          |
| <kbd>Shift</kbd>+<kbd>Space</kbd>                                 | Not handled.                                                  | Select from the anchor to the focused option.      |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Home</kbd> / <kbd>End</kbd> | Not handled.                                                  | Select to the first or last option and focus it.   |
| <kbd>Ctrl</kbd>+<kbd>A</kbd>                                      | Not handled.                                                  | Select every enabled option, or deselect them all. |
| <kbd>Shift</kbd>+<kbd>F10</kbd> / <kbd>Menu</kbd>                 | Open the row's context menu inside a descendant-mode trigger. | Same.                                              |
| <kbd>Escape</kbd>                                                 | Not handled, so an enclosing dialog closes.                   | Same.                                              |

With `selection-follows-focus` in single mode, arrows, <kbd>Home</kbd> /
<kbd>End</kbd>, and typeahead also select. `loop` wraps the arrow keys.

## Pointer

A click or tap focuses the option without a visible ring and then:

| Gesture                                | Single     | Multiple, `toggle`             | Multiple, `replace`                   |
| -------------------------------------- | ---------- | ------------------------------ | ------------------------------------- |
| Click or tap                           | Select it. | Toggle it.                     | Select only it.                       |
| <kbd>Ctrl</kbd> / <kbd>Cmd</kbd>+click | Select it. | Toggle it.                     | Toggle it.                            |
| <kbd>Shift</kbd>+click                 | Select it. | Add the range from the anchor. | Replace the selection with the range. |

<kbd>Shift</kbd>+click does not select page text. On macOS
<kbd>Ctrl</kbd>+click is a secondary click and opens the context menu.

In a themed list, each selected option has a muted fill. With a single choice it
also has medium weight and a bar at its start edge. With `multiple` it has a check
at its end edge, which you can [replace with your own mark](./select.md#option-checks).
The option under the pointer only gets a light tint, so the two stay easy to tell
apart.

## Focus and removal

Before the user moves in the list, the tab stop is the first selected
enabled option, else the first enabled option. An empty or disabled list is
itself the tab stop, so <kbd>Tab</kbd> still reaches its name. When options
are removed, the tab stop moves to the option that followed the removed one
(even if the same update moved it), else the one before it; an option
inserted in its place in the same update comes first. If the removed option
had focus, focus moves too. Recovery never changes the selection.

`focusOption(value)` on a template ref moves the tab stop and focus to an
option without selecting it, and returns `false` for a missing or disabled
option.

## Server rendering

Server HTML carries the roles, `aria-selected` from the initial model, and
ids from `useGhostId`. The selected option (or the first option when nothing
is selected) renders `tabindex="0"`; a disabled root renders it on the root.
A stale model value or an empty list renders no stop until the page
hydrates. Hydration does not move focus.

## Accessibility

- Name the listbox with `aria-label` or `aria-labelledby`; a missing name
  logs a development warning.
- An option's text is its accessible name. Put the words that identify a
  row first (for a message, the sender and subject), so screen readers read
  them first, and use `text-value` to make typeahead match them.
- Options may not contain buttons, links, inputs, or other focusable
  controls. Use `GhostDataGrid` for rows with in-row controls.
- Selection changes on the focused option are announced through
  `aria-selected`. Announce bulk changes, such as "12 messages selected", in
  your own polite live region.
- Scrolling is yours: give the listbox, or a `GhostScrollArea` around it, a
  height and `overflow: auto`. Keyboard movement keeps the focused option in
  view.

## Advanced: headless composition

For teams that bring their own design system, the same parts ship unstyled
from `@ghostvue/vue`. Style them through `data-part` (`listbox`, `option`,
`group`, `label`), `aria-selected` or `data-state="checked"`,
`data-disabled`, and `:focus-visible`.

<GhostExample id="listbox/basic" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-listbox begin -->

<!-- Source: styling in packages/vue/manifests/ghost-listbox.manifest.json, packages/vue/manifests/ghost-listbox-group.manifest.json, packages/vue/manifests/ghost-listbox-label.manifest.json, packages/vue/manifests/ghost-listbox-option.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component            | Hook                                         | Description                                                               |
| -------------------- | -------------------------------------------- | ------------------------------------------------------------------------- |
| `GhostListbox`       | `data-part="listbox"`                        | role="listbox" root rendered by GhostListbox.                             |
| `GhostListbox`       | `data-orientation`: `vertical`, `horizontal` | Mirrors aria-orientation on the root.                                     |
| `GhostListbox`       | `data-multiple` (presence)                   | Present on the root in multiple mode.                                     |
| `GhostListbox`       | `data-disabled` (presence)                   | Present on a disabled root.                                               |
| `GhostListboxGroup`  | `data-part="group"`                          | role="group" container rendered by GhostListboxGroup.                     |
| `GhostListboxLabel`  | `data-part="label"`                          | Group label rendered by GhostListboxLabel.                                |
| `GhostListboxOption` | `data-part="option"`                         | role="option" row rendered by GhostListboxOption.                         |
| `GhostListboxOption` | `data-state="checked"`                       | data-state on a selected option.                                          |
| `GhostListboxOption` | `data-disabled` (presence)                   | Present on a disabled option (own flag, root flag, or a duplicate value). |
| `GhostListboxOption` | `data-value` (presence)                      | The option value string (free-form, so no fixed values are listed).       |

The components on this page also set `[aria-orientation]`, `[aria-selected]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-listbox end -->

## API

See the [generated component references](/reference/) for props, emits,
slots, exposed members, and styling hooks.

<!-- @generated docs-api:vue/ghost-listbox begin -->

<!-- Source: packages/vue/manifests/ghost-listbox.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                    | Type                                                    | Default      | Description                                                                                                      |
| ----------------------- | ------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------- |
| `as`                    | `GhostListboxElement` `'div' \| 'ol' \| 'ul'`           | `"div"`      | Host element. Options inside a `ul` / `ol` root use `as="li"`; groups are supported only with the default `div`. |
| `defaultValue`          | `GhostListboxValueInput<Multiple>`                      | —            | Initial selection in uncontrolled mode. Copied at setup.                                                         |
| `disabled`              | `boolean`                                               | `false`      | Disables every option. The selection stays visible and unchanged.                                                |
| `loop`                  | `boolean`                                               | `false`      | Arrow keys wrap from the last option to the first and back.                                                      |
| `modelValue`            | `GhostListboxValueInput<Multiple>`                      | —            | Controlled selection. `undefined` is uncontrolled.                                                               |
| `multiple`              | `boolean`                                               | —            | Multiple selection (`string[]` model). Read once at setup.                                                       |
| `orientation`           | `GhostListboxOrientation` `'horizontal' \| 'vertical'`  | `"vertical"` | Which arrow keys move focus. Horizontal arrows follow reading direction.                                         |
| `selectionBehavior`     | `GhostListboxSelectionBehavior` `'replace' \| 'toggle'` | `"toggle"`   | Multiple mode only: what a plain click or tap does.                                                              |
| `selectionFollowsFocus` | `boolean`                                               | `false`      | Single mode only: arrow keys, `Home` / `End`, and typeahead also select the newly focused option.                |

| Slot      | Slot props                                                              | Description                                            |
| --------- | ----------------------------------------------------------------------- | ------------------------------------------------------ |
| `default` | `activeValue: string \| undefined`, `selectedValues: readonly string[]` | `GhostListboxOption` and `GhostListboxGroup` children. |

<!-- @generated docs-api:vue/ghost-listbox end -->

<!-- @generated docs-api:themes/ghost-listbox begin -->

<!-- Source: packages/themes/manifests/ghost-listbox.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostListbox` API, which it forwards.

<!-- @generated docs-api:themes/ghost-listbox end -->

### `GhostListboxOption`

<!-- @generated docs-api:vue/ghost-listbox-option begin -->

<!-- Source: packages/vue/manifests/ghost-listbox-option.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop        | Type                | Default  | Description                                                          |
| ----------- | ------------------- | -------- | -------------------------------------------------------------------- |
| `as`        | `string \| TTarget` | `"div"`  | Host element. Use `li` inside a `ul` / `ol` root.                    |
| `disabled`  | `boolean`           | `false`  | The option cannot be focused or selected.                            |
| `textValue` | `string`            | —        | Text used for typeahead; defaults to the trimmed text content.       |
| `value`     | `string`            | Required | Identity of the option. Unique within the root; `''` is unsupported. |

| Slot      | Slot props                                                                      | Description                                                               |
| --------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `default` | `active: boolean`, `disabled: boolean`, `focused: boolean`, `selected: boolean` | Option content; receives `selected`, `disabled`, `active`, and `focused`. |

<!-- @generated docs-api:vue/ghost-listbox-option end -->

### `GhostListboxGroup` and `GhostListboxLabel`

`GhostListboxGroup` takes `as` (default `div`) and renders `role="group"`
labelled by its `GhostListboxLabel`. Groups cannot be nested and are
supported only with the default `div` root.

## Specification

See the [GhostListbox specification](/specs/listbox).
