---
schemaVersion: 1.0.0
component: GhostCombobox
components:
  - GhostCombobox
  - GhostComboboxInput
  - GhostComboboxTrigger
  - GhostComboboxContent
  - GhostComboboxOption
  - GhostComboboxGroup
  - GhostComboboxLabel
  - GhostComboboxEmpty
  - GhostComboboxVirtualOptions
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: "Recorded on 2026-12-19 on behalf of zprue743 under the maintainer's standing approval for reviewed specs: the independent spec-versus-shipped review in PR #890 (https://github.com/zprue743/ghostvue/pull/890) recommended approval once its blocking defect was fixed, which PR #894 (https://github.com/zprue743/ghostvue/pull/894) did for a required multiple combobox inside a field. Design approval only; not merge approval of any implementation. On 2026-12-24 the list height amendment was approved on behalf of zprue743, under the maintainer's delegation of pull request decisions for 0.8.0, in PR #1034: https://github.com/zprue743/ghostvue/pull/1034. On 2026-12-25 zprue743 approved the types, size and list width amendment, in the text merged with this record, after an independent review whose blocking findings were applied. Design approval only; not merge approval of any implementation. zprue743 approved the long lists amendment on 2026-12-27, as written in PR #1319: https://github.com/zprue743/ghostvue/pull/1319. Design approval only. On 2026-12-31 zprue743 approved the option check amendment of the Select specification, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation."
manifests:
  - packages/vue/manifests/ghost-combobox.manifest.json
  - packages/vue/manifests/ghost-combobox-input.manifest.json
  - packages/vue/manifests/ghost-combobox-trigger.manifest.json
  - packages/vue/manifests/ghost-combobox-content.manifest.json
  - packages/vue/manifests/ghost-combobox-option.manifest.json
  - packages/vue/manifests/ghost-combobox-group.manifest.json
  - packages/vue/manifests/ghost-combobox-label.manifest.json
  - packages/vue/manifests/ghost-combobox-empty.manifest.json
  - packages/vue/manifests/ghost-combobox-virtual-options.manifest.json
  - packages/themes/manifests/ghost-combobox.manifest.json
  - packages/themes/manifests/ghost-combobox-input.manifest.json
  - packages/themes/manifests/ghost-combobox-trigger.manifest.json
  - packages/themes/manifests/ghost-combobox-content.manifest.json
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

# GhostCombobox specification

**Status:** Approved on 2026-12-19 on behalf of @zprue743 under the
maintainer's standing approval for reviewed specs, after the independent review
of the reconciliation (2026-12-15) in [PR #890](https://github.com/zprue743/ghostvue/pull/890)
and the fix of its blocking defect in [PR #894](https://github.com/zprue743/ghostvue/pull/894);
recorded in [PR #914](https://github.com/zprue743/ghostvue/pull/914).

> **Amendment (approved 2026-12-24):** the open list's height and scroll
> position are specified in the [List height amendment](#list-height-amendment).

> **Amendment (approved 2026-12-25, ships in 0.9.0):** types that follow
> `multiple`, a themed `size`, and a list as wide as its input. See
> [Types, size and list width](#types-size-width-amendment), which wins where it
> differs from the text above it.

> **Amendment (approved 2026-12-27, ships in 0.10.0):** lists with thousands of options. See
> [Very long lists](#long-lists-amendment), which wins where it differs from the text above it.

> **Amendment (approved 2026-12-31 for 0.12.0, not implemented yet):** a check for chosen options when several can be chosen. See
> [Check for several chosen options](/specs/select#option-check-amendment) in the Select specification.

## Purpose and user problems

`GhostCombobox` is an accessible **editable** combobox with **list autocomplete**
from the WAI-ARIA APG
[Combobox with list autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/)
pattern. Users type in a text field, see a positioned list of suggestions, and pick
one or more values. It targets filter fields, async lookups, and form fields
composed with `GhostField`.

Filtering and fetching are **consumer-owned**: the component renders whatever
options are in the tree, emits the current query, and never filters option text
internally. Loading and empty surfaces are first-class. Assistive technology users
get combobox + listbox semantics, `aria-activedescendant` highlight sync,
result-count and loading announcements via a polite live region, and labeled
options inside `GhostField`. The control participates in native HTML forms via
hidden submit input(s) and `useNativeFormReset`, consistent with `GhostSelect`.

## Non-goals

- Internal filtering, fuzzy match, or highlight rendering of query substrings.
- Built-in data fetching, debouncing, or caching (helpers document async patterns).
- Creatable options, free-text values without a matching option, or inline tag
  chip editing (follow-ups).
- Replacing `GhostSelect` select-only UX or changing `GhostSelect` behavior.
- `GhostDropdownMenu` action-menu semantics.
- A bundled virtualizer dependency or DOM recycling implementation.
- Changing overlay primitive public APIs or inventing a new styling-hooks
  contract.

## Public API

### Parts and exports

Headless `@ghostvue/vue`:

- `GhostCombobox` — root provider, value model, search request generation, live
  region, form submit input(s). It renders no element of its own: the slot
  content, the live region, and the form mirror(s) are siblings, and
  attributes that are not props are discarded
- `GhostComboboxInput` — editable `role="combobox"` text field
- `GhostComboboxTrigger` — optional companion control (e.g. open chevron) that
  toggles the listbox; not the combobox itself
- `GhostComboboxContent` — portaled listbox surface
- `GhostComboboxOption` — `role="option"` item
- `GhostComboboxGroup` — optional `role="group"` wrapper
- `GhostComboboxLabel` — group label (`id` for `aria-labelledby`)
- `GhostComboboxEmpty` — visible when the list is open, not loading, and zero
  registered options
- `useGhostCombobox` — state, registry, keyboard highlight, form helpers
- `useGhostComboboxAsyncSearch` — tracks the root-emitted `search.requestId` so
  stale fetch responses never apply after a newer query
- Types for props, exposed refs, context, and composable options

Themed `@ghostvue/themes`:

- The same part names with default input, list surface, and option styles

### Props and configuration

#### `GhostCombobox` (root)

| Prop            | Type                              | Default     | Contract                                                                                                                             |
| --------------- | --------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `modelValue`    | `string \| string[] \| undefined` | `undefined` | Controlled selection. Shape follows `multiple`. Once defined, a later `undefined` clears the selection (`allowControlledUndefined`). |
| `defaultValue`  | same                              | `undefined` | Uncontrolled initial selection. Form reset restores the current `defaultValue` (see [form reset](#form-reset)).                      |
| `multiple`      | `boolean`                         | `false`     | Multi-select toggles membership in `string[]`; single keeps `string`.                                                                |
| `search`        | `string \| undefined`             | `undefined` | Controlled query text in the input. Omit for uncontrolled search field.                                                              |
| `defaultSearch` | `string`                          | `''`        | Initial query when `search` is omitted.                                                                                              |
| `name`          | `string`                          | `undefined` | `name` of the visually hidden submit mirror. When omitted, no mirror is rendered and the combobox submits nothing.                   |
| `form`          | `string`                          | `undefined` | Id of an external `<form>` that the submit mirror and the input belong to.                                                           |
| `disabled`      | `boolean`                         | `false`     | Disables input, trigger, and options.                                                                                                |
| `required`      | `boolean`                         | `false`     | `aria-required` on the input, and native `required` on the submit mirror when `name` is set.                                         |
| `invalid`       | `boolean`                         | `false`     | Sets `aria-invalid` on the combobox input.                                                                                           |
| `open`          | `boolean \| undefined`            | `undefined` | Controlled listbox open state.                                                                                                       |
| `defaultOpen`   | `boolean`                         | `false`     | Initial open when `open` is omitted.                                                                                                 |
| `loading`       | `boolean`                         | `false`     | Announces loading and sets `aria-busy` on the listbox while true.                                                                    |
| `placeholder`   | `string`                          | `undefined` | Passed through to the input when no selection label occupies the field.                                                              |
| `allowDeselect` | `boolean`                         | `false`     | Single mode: re-selecting the active option clears selection.                                                                        |
| `virtualized`   | `boolean`                         | `false`     | Documents windowed lists: highlight moves only among **mounted** options; consumer renders a slice and keeps ids stable per value.   |
| `messages`      | `GhostComboboxMessages`           | `undefined` | Overridable `loading`, `empty`, and `results(count)` announcements and the `required` validation message.                            |

`GhostFieldControl` slot props spread onto `GhostComboboxInput` (see
[Field composition](#field-composition)).

#### `GhostComboboxInput`

| Prop       | Type                  | Default   | Contract                                                              |
| ---------- | --------------------- | --------- | --------------------------------------------------------------------- |
| `as`       | `string \| Component` | `'input'` | Native `input` uses `type="text"`. Combobox host (`role="combobox"`). |
| `disabled` | `boolean`             | `false`   | Combines with root `disabled`. Disables this input only.              |

Native attributes fall through to the input. The part owns `id` (a consumer
`id` is adopted as the input id), `role`, `value`, and the `aria-*` state it
manages. Consumer `@input`, `@keydown`, `@focus`, and `@click` listeners run
before the part's own, and calling `preventDefault()` in one skips the
combobox behavior for that event. `placeholder` and `autocomplete` (default
`off`) may be set on the input; the root `placeholder` prop wins.

#### `GhostComboboxTrigger`

| Prop       | Type                  | Default    | Contract                                                |
| ---------- | --------------------- | ---------- | ------------------------------------------------------- |
| `as`       | `string \| Component` | `'button'` | `type="button"` on native button; toggles listbox open. |
| `disabled` | `boolean`             | `false`    | Combines with root `disabled`.                          |

The trigger has no built-in accessible name. Give an icon-only trigger an
`aria-label`. Consumer `click` and `keydown` listeners run first, and
`preventDefault()` in one stops the trigger's own handling of that event.

#### `GhostComboboxContent`

Same floating/portal props as `GhostSelectContent`:

| Prop        | Type                                    | Default      | Contract                                                         |
| ----------- | --------------------------------------- | ------------ | ---------------------------------------------------------------- |
| `as`        | `string \| Component`                   | `'div'`      | Positioned wrapper element (`role="presentation"`).              |
| `placement` | `GhostComboboxPlacement`                | `'bottom'`   | Side and alignment relative to the input.                        |
| `offset`    | `GhostComboboxOffsetOptions \| boolean` | `undefined`  | Gap between the input and the content.                           |
| `flip`      | `boolean \| GhostComboboxFlipOptions`   | `true`       | Flip to the opposite side when there is no room.                 |
| `shift`     | `boolean \| GhostComboboxShiftOptions`  | `true`       | Shift along the axis to stay in view.                            |
| `strategy`  | `GhostComboboxStrategy`                 | `'absolute'` | CSS positioning strategy.                                        |
| `portal`    | `boolean`                               | `true`       | Teleport the content while it is open. Closed content is inline. |
| `portalTo`  | `GhostPortalTarget`                     | `'body'`     | Teleport target.                                                 |

The themed `GhostComboboxContent` defaults to `offset` `6` and
`placement="bottom-start"`. The defaults here are the headless ones. See [Popup
position](../standards/public-api.md#convention-popup-position).

The content is positioned against `GhostComboboxInput`. The listbox is an
inner element (`data-part="listbox"`) that the input's and trigger's
`aria-controls` reference.

#### `GhostComboboxOption`

Same as `GhostSelectOption`: `value` (required), `disabled`, `textValue`,
optional `as` (default `div`). When `textValue` is omitted, the option's
rendered text is used.

#### `GhostComboboxGroup` / `GhostComboboxLabel`

Same group/label contract as `GhostSelectGroup` / `GhostSelectLabel`.

#### `GhostComboboxEmpty`

Renders when `open && !loading && optionCount === 0` (registered enabled +
disabled options count toward “has options”; empty slot only when registry empty).
It has no ARIA role: the message is not an option, the popup drops its
listbox role while it has no options, and the root live region announces the
empty result.

### v-model contracts

| Role      | Prop         | Emit                | Uncontrolled initial |
| --------- | ------------ | ------------------- | -------------------- |
| Selection | `modelValue` | `update:modelValue` | `defaultValue`       |
| Search    | `search`     | `update:search`     | `defaultSearch`      |
| Open      | `open`       | `update:open`       | `defaultOpen`        |

`search` updates on input `input` events (every keystroke). Root increments an
internal `searchRequestId` on each change and emits `search` with payload
`{ query: string, requestId: number }`.

Selection, search, and open all use `useControllableState`. Switching
controlled ↔ uncontrolled after setup is unsupported
([GHOST001](../warnings.md#ghost001)).

The `search` event reports queries the consumer should act on: it fires when
the user types and when [focus departure](#focus-departure) resets the query.
Selecting an option in single mode writes the option's label into the query,
and a form reset writes `defaultSearch`; both emit `update:search` only, with
no `search` event and no new `requestId`. The same applies when a single
selection is deselected, or cleared or replaced by the parent, while the query
still holds its label: the query becomes the new label, or `''`.

#### Form reset

A native `reset` of the owner form sets the selection to the **current**
`defaultValue` prop (or the empty value for the mode) and the query to
`defaultSearch`. Unlike [GhostInput](/specs/input#v-model-contracts), the
baseline is not captured at mount. The timing matches: the write happens in a
task after the `reset` event has fully dispatched, a canceled reset is a
no-op, and a controlled parent stays authoritative. Without `name` there is
no mirror, and the owner form is found through the combobox input.

### Events, slots, and exposed methods

- `search` — `{ query, requestId }` after a typed or focus-departure query
  change (alongside `update:search`; see [v-model contracts](#v-model-contracts)).
- Default slot holds input, optional trigger, content, empty, and options.
- `GhostComboboxInput`, `GhostComboboxTrigger`, `GhostComboboxContent`, and
  `GhostComboboxOption` expose `{ element, focus(), blur() }`.
  `GhostComboboxGroup`, `GhostComboboxLabel`, and `GhostComboboxEmpty` expose
  nothing.
- Root exposes `element` (the combobox input), `focus()`, and `blur()`.

### `useGhostComboboxAsyncSearch`

Returns `{ begin(requestId), isLatest(requestId) }`. The root owns the monotonic
`searchRequestId` and emits it on every `search` event. At the start of an async
handler, call `begin(payload.requestId)`. When the fetch completes, apply options
and clear `loading` only when `isLatest(payload.requestId)` is still true. Stale
responses must not touch `loading`, options, or any other UI state.

## State model

| Surface     | Attribute / state                                                                                        |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| Input       | `data-part="input"`, `data-state="open" \| "closed"`                                                     |
| Trigger     | `data-part="trigger"`, `data-state="open" \| "closed"`                                                   |
| Content     | `data-part="content"`, `data-state="open" \| "closed"`, `data-placement` while open                      |
| Listbox     | `data-part="listbox"`                                                                                    |
| Option      | `data-part="option"`, `data-state="checked" \| "active" \| "disabled"`, `data-highlighted`, `data-value` |
| Group       | `data-part="group"`                                                                                      |
| Label       | `data-part="label"`                                                                                      |
| Empty       | `data-part="empty"`                                                                                      |
| Live region | `data-part="announcer"`                                                                                  |

Option `data-state` holds one value with the precedence `checked`, then
`active` (highlighted), then `disabled`; it is omitted otherwise. Because a
selected option keeps `checked` while highlighted, style the highlight from
`data-highlighted`, which is present on the highlighted option whatever its
`data-state`.

Content stays mounted while closed with `hidden` / `inert` (options register).
`hidden` waits for its own [exit motion](/specs/presence#menu-list-exits), and the
list keeps the options it showed until then.
Floating and dismiss layers attach while open.

Highlight: `activeOptionValue` drives `aria-activedescendant` on the input,
referencing the active option element id. Keyboard moves highlight among enabled
registered options; pointer hover may move highlight (optional, matches APG).
Arrow, `Home`, and `End` traverse those options in their rendered DOM order, not
the order they registered in, so keyed reordering, insertion before existing
options, and filtering then restoring results keep `aria-activedescendant`
moving in visual order.

### Loading, empty, disabled, read-only, and error states

| State    | Precedence / behavior                                                                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Disabled | Blocks open, search, and selection. Native `disabled` on a native input, button trigger, and the mirror; `aria-disabled` on options and on a non-native element host. |
| Loading  | `GhostComboboxEmpty` hidden; live region “Loading results”; listbox `aria-busy`.                                                                                      |
| Empty    | Open + !loading + zero options → show `GhostComboboxEmpty`.                                                                                                           |
| Invalid  | Root `invalid` → `aria-invalid` on input.                                                                                                                             |
| Required | Empty selection fails constraint validation on submit mirror.                                                                                                         |

Required validation needs `name`: without a mirror, root `required` only sets
`aria-required` on the input. When the mirror fails validation on submit, the
root cancels the mirror's `invalid` event, so the browser shows no validation
bubble, moves focus to the combobox input, and sets `aria-invalid="true"` on
it until a value is selected. Showing an error message is the consumer's job
(for example `GhostFieldError`). `messages.required` (default
`'Select a value.'`) is the mirror's `validationMessage`.

#### Field composition

`<GhostComboboxInput v-bind="field" />` inside `GhostFieldControl` gives the
input the field's `id`, `aria-describedby`, `aria-invalid` (combined with root
`invalid`), `aria-required`, and `disabled`. Two limits follow from the slot
props landing on the input part, not the root:

- Field `disabled` disables the input only. Set `disabled` on `GhostCombobox`
  as well to disable the trigger and options.
- Field `required` sets `aria-required` on the input only. The input never
  carries native `required`, because it holds the query, which in multiple
  mode is empty while values are selected. The root's mirror owns constraint
  validation, so set `required` and `name` on `GhostCombobox` as well to block
  submission while nothing is selected.

### Async behavior

The component does not await fetches. Consumers:

1. Listen to `search` / `update:search`.
2. Set `loading` while fetching.
3. Call `begin(payload.requestId)` then, after the fetch, update options only when
   `isLatest(payload.requestId)`.

Stale responses must not replace newer results: the helper’s `isLatest` gate is
the supported contract; tests demonstrate a fast-then-slow race.

### Option removal

Consumer filtering, async result replacement, reordering, and virtualization
unmount options routinely. Unregistering an option only removes it from the live
registry (highlight, result count, `aria-activedescendant`). It never changes the
selection: uncontrolled single and multiple values stay selected and keep
submitting through the form mirror(s), and the closed single-mode input keeps the
last registered `textValue` for the selected value. Labels of selected and
`defaultValue` options are never dropped; of other removed options, only the
last 100 labels are kept. No `update:modelValue` is
emitted. The selection changes only through explicit user selection or
deselection, native form reset, or the parent's controlled `modelValue`.

## Consumer data

Options are compound children (`GhostComboboxOption`), identified by stable string
`value`. `textValue` drives display after selection in single mode. The component
does not read arbitrary object arrays.

## Accessibility contract

### Semantics

- `GhostComboboxInput`: `role="combobox"`, `aria-autocomplete="list"`,
  `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` → listbox id,
  `aria-activedescendant` when open with a highlight, `aria-invalid`,
  `aria-required` when applicable. Its accessible name is consumer-supplied
  (`GhostField`, `<label for>`, `aria-label`, or `aria-labelledby`).
- `GhostComboboxTrigger`: `aria-expanded` and `aria-controls` → listbox id.
- `GhostComboboxContent`: `role="presentation"` wrapper around the listbox.
- Listbox: `role="listbox"`, `aria-labelledby` → input id, `aria-busy` when loading.
  While open, not loading, and without registered options, the popup element
  drops `role="listbox"` and `aria-labelledby` (a listbox must own options) and
  shows `GhostComboboxEmpty` as plain text; it keeps its id for `aria-controls`.
- Options: `role="option"`, `aria-selected` `"true"` / `"false"` (true for
  each selected value in multiple mode), `aria-disabled="true"` when disabled.
- Groups: `role="group"`, `aria-labelledby` → the `GhostComboboxLabel` id.
- Polite live region on root announces loading transitions and
  “N results available” when not loading and open (result count = registered
  enabled options).

### Keyboard

| Key                     | Where (focus on input) | Behavior                                                              |
| ----------------------- | ---------------------- | --------------------------------------------------------------------- |
| `ArrowDown` / `ArrowUp` | Input                  | Opens if closed; moves `aria-activedescendant` among enabled options. |
| `Enter`                 | Input                  | Selects highlighted option (toggle in multiple); single closes list.  |
| `Escape`                | Input                  | Closes list; clears highlight.                                        |
| Printable keys          | Input                  | Updates search and opens the list; consumer replaces options.         |
| `Home` / `End`          | Input (open)           | First / last enabled option highlight.                                |
| `Enter` / `Space`       | Trigger                | Toggles the list and moves focus to the input.                        |
| `Tab` / `Shift+Tab`     | Input or trigger       | Native tab order. Leaving the widget closes the list (see below).     |

Details the table leaves out:

- Opening never highlights an option by itself. The first `ArrowDown`
  highlights the first enabled option and the first `ArrowUp` the last, even
  when another option is selected. The highlight wraps at both ends.
- `Enter` is handled only while the list is open with a highlighted option.
  Otherwise it is not prevented, so an owning form gets the browser's
  implicit submission.
- `Escape` is handled only while the list is open. A closed combobox leaves
  it to the page; the query is not cleared.
- `Home` / `End` move the caret natively while the list is closed.
- Arrow keys and `Home` / `End` pressed with Control or Command, and `Home` /
  `End` pressed with Alt or Shift, are left to the browser.
- The highlight is cleared when its option becomes disabled, and a parent that
  refuses to open the list leaves no highlight behind.
- A click on the input opens the list. Focusing the input does not.

Keys that belong to an active IME composition are not combobox commands:
while `isComposing` is `true`, or the keydown reports the legacy `keyCode` 229
(WebKit dispatches the composition-confirming keydown after `compositionend`
with `isComposing === false`), arrow keys, `Home` / `End`, `Enter`, and `Escape`
do not open the list, move the highlight, select, or close. Consumer `onKeydown`
handlers still receive these events, `Escape` is left unprevented, and the
dismissable layer applies the same guard, so cancelling a composition never
closes the popup. Composition text still reaches the input through `input`
events and updates the search like ordinary typing.

`GhostComboboxTrigger` is a single tab stop; activation toggles open without
stealing combobox role.

Listbox does not use roving `tabindex`; focus remains on the input.

### Focus

Tab order: input (and trigger when present). On open, focus stays on input.
On close, focus remains on input. Outside dismiss restores focus per
`useDismissableLayer` / `useFocusScope` (`trapped: false`).

#### Focus departure

The **widget** is the combobox input, the optional `GhostComboboxTrigger`, and
the owned `GhostComboboxContent` surface, whether it renders inline
(`portal: false`) or portaled. When keyboard focus (`Tab` / `Shift+Tab`) or
programmatic focus (`element.focus()` elsewhere, `input.blur()`) leaves the
complete widget:

- The root **requests close**: `update:open` is emitted with `false`. Focus is
  not restored to the input; it stays wherever it went.
- The selection does not change and no `update:modelValue` is emitted.
- The **transient search is cleared**. Single selection resets the query to the
  committed selected option's label (or `''` when nothing is selected), so the
  closed input shows the committed value. Multiple selection resets the query
  to `''`. A reset that changes the query emits `update:search` and `search`
  (with a new `requestId`) so consumer filtering and async results follow the
  visible query; an unchanged query emits nothing.
- Controlled `open`, `search`, and `modelValue` remain parent-owned. When the
  parent rejects the update (keeps `open` true or keeps its `search`), the
  controlled value wins and the popup stays as the parent renders it.

These are **internal** transitions and never dismiss:

- Focus moving between the input, the trigger, and focusable elements inside
  the content (inline or portaled), including the transient focus an option
  receives while it is pressed before focus returns to the input.
- Pointer presses that start inside the widget (option selection, pressing
  non-focusable content padding, group labels, or the trigger in browsers that
  do not focus buttons on click). Pressing a non-focusable part of the content
  prevents the `mousedown` default so focus stays on the input (the listbox
  never takes focus, per APG); otherwise focus would fall to `body` or a
  focusable page ancestor where later departures could not be observed.
  Focusable content descendants (options, consumer buttons) keep the default.
- The window or tab losing focus while the input stays the document's active
  element.

Pointer presses outside the widget keep the existing outside-pointer dismissal
(`useDismissableLayer`); when such a press moves focus out of the widget, the
search reset above also applies.

### Virtualization

> Replaced by [Very long lists](#long-lists-amendment).

When `virtualized` is true, consumers render a window of `GhostComboboxOption`
nodes. Highlight APIs (`moveActive`, `setActiveOptionByValue`) only consider
**currently registered** options. Documentation shows pairing with an external
virtualizer: pass stable `value` / `textValue` and keep `aria-activedescendant`
in sync by remounting options for the visible slice. Traversal follows the DOM
order of the mounted slice, so render the window in list order (an item that
remounts when scrolling back is still reached in its visual position). Ordering
is resolved per key press over the mounted options only; it is not a registry
performance optimization for very large unvirtualized lists.

## Rendering and customization

`data-part`, `data-state`, `data-placement`, classes `ghost-combobox-content`,
`ghost-combobox-input`, `ghost-combobox-trigger`, `ghost-combobox-empty`.
Themed CSS uses `--ghost-*` tokens only (mirrors Select).
Because DOM focus stays in the input, the themed highlighted option draws the
focus-ring token inset, like a focused Select option; the muted highlight fill
alone is under 3:1 against the panel and matches the checked fill. A checked
option has a bar at its start edge, as in Select.
Content merges consumer `class` (string, array, or object) and `style` with
`ghost-combobox-content` and its floating position styles, portaled or inline.

## Environment behavior

### SSR and hydration

`useGhostId` for input, listbox, options, live region. Closed combobox: SSR
outputs input, closed listbox shell, optional options, submit mirror when `name`
set. `expectSsrHydration` covers closed default.

Options register after mount, so the selected option's label is not known on
the server: a single-mode combobox with a selection renders the query text
(empty by default) in the input, and the label appears after hydration. Pass
the label as `defaultSearch` (or controlled `search`) to render it on the
server. The mirror's value is in the server markup either way.

### Mobile and touch

Pointer selection on options; dismiss on outside tap. Virtual keyboard edits the
input; listbox scrolls in content.

## Performance

Floating/dismiss listeners only while open. No internal filtering. Virtualization
is consumer-driven via `virtualized` flag and documented highlight contract.

Option registration, unregistration, and disabled / `textValue` updates do
constant work each: the registry keeps one insertion-ordered record map and a
running disabled count, so mounting, filtering, restoring, or reordering _n_
options costs O(_n_) bookkeeping, and the open-listbox result announcement reads
that count instead of rescanning options. Each option's own state re-evaluates
only when that option changes. `optionOrder` / `optionCount` and the
announcement stay synchronous after every call. Rendering _n_ option components
is still O(_n_), so very large lists should virtualize. Measure with
`pnpm bench:registry` (`tests/bench/select-combobox-registry.bench.ts`, not part
of `pnpm verify`).

## Composition

- `useControllableState` — selection, search, open
- `useGhostId` — ids
- `useNativeFormReset` + hidden submit mirror
- `useFloating`, `GhostPortal`, `useDismissableLayer`, `useFocusScope` — overlay
- No `useRovingFocus` on the list (input keeps focus)
- `useGhostComboboxAsyncSearch` — stale fetch guard

## Test plan

- **Vue unit:** v-model single/multiple, search emit + requestId monotonic,
  `useGhostComboboxAsyncSearch` stale discard, highlight/Enter/Escape, loading +
  empty, required validation, form reset, controlled parent ignoring updates,
  virtualized highlight among mounted subset, timer/listener cleanup on unmount,
  selection + label + FormData preserved when options unmount (filtering,
  out-of-order async replacement, reorder, remount) without emits, Arrow /
  `Home` / `End` in DOM order after keyed reorder, insertion, filter + restore,
  disabled toggles, and a virtualized window scrolling back; IME composition
  (`isComposing` and `keyCode` 229) leaves ArrowUp/Down, `Home` / `End`,
  `Enter`, `Escape`, and printable keys to the input method without model,
  search, or open-state changes, still calls consumer `onKeydown`, and normal
  keys resume afterwards; focus departure: focus moving to an
  external element or `blur()` closes and emits `update:open` `false` without
  restoring focus, single resets search to the committed label and multiple to
  `''` without selection emits, internal input → trigger and option pointer
  selection stay open, window blur keeps the list open, controlled `open` and
  `search` rejection keep the parent's values
- **SSR:** `expectSsrHydration` closed combobox
- **E2E + axe:** keyboard path on playground demo, async example smoke,
  `aria-activedescendant` in rendered order after list changes, Chromium
  DevTools-protocol IME composition plus WebKit-style `keyCode` 229 keys
  (`tests/e2e/ime-composition.spec.ts`); focus departure with real
  `Tab` / `Shift+Tab` and external `focus()` asserting the focused destination,
  `aria-expanded`, and popup visibility for inline and portaled content,
  input → trigger internal moves, option pointer selection, single vs multiple
  search reset, and controlled `open` rejection;
  `ghost-combobox-keyboard.spec.ts` (`@cross-browser`) presses `Enter` and
  `Space` on the trigger. The manifest maps every documented key to these
  tests.
- **Manual:** Manual IME validation (automation cannot drive a real input method editor):
  with a Japanese, Chinese, or Korean IME on macOS Safari, macOS Chrome, Windows
  Chrome/Edge, and Firefox, compose text, move through candidates with the arrow
  keys, confirm with `Enter`, and cancel with `Escape`; the widget state must not
  change until the composition is committed, and the first keys after commit must
  behave normally.
- **Visual:** `combobox/themed` via `pnpm test:visual:docker`
- **Types:** consumer compile fixture

## Documentation plan

`docs/components/combobox.md`, examples `basic`, `async`, `multi`, `field`, `form`,
`themed`; playground section; manifests via `pnpm manifests:write`; roadmap status
via registry only.

## Compatibility and release impact

Additive Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

None.

## Follow-ups

- Creatable options and inline multi-value tags.
- Localization: the polite announcement strings (`loading`, `empty`, the
  `results` callback) and the required validation message (`required`) are
  overridable through reactive `messages` (`GhostComboboxMessages`) on
  `GhostCombobox`, `useGhostCombobox`, and the themed wrapper. Defaults are
  English (`'Loading results'`, `'No results available'`,
  `'<count> results available'`, `'Select a value.'`); the default `results`
  string is not pluralized, so supply `messages.results` where a count of one
  must read correctly.

### Form submit

With `name`, the root renders a visually hidden, `aria-hidden`,
non-tabbable `input[type=text]` mirror (a text input, not `type="hidden"`, so
native `required` validation applies). Single mode renders one mirror holding
the selected value, or an empty string. `multiple` renders one mirror per
selected value, each sharing the same `name` (native `<select multiple>`
semantics), so values containing commas are submitted without encoding
ambiguity; a single empty mirror is rendered when nothing is selected, and it
carries the required validation.

## List height amendment (approved) {#list-height-amendment}

> [!IMPORTANT]
> **Approved on 2026-12-24** on behalf of @zprue743, under the maintainer's
> delegation of pull request decisions for 0.8.0, in
> [PR #1034](https://github.com/zprue743/ghostvue/pull/1034).
> It covers `GhostComboboxContent` in `@ghostvue/vue` and `@ghostvue/themes`. It
> follows the select's
> [List size and position amendment](/specs/select#list-size-and-position-amendment).

### Problem

The themed list was capped to the window height, not to the room beside the
input, so a long list ran off the window. DOM focus stays in the input, so
nothing scrolled the list and the keys moved the active option out of view.

### Contract {#list-height-contract}

- **Available height.** While the list is open and positioned, the content
  carries `--ghost-combobox-available-height` in its inline style: the pixels
  between its edge at the input and the end of the window, or of the clipping
  ancestor, on the side it opened on. It follows scroll and resize, is removed
  on close, and is public API. The headless part sets no size itself.
- **Themed size.** The recipe caps the list at that height less 8px, so a long
  list does not look cut off at the window edge. Width and placement do not
  change.
- **Keyboard.** `ArrowUp`, `ArrowDown`, `Home` and `End` scroll the list by the
  least that shows the active option. A list that a key opened shows the option
  that key moved to.
- **Pointer.** Hovering or pressing an option never scrolls the list.
- **Resize.** An active option that was visible stays visible. A list the user
  scrolled away from it stays where it is.
- **The page** never scrolls for any of this.

### Implementation acceptance cases {#list-height-acceptance-cases}

Browser cases use 50 options (`tests/e2e/menu-overflow.spec.ts`).

1. With the input near the top and near the bottom of the window, the list is
   inside the window, clear of the input, and scrolls.
2. The keys above keep the active option visible, also right after they open the
   list and after a resize. The page does not scroll.
3. A press on a half-clipped option selects that option.
4. App CSS can cap the list without a theme. The property is gone after close.

### Compatibility

`@ghostvue/vue` and `@ghostvue/themes`, minor. One inline custom property on the
open content. Roles, names, keys, props, events and types do not change.

## Types, size and list width (approved) {#types-size-width-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25 and implemented for 0.9.0.** Where this section
> differs from the text above, this section wins.

| Part                                  | What an app can do that it cannot do today                             | New public API                                     |
| ------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------- |
| [Types](#narrowed-combobox-types)     | Bind `v-model` to a `string[]` ref with `multiple`                     | None. The payload type follows `multiple`          |
| [Size](#combobox-size)                | Line the field up with small and large buttons and inputs              | `size` on the themed input and the themed trigger  |
| [List width](#combobox-list-width)    | Get a list at least as wide as the input, lined up with its start edge | `--ghost-combobox-input-width` on the open content |
| [`virtualized`](#virtualized-wording) | Nothing. It stops the docs from promising what the prop does not do    | None                                               |

Filtering in the app, creating an option, a clear button and removable choices need no
API. They are under [Patterns](#combobox-patterns). [Not added](#combobox-not-added)
lists what was left out.

### Types {#narrowed-combobox-types}

The payload of `update:modelValue` is `string | string[] | undefined` in both modes,
so `v-model` on a `ref<string[]>` does not compile under strict templates, and each
app narrows by hand. The [shared rule](../standards/public-api.md#convention-selection)
is that the mode decides the type.

```ts
export type GhostComboboxModelValue<Multiple extends boolean = false> =
  Multiple extends true ? string[] : string | undefined
```

| Template                                            | Payload                           |
| --------------------------------------------------- | --------------------------------- |
| `<GhostCombobox v-model="person">`                  | `string \| undefined`             |
| `<GhostCombobox multiple v-model="people">`         | `string[]`                        |
| `<GhostCombobox :multiple="flag" v-model="either">` | `string \| string[] \| undefined` |

- `modelValue` and `defaultValue` still accept `string | string[] | undefined`, and
  `GhostComboboxValue` stays exported. A wide ref and a wide handler still compile.
- Unlike [`GhostSelect`](/specs/select#narrowed-model-typing-amendment), a
  `defaultValue` does not remove `undefined`, because `allowDeselect` can emit it.
- There is no `selectionMode` alias. `multiple` is the shared name.
- The values keep the type's promise. A default of the wrong shape, such as
  `default-value="bob"` with `multiple`, selects nothing when it mounts, but a form reset
  emits it as it is. The reset will emit the empty value of the mode instead, `[]` or
  `undefined`, which is what the form started with.
- `useGhostCombobox` and its `onValueChange` keep the wide type, as `useGhostSelect` did.

| Must hold                                                                   | Would break it                                   | Evidence                                              |
| --------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------- |
| Each row of the table compiles, headless and themed, and so does a wide ref | `ref<string[]>` with `multiple` reports `TS2322` | Rows in the `ModelUnions.vue` strict template fixture |
| `ref<string>` without `multiple` is an error                                | It compiles, and a deselect writes `undefined`   | Negative type test                                    |
| A form reset emits the shape of the mode                                    | `'bob'` from a `multiple` combobox               | Vue test                                              |

**What an app will notice.** Types only, apart from the reset above.
`InstanceType<typeof GhostCombobox>` stops resolving for the headless export, as it did
for the [slider](/specs/slider#narrowed-model-typing-amendment). Use
`GhostComboboxExposed` for a template ref, and `Parameters<typeof GhostCombobox>[0]`
where code read `['$props']`. The themed export keeps both.

### Size {#combobox-size}

Themed `GhostComboboxInput` and themed `GhostComboboxTrigger` in `@ghostvue/themes`:

| Prop   | Type                   | Default | Contract                                                                                                                                                 |
| ------ | ---------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'`  | Height and font size follow `control.size.<size>`. The input's padding and the trigger's minimum width follow it too. The trigger keeps its own padding. |

- The two parts are siblings and the root renders no element, so each takes its own
  `size` ([shared rule](../standards/public-api.md#convention-size-block)). They do not
  read it from each other.
- The rest follows the select's
  [Control size amendment](/specs/select#control-size-amendment): `data-size` for `sm`
  and `lg` only, no `size` attribute in the DOM, a 44px minimum for coarse pointers,
  and nothing on the headless parts. The union is exported as `GhostComboboxSize`.
- The list and its options keep their size.
- There is no `block`. The themed input already fills its container.

| Must hold                                                                                            | Would break it                                 | Evidence                                                           |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------ |
| At each size and density, input and trigger are as tall as a `GhostInput` of that size, within 0.5px | The trigger stays at `md` beside an `sm` input | The size parity browser fixture that Select uses, with a row added |
| Without `size`, nothing changes                                                                      | A new attribute or height                      | Wrapper unit test and the current screenshots                      |
| `size="xl"` is a type error                                                                          | It compiles                                    | Type test                                                          |

**What an app will notice.** `<GhostComboboxInput size="20">` sets the native width
in characters today. The themed input is 100% wide, so it has no visible effect there,
and it becomes a type error. `GhostInput` made the same choice.

### List width {#combobox-list-width}

The themed list is as wide as its longest option and centered on the input, so a
short list floats under a wide field. The select solved this with
`--ghost-select-trigger-width`. The combobox list is positioned against the input, not
the trigger, so the property is named after the input.

- While the list is open, the content carries `--ghost-combobox-input-width` in its
  inline style: the input's border-box width in pixels. It follows resize, is removed on
  close, and is public API. The headless part sets no size itself.
- The themed list uses it as its minimum width. A longer option still widens the list,
  up to the window.
- The themed `GhostComboboxContent` defaults to `placement="bottom-start"`. An explicit
  `placement` wins. The headless default stays `bottom`.

This replaces one sentence of the [List height amendment](#list-height-contract), "Width
and placement do not change".

An app whose border wraps both the input and the trigger measures its own wrapper, or
sets `min-inline-size` on the list.

| Must hold                                                                                       | Would break it                         | Evidence                                     |
| ----------------------------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------- |
| With short options, the list's start edge and width match the input, within 1px, in LTR and RTL | A narrow list centered under the field | Playwright, before and after a window resize |
| One option longer than the input widens the list, which stays inside the window                 | Text cut off at the input's width      | Playwright at 320px                          |
| The property is gone after close                                                                | A reopened list starts at an old width | Vue test                                     |

**Cost.** Measured with a prototype that was not kept: about 50 bytes compressed in
`GhostComboboxContent`, which has about 30 left. Its limit has to go from 12.5 kB to
12.6 kB, unless the build finds the bytes elsewhere. The CSS for size and width together
brings `recipes/combobox.css` close to its limit of 1.3 kB, at about 1.29 kB in a draft.
Existing screenshots of open comboboxes change.

### The `virtualized` prop {#virtualized-wording}

`virtualized` changes nothing at runtime. The docs also suggest pairing the list with an
external virtualizer without saying what that costs. The arrow keys know only the mounted
options. `End`, a first `ArrowUp` and wrapping stop at the edge of what is mounted, and
the announced count is the number of mounted options that can be chosen. A window that
mounts nothing past its visible edge traps `ArrowDown`, which wraps to the first mounted
option.

- The prop stays, so nothing stops compiling. Its description says that it has no
  effect.
- The docs recommend a capped list instead of a virtualizer. Render the first 50 or so
  matches and say that there are more in the field's description or in a group label,
  such as "People, 50 of 2,000". Typing is how a user reaches the rest. The app also
  words the announcement:

```ts
const messages = {
  results: (count: number) =>
    total.value > count
      ? `${total.value} results, showing ${count}`
      : `${count} results`,
}
```

This replaces the `virtualized` row of the [root props](#ghostcombobox-root), the
pairing advice under [Virtualization](#virtualization), and "very large lists should
virtualize" under [Performance](#performance).

| Must hold                                                             | Would break it                      | Evidence                          |
| --------------------------------------------------------------------- | ----------------------------------- | --------------------------------- |
| The prop's description and the guide promise no windowing             | "Use `virtualized` for large lists" | Review of the generated API table |
| In the capped example, a query finds an item past the cap by keyboard | An item that no key press can reach | Playwright, 2,000 items           |
| Three matches announce "3 results"                                    | "3 results, showing 50"             | Vue test on the example           |

### Patterns {#combobox-patterns}

These use the API that ships today, except where noted. The examples
`combobox/create-option`, `combobox/removable-choices` and `combobox/capped-list` show
them.

**Filter in the app.** In single mode the input shows the label of the choice, and that
text is also the query. An app that filters on it alone lists only Alice after Alice was
chosen. Treat the label of the choice as no query:

```ts
// <GhostCombobox v-model="person" v-model:search="text">
const query = computed(() =>
  text.value === labelOf(person.value) ? '' : text.value,
)
const options = computed(() =>
  people.filter((p) => matches(p.name, query.value)),
)
```

Every option is then back after a choice, after leaving the field and after a form reset.
Filter on `v-model:search`, not on the `search` event, which by design is not sent after
a choice or a reset. An app that fetches watches `query` in the same way. The shipped
review request example already does this. The guide does not explain it.

**Create an option.** Add one more option while nothing matches exactly, and handle its
value:

```vue
<GhostComboboxOption
  v-if="canCreate"
  :value="`create:${query}`"
  :text-value="query"
>
  Create “{{ query }}”
</GhostComboboxOption>
```

The app creates the item, adds it to its list and sets the model to the new key. It
takes the name from the value, because the query changes as soon as an option is chosen.
If creation fails, it leaves the model alone. Keyboard, pointer and announcements are
those of any option, and an Enter that confirms IME text creates nothing. Prefix the
value with something that no real key uses.

**Clear button.** A button beside the input sets the model to `undefined`, sets the
search text to `''` and focuses the input. Nothing opens. Give it a name such as "Clear
assignee" and render it only while there is a value. The app must own both through
`v-model` and `v-model:search`.

**Removable choices.** Render [`GhostTagGroup`](/specs/tag) beside a `multiple`
combobox, with one `GhostTag removable` per value. `@remove` filters the array, and the
group moves focus to the next tag. Render the group even when it is empty, because it
holds focus after the last removal. Backspace in the input does not remove a choice.

**Objects.** Use the object's id as `value` and look the object up in a `Map`. Replacing
or reordering the objects keeps the selection and its label, because both follow the id.

| Must hold                                                                         | Would break it                                     | Evidence                    |
| --------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------- |
| Choose Alice after typing "al" and reopen: every option is listed                 | Only the matches for "Alice", or for "al"          | Playwright on the example   |
| Type "b", press Tab, come back: Alice is still chosen and every option is listed  | Only Alice is listed                               | Playwright on the example   |
| Typing a new name, `ArrowUp`, Enter creates it once and selects it                | Two items, or a selected `create:` value           | Playwright on the example   |
| Enter that ends an IME composition creates nothing                                | An item with half a word                           | Vue test with `isComposing` |
| The clear button empties the value and the text, and focus is in the input        | Focus on `body` after the button unmounts          | Playwright on the example   |
| Removing a choice by key and by pointer updates the list's checked option         | A removed tag whose option stays checked           | Playwright on the example   |
| Replacing every option object with new ones of the same ids keeps value and label | The input goes blank, or `update:modelValue` fires | Vue test                    |

### Not added {#combobox-not-added}

- **Object or number values.** Forms submit strings, the registry is keyed by strings,
  and an id with a `Map` does the job without a `by` function to get wrong.
- **An `options` prop.** It would be a second way to write what `v-for` writes, and it
  needs more API as soon as an option has a group, an icon or a description.
- **Built-in filtering.** It was a non-goal and still is. It is two lines in the app,
  which also knows about accents and synonyms.
- **A `search` event after a choice.** Sending `''` then would let an app filter on the
  event alone. But apps already read `''` as "the user emptied the field", and some
  clear the value when it arrives, as the query builder example does. They would delete
  the choice the user just made.
- **Free text as a value.** The field would hold either a key or some text, and a form
  could not tell which. The create pattern keeps values and keys the same thing.
- **A clear part and built-in chips.** The patterns above cover them. A part could be
  added later without breaking anything.
- **Rendering only a window of a long list.** It needs positions and counts for options
  that are not mounted, and does not fit in the 30 bytes left. Typing narrows a list
  faster than scrolling it.
- **`--ghost-combobox-trigger-width`.** The trigger is often a small icon button, and
  the list does not hang from it.

### Compatibility {#types-size-width-compatibility}

Minor for `@ghostvue/vue` and `@ghostvue/themes`. Roles, names, keys and focus do not
change. The types, and the reset of a default of the wrong shape, are fixes that an app
can notice. The Changeset describes them. The size and the list width are additive in
the API. The list width changes how every themed combobox looks when it is open.

## Very long lists (approved) {#long-lists-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1319](https://github.com/zprue743/ghostvue/pull/1319). Implemented in
> [PR #1328](https://github.com/zprue743/ghostvue/pull/1328).

### Problem

A combobox mounts every option it is given. With 10,000 options that is slow, so the docs
recommend a [capped list](#virtualized-wording). A cap hides the rest: a person who does
not know what to type cannot browse to it, and `End` goes to the last option of the cap.
A windowed list written by the app breaks the arrow keys and the announced count, because
the combobox knows only the mounted options.

### Contract {#long-lists-contract}

A new part, `GhostComboboxVirtualOptions`, takes the options as data and mounts only those
near the visible ones. `v-for` with `GhostComboboxOption` stays the way to write every
other list.

```vue
<GhostCombobox v-model="invoiceId" v-model:search="text">
  <GhostComboboxInput v-bind="field" />
  <GhostComboboxContent>
    <GhostComboboxOption value="create">Create an invoice</GhostComboboxOption>
    <GhostComboboxGroup>
      <GhostComboboxLabel>Invoices</GhostComboboxLabel>
      <GhostComboboxVirtualOptions v-slot="{ item }" :items="matches">
        {{ item.label }} <small>{{ item.customer }}</small>
      </GhostComboboxVirtualOptions>
    </GhostComboboxGroup>
    <GhostComboboxEmpty>No invoices match.</GhostComboboxEmpty>
  </GhostComboboxContent>
</GhostCombobox>
```

```ts
interface GhostComboboxVirtualItem {
  /** Stable key, unique in the whole combobox. */
  readonly value: string
  /** Shown by default, and in the input after a choice. */
  readonly label: string
  readonly disabled?: boolean
}
```

| Prop       | Type                                         | Default      | Contract                                                                          |
| ---------- | -------------------------------------------- | ------------ | --------------------------------------------------------------------------------- |
| `items`    | `readonly TItem[]`, extending the type above | **required** | The options in order, already filtered. The part does not change the array.       |
| `overscan` | `number`                                     | `5`          | Options mounted past each edge of the visible ones. A whole number of at least 1. |

- **Slot.** The default slot gets `{ item, index }`, typed as the app's own item. It fills the
  option. Without it the option shows `label`. The part renders the `GhostComboboxOption`.
- **Combining.** A list can hold several of these parts, for example one in each group, and
  ordinary options before, between or after them. All of it is one list in document order.
- **Filtering and loading** stay with the app, as before.
- **Heights** are measured, so options may wrap and differ in height. There is no height prop.
- **Both packages** export the part. The themed one has the styling of other options.

The part follows the [shared contract for long lists](../plans/shared-row-virtualization.md#shared-contract).
What it decides or narrows:

| Subject            | Rule                                                                                                                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keys               | The [keyboard table](#keyboard) applies to the whole list. `End`, a first `ArrowUp` and wrapping reach options that are not mounted, in one key press.                                                                                                                    |
| Highlight          | The highlighted option stays mounted when it is scrolled away, so `aria-activedescendant` always names an element. The next arrow key starts from it and scrolls back.                                                                                                    |
| Typing             | When the items change after the search text did, the list goes to its start. If the highlighted option is still in the list, the list scrolls to show it instead, because `Enter` would choose it.                                                                        |
| Other changes      | Items added, removed or moved without typing leave the first visible option where it is, within 1px. Appending a page never moves the list.                                                                                                                               |
| Removed highlight  | If the highlighted option leaves the items or becomes disabled, the highlight is cleared, as today. This narrows the shared contract, which moves to a neighbor: here `Enter` would then choose something the person did not pick.                                        |
| Position and count | While the list has such a part, every option in it carries `aria-posinset` and `aria-setsize` for the whole list, ordinary options too.                                                                                                                                   |
| Announcement       | The number of results counts all enabled items.                                                                                                                                                                                                                           |
| Empty list         | The listbox role and `GhostComboboxEmpty` follow the items, not the mounted options.                                                                                                                                                                                      |
| Chosen labels      | The input shows the label of a chosen value whose option was never mounted. After the item leaves `items`, the label is kept, as under [Option removal](#option-removal).                                                                                                 |
| Closed list        | Nothing of it is mounted. The props are still read, so labels work.                                                                                                                                                                                                       |
| Width              | In the themed list, a list with this part is as wide as its input, and long labels wrap. Otherwise the width would jump while scrolling, since a list is as wide as its longest mounted option. An app can set another fixed width.                                       |
| Scrolling          | The part uses its closest scrolling ancestor, which the themed list has. Without one it mounts every item and warns in development. It looks again when the layout changes, so a stylesheet may apply later. A headless list needs a limited height and `overflow: auto`. |
| Duplicate values   | A development warning names the first one. The behavior is undefined, as with duplicate options today.                                                                                                                                                                    |

**The `virtualized` prop** still does nothing. It is marked deprecated, and its description
names the new part. It is removed no earlier than 1.0.

This replaces the `virtualized` row of the [root props](#ghostcombobox-root), the section
[Virtualization](#virtualization), "the component does not read arbitrary object arrays" for
this part only, and the last bullet but one of [Not added](#combobox-not-added). The capped
list stays documented, for lists where a server sends only the first matches.

### What was checked {#long-lists-prototype}

A prototype that was not kept in the repository ran in Chromium with 10,000 options of mixed height,
one in ten disabled, next to an ordinary option and a second group:

| Step                                             | Result                                                                              |
| ------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Open                                             | 24 options in the DOM, all lists together                                           |
| `ArrowUp` from the first option                  | The last of 10,003, position 10003, visible, within 50 ms                           |
| Two items added at the start while at the end    | The same option stays first, and positions move by two                              |
| Typing "item 99" with an option highlighted      | The option stayed highlighted, out of sight. The rule for typing above answers this |
| Scrolling a list with labels of different length | The width went from 480px to 499px. The width rule above answers this               |

Not checked: Firefox, WebKit, touch scrolling and screen readers.

**Cost.** Measured with the same prototype: `GhostCombobox` grows by about 0.3 kB
compressed, from 4.85 kB to 5.14 kB. An app that uses the part adds about 2.7 kB for it,
besides the option it already has. The limits of `GhostCombobox` go up by at most 0.4 kB in
each package. If the build needs more, it stops and asks.

### Not included {#long-lists-not-included}

- **Loading more while scrolling, and a total from a server.** The app can append to `items`.
  An event for reaching the end needs its own contract. Typing narrows a list faster.
- **Select, listbox, mention and command palette.** They get no such part here. A list too long
  to mount is a list to search, and that is this component.
- **Grouping inside `items`.** One part in each group does it.
- **A public virtualizer.** The window code stays internal.
- **Find in page.** The browser cannot find options that are not mounted. The input searches them.

### Evidence {#long-lists-evidence}

The build supplies the [shared cases](../plans/shared-row-virtualization.md#contract-evidence) in three engines, the shared helper and
the unit test for the place calculation, and these:

| Must hold                                                                         | Would break it                                    | Evidence                               |
| --------------------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------- |
| `End`, then `Enter`, chooses item 10,000                                          | `End` stops at the last mounted option            | Playwright, keyboard                   |
| `ArrowDown` skips a run of 50 disabled items that are not mounted                 | The highlight stops or lands on a disabled option | Playwright, keyboard                   |
| Order and positions are right with an ordinary option, two groups and a later one | The second group starts again at 1                | Vue test and Playwright                |
| After typing, the highlighted option is visible or there is none                  | `Enter` chooses an option out of sight            | Playwright                             |
| A value set at the start shows its label before the list was ever open            | An empty input                                    | Vue test                               |
| A choice made while other results are shown keeps its label and form value        | The input goes blank when the list is filtered    | Vue test                               |
| The announced number is the number of enabled items                               | "24 results"                                      | Vue test                               |
| The list has one width while scrolling, and long labels wrap, at 320px too        | The list changes width under the pointer          | Playwright                             |
| A combobox without the part renders as today and carries no position attributes   | `aria-setsize` appears on every option            | Existing tests, unchanged              |
| The slot's `item` has the app's type                                              | `item.customer` is an error                       | Strict-template fixture, both packages |
| Position is spoken correctly after `End` and after scrolling                      | "24 of 24"                                        | Manual: NVDA and VoiceOver             |

### Compatibility {#long-lists-compatibility}

Minor for `@ghostvue/vue` and `@ghostvue/themes`. New: the part, its props type and
`GhostComboboxVirtualItem`. Comboboxes without the part keep their markup and behavior.
The docs get an example with 10,000 options and say when to use which list.

### Approved choices {#long-lists-choices}

1. Long lists are their own part that takes data. The `options` prop stays declined.
2. After typing, the list goes to its start, or to the highlighted option if that is still there.
3. A removed highlight is cleared, not moved to a neighbor.
4. A themed long list is as wide as its input.
5. `virtualized` is deprecated and removed no earlier than 1.0.
