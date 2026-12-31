# GhostCombobox

`GhostCombobox` is an editable list-autocomplete combobox for filters, async
lookups, and form fields. The examples on this page import the styled parts
from `@ghostvue/themes`. Filtering and fetching are consumer-owned: the
component renders whatever options you mount and emits the current query.
Teams that bring their own design system can start from
[Advanced: headless composition](#advanced-headless-composition).

<GhostExample id="combobox/assignee-search" />

The **Assignee** field imports every part from `@ghostvue/themes` and searches
a local people directory that answers asynchronously. Before you type it
suggests the issue's team; each query then shows a visual **Searching…** row
while the listbox is `aria-busy`, followed by matching people, a "No one
matches" message, or, with **Simulate offline** on, an error. Shorter queries
answer more slowly, so typing quickly makes an older request finish last;
`useGhostComboboxAsyncSearch` drops that stale response so the list always
matches the input. Focus stays on the input the whole time: `ArrowDown` /
`ArrowUp` move the highlight through `aria-activedescendant`, `Home` / `End`
jump to the ends, `Enter` assigns, and `Escape` closes. The choice shows in the
**Current assignee** panel and the polite status line; **Unassign** clears it
and returns focus to the search. A `messages` object words the combobox's own
announcements ("3 people found", "Could not load people"). The search and the
assignee panel stack in narrow previews and sit side by side from about 32rem.

## Async search

The assignee search above is the async recipe. Listen for `search` (with
`requestId`), call `begin(payload.requestId)` at fetch start, and use
`isLatest(payload.requestId)` before applying results so stale responses do
not overwrite newer results. Clear `loading` only for the latest request, too;
otherwise a stale response ends the loading state while a newer search is
still running.

```ts
const { begin, isLatest } = useGhostComboboxAsyncSearch()

async function onSearch({ query, requestId }: GhostComboboxSearchPayload) {
  begin(requestId)
  loading.value = true
  const people = await searchPeople(query)
  // A newer query owns the list and the loading state.
  if (!isLatest(requestId)) return
  loading.value = false
  results.value = people
}
```

While `loading` is `true`, `GhostComboboxEmpty` stays hidden and the listbox
is `aria-busy`, so render your own visual loading row (the example uses
`GhostSpinner`). Once the latest request answers with nothing,
`GhostComboboxEmpty` shows your no-results message and the combobox announces
`messages.empty`.

Filtering or replacing results never clears the selection. A selected value whose
option is no longer rendered stays selected, keeps submitting with the form, and
keeps its last known label; no `update:modelValue` is emitted.

In single mode the input shows the selected option's label. When your code
clears or replaces the value, or the user deselects the option, the input text
follows and `update:search` is emitted. Text the user is still typing stays.

## Forms and reset

<GhostExample id="combobox/review-request-form" />

Set `name` on the root and visually hidden inputs submit the selection with
the surrounding `<form>`. **Request review** reads `new FormData(form)` and
lists what a server would receive under **Submitted form data**.
`defaultValue` (`default-value`) is the form-reset seed: toggle some labels,
then press **Reset** and the labels return to **Bug**, the reviewer clears,
and both queries empty.

**Reviewer** sets `required` on the root. The form uses `novalidate` to skip
the browser's bubbles but still calls `form.checkValidity()`. The empty
combobox fails native validation, its input gets `aria-invalid` without extra
wiring, and the example shows a field error and moves focus to the input.
Both lists filter on the client and show a `GhostComboboxEmpty` message when
nothing matches.

### Field integration

Spread `GhostFieldControl` slot props onto `GhostComboboxInput`, as both fields
above do. The field's `invalid` and `required` state combine with the root's
own `invalid` and `required` props into `aria-invalid` and `aria-required` on
the input. A required field alone does not block submission: set `required` and
`name` on `GhostCombobox` for native validation, as **Reviewer** does.

### Multiple selection

**Labels** sets `multiple`. The value is a `string[]`, and `v-model` binds to a
`ref<string[]>`; without `multiple` it binds to a `ref<string | undefined>`. Choosing an option with
`Enter` or a click toggles it without closing the list or clearing the query,
and the form submits one `labels` entry per selected value. With no labels, the
form still submits one empty `labels` entry, unlike an empty multiple select; see
[what choice controls submit](./form.md#native-form-entries). The example shows the selection
as badges outside the input, because in multiple mode the input holds only the
query. Use [`GhostSelect` with `multiple`](./select.md#multiple-selection) when
you do not need text filtering, or a multiple combobox when people filter by typing.

## Filtering in your app {#filtering}

<GhostExample id="combobox/create-option" />

You filter the options and render the matches. In single mode the input shows the label
of the choice, and that text is also the query. Treat it as no search, or the list offers
only the chosen option when it opens again:

```ts
const query = computed(() =>
  text.value === project.value?.name ? '' : text.value.trim(),
)
```

Bind the text with `v-model:search` and filter on that. The `search` event is meant for
requests, and is not sent after a choice or a form reset.

### Create an option {#create-option}

Render one more option while nothing matches exactly, and give its value a prefix that no
real key uses, such as `create:`. When that value arrives, add the item to your list and
set the model to its new key. Read the name from the value, because the text changes as
soon as an option is chosen. If saving the item fails, leave the model alone.

### Clear button {#clear-button}

The button sets the model to `undefined` and the search text to `''`, then focuses the
input. Render it only while there is a value, and name what it clears, as in "Clear
project".

### Removable choices {#removable-choices}

<GhostExample id="combobox/removable-choices" />

With `multiple`, the input holds only the query. Show the choices beside it as
[tags](./tag.md), one `GhostTag` with `removable` per value, and take the value out of
the array when `remove` fires. The option in the list is then no longer checked. Keep
`GhostTagGroup` rendered when nothing is chosen: it takes the focus after the last tag is
removed. Backspace in the input does not remove a choice.

### Options from objects {#options-from-objects}

Use the object's id as `value` and look the object up in a `Map`. The selection and its
label follow the id, so you can replace or reorder the objects.

## Long lists {#long-lists}

An ordinary list has every option in the page, which gets slow after a few hundred. There
are two ways to show more:

| Your options                                      | Use                                                |
| ------------------------------------------------- | -------------------------------------------------- |
| The app has all of them, up to tens of thousands  | [`GhostComboboxVirtualOptions`](#very-long-lists)  |
| A server sends only the first matches of a search | [Ordinary options for these matches](#capped-list) |

### Every option of a very long list {#very-long-lists}

<GhostExample id="combobox/long-list" />

Pass the options to `GhostComboboxVirtualOptions` as `items` instead of repeating
`GhostComboboxOption`. It puts only the options near the visible ones in the page. The arrow
keys, `Home`, `End`, screen reader positions and the announced count cover all of them.

```vue-html
<GhostComboboxVirtualOptions v-slot="{ item }" :items="matches">
  {{ item.label }} <small>{{ item.customer }}</small>
</GhostComboboxVirtualOptions>
```

- **Items.** Each has a `value` that no other option of the combobox uses, and a `label`,
  which the input shows after a choice. `disabled` is optional. Add your own fields for the
  slot. Without a slot, the option shows its `label`.
- **Filtering** stays with you. Pass the matches. When the user types, the list goes back to
  its start, or to the highlighted option if that still matches. When the items change for another
  reason, the options in view stay where they are, so you can add a page at the end.
- **Groups and other options.** Put one in each `GhostComboboxGroup`, and ordinary options
  before, between or after them.
- **Width.** The themed list is as wide as its input, and longer labels wrap. Set another
  fixed `inline-size` on the content if you need one.
- **Spacing.** Options may differ in height. Space them with padding, because a margin or a
  `gap` between them is not counted.
- **Headless.** Give `GhostComboboxContent` a limited height and `overflow: auto`. Without a
  scrolling element around it, every option is mounted.

The browser's own search on the page finds only the options in view. The combobox input
searches them all.

In tests that run without a layout, such as jsdom, every option is mounted.

### The first matches only {#capped-list}

<GhostExample id="combobox/capped-list" />

Render the first 50 or so matches and let people type to reach the rest. Put the full
count in the group's label, which screen readers announce too, and word the result count
with `messages.results`.

The `virtualized` prop has no effect and is deprecated.

## Themed use

<GhostExample id="combobox/themed" />

The themed input shows a muted placeholder, a stronger border on hover, the
token focus ring for keyboard focus and while the list is open, a danger
border with `aria-invalid`, and the disabled action tokens. None of these
states change the control's size. The selected option has a bar at its start edge, so it
stays easy to find while another option is highlighted. With `multiple`, each selected
option has a check at its end edge instead, which you can
[replace with your own mark](./select.md#option-checks).

### Size {#size}

Set `size` to `sm`, `md` (the default) or `lg` on the themed `GhostComboboxInput` to
match a `GhostButton` or `GhostInput` of the same size. Give a `GhostComboboxTrigger`
beside it the same `size`, because the two parts do not read it from each other:

```vue-html
<GhostComboboxInput size="sm" aria-label="Region" />
<GhostComboboxTrigger size="sm" aria-label="Show regions">…</GhostComboboxTrigger>
```

Heights and text sizes come from `control.size.<size>`. The open list looks the same at
every size. On touch screens every size keeps a 44px target.

### List size and position {#list-size-and-position}

The themed list opens 6px under the input, lined up with its start edge (the right
edge in RTL), and is at least as wide as the input. Set `placement` or `offset` on
`GhostComboboxContent` to move it. A longer option widens the list up to the window's
width, then wraps. A long list is also capped to the room on the side of the input it
opened on, and the arrow keys, `Home` and `End` scroll it to the active option.

If your own border wraps both the input and the trigger, the list still follows the
input. Set `min-inline-size` on the list to match your wrapper.

While the list is open, `GhostComboboxContent` sets two custom properties that your own
CSS can read, with or without a theme:

```css
.my-combobox-list {
  inline-size: var(--ghost-combobox-input-width);
  max-block-size: min(20rem, var(--ghost-combobox-available-height));
  overflow: auto;
}
```

## Advanced: headless composition {#advanced-headless-composition}

This section is for teams that bring their own design system and style the
parts themselves. Import the same parts from `@ghostvue/vue`; behavior, ARIA,
and form participation are identical, but nothing is painted, so each sample
brings its own consumer CSS for the list surface and option states.

### Headless combobox {#basic-use}

<GhostExample id="combobox/basic" />

The input is `role="combobox"`; suggestions live in a portaled listbox, and the
input's `aria-controls` names that `role="listbox"` element. The example's
short style block is a starting point to copy: it marks the selected option
through `[data-state="checked"]` and the active option through
`[data-highlighted]`, because focus stays in the input.

### Headless async search {#headless-async-search}

<GhostExample id="combobox/async" />

The smallest `useGhostComboboxAsyncSearch` wiring: the `loading` prop, an
empty state, and the stale-response guard, with no visual loading row. The headless `combobox/multi`,
`combobox/field`, and `combobox/form` fixtures are on the
[GhostCombobox reference page](/reference/vue/ghost-combobox).

### Styling hooks

<!-- @generated docs-api:styling/ghost-combobox begin -->

<!-- Source: styling in packages/vue/manifests/ghost-combobox.manifest.json, packages/vue/manifests/ghost-combobox-content.manifest.json, packages/vue/manifests/ghost-combobox-empty.manifest.json, packages/vue/manifests/ghost-combobox-group.manifest.json, packages/vue/manifests/ghost-combobox-input.manifest.json, packages/vue/manifests/ghost-combobox-label.manifest.json, packages/vue/manifests/ghost-combobox-option.manifest.json, packages/vue/manifests/ghost-combobox-trigger.manifest.json, packages/vue/manifests/ghost-combobox-virtual-options.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                     | Hook                                | Description                                                                                                                                                                       |
| ----------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostCombobox`               | `data-part="announcer"`             | Visually hidden polite live region that announces the result count, loading and empty results while the list is open.                                                             |
| `GhostComboboxContent`        | `data-part="content"`               | Floating positioning wrapper (role=presentation). It stays mounted and is hidden while closed, once its exit motion has ended; data-placement names the resolved side while open. |
| `GhostComboboxContent`        | `data-part="listbox"`               | The role=listbox element inside the content that holds the options; the input and trigger aria-controls name it. It drops the role while open with no options and not loading.    |
| `GhostComboboxContent`        | `data-state="open"`                 | The listbox is open and positioned.                                                                                                                                               |
| `GhostComboboxContent`        | `data-state="closed"`               | The listbox is closed. The content is hidden, or inert while it plays its own CSS exit motion.                                                                                    |
| `GhostComboboxContent`        | `--ghost-combobox-available-height` | Set by the component while open: room in pixels between the list's anchored edge and the end of the window or clipping ancestor. Cap the list's max-block-size with it.           |
| `GhostComboboxContent`        | `--ghost-combobox-input-width`      | Set by the component while open: the input's width in pixels. Use it as the list's inline-size or min-inline-size.                                                                |
| `GhostComboboxEmpty`          | `data-part="empty"`                 | Empty message, shown only while the list is open or fading out, not loading and has no options.                                                                                   |
| `GhostComboboxGroup`          | `data-part="group"`                 | The role=group element; a GhostComboboxLabel inside it names the group.                                                                                                           |
| `GhostComboboxInput`          | `data-part="input"`                 | The role=combobox text input that keeps focus while the highlight moves.                                                                                                          |
| `GhostComboboxInput`          | `data-state="open"`                 | The listbox is open.                                                                                                                                                              |
| `GhostComboboxInput`          | `data-state="closed"`               | The listbox is closed.                                                                                                                                                            |
| `GhostComboboxLabel`          | `data-part="label"`                 | Visible name of the enclosing GhostComboboxGroup.                                                                                                                                 |
| `GhostComboboxOption`         | `data-part="option"`                | The role=option element.                                                                                                                                                          |
| `GhostComboboxOption`         | `data-state="checked"`              | The option is selected; wins over active and disabled.                                                                                                                            |
| `GhostComboboxOption`         | `data-state="active"`               | The option is highlighted (aria-activedescendant) and not selected.                                                                                                               |
| `GhostComboboxOption`         | `data-state="disabled"`             | The option is disabled and neither selected nor highlighted.                                                                                                                      |
| `GhostComboboxOption`         | `data-highlighted` (presence)       | Present while the option is highlighted, whether or not it is selected.                                                                                                           |
| `GhostComboboxTrigger`        | `data-part="trigger"`               | The button that opens and closes the listbox.                                                                                                                                     |
| `GhostComboboxTrigger`        | `data-state="open"`                 | The listbox is open.                                                                                                                                                              |
| `GhostComboboxTrigger`        | `data-state="closed"`               | The listbox is closed.                                                                                                                                                            |
| `GhostComboboxVirtualOptions` | `data-part="option"`                | The role=option element of each mounted option, from GhostComboboxOption.                                                                                                         |
| `GhostComboboxVirtualOptions` | `data-virtual-spacer` (presence)    | On the hidden blocks that stand in for options that are not mounted. Do not size or space them.                                                                                   |

The components on this page also set `[aria-expanded]`, `[aria-selected]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-combobox end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

### `GhostCombobox`

`GhostCombobox` renders no element around its parts, only a visually hidden live
region and hidden form inputs beside them, so `class`, `style` and other
attributes on it have nowhere to go and are dropped. Put them on
`GhostComboboxInput` or another part, or wrap `GhostCombobox` in your own
element for layout. In development, passing them logs
[GHOST124](../warnings.md#ghost124).

<!-- @generated docs-api:vue/ghost-combobox begin -->

<!-- Source: packages/vue/manifests/ghost-combobox.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop            | Type                    | Default | Description                                                                                                  |
| --------------- | ----------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| `allowDeselect` | `boolean`               | `false` | In single mode, selecting the selected option again clears the value.                                        |
| `defaultOpen`   | `boolean`               | `false` | Initial open state.                                                                                          |
| `defaultSearch` | `string`                | `""`    | Initial query when `search` is omitted.                                                                      |
| `defaultValue`  | `GhostComboboxValue`    | —       | Uncontrolled seed and reset value.                                                                           |
| `disabled`      | `boolean`               | `false` | Disables input, trigger, and options.                                                                        |
| `form`          | `string`                | —       | Id of an external `<form>` that the value and the text field belong to.                                      |
| `invalid`       | `boolean`               | `false` | `aria-invalid` on the input.                                                                                 |
| `loading`       | `boolean`               | `false` | Hides empty slot; sets listbox `aria-busy`.                                                                  |
| `messages`      | `GhostComboboxMessages` | —       | Overridable live-region announcements (`loading`, `empty`, `results`) and the `required` validation message. |
| `modelValue`    | `GhostComboboxValue`    | —       | Controlled selection; `undefined` clears.                                                                    |
| `multiple`      | `boolean`               | —       | Selects several options. The model is then a `string[]`, else a `string`. Default `false`.                   |
| `name`          | `string`                | —       | Submit input name.                                                                                           |
| `open`          | `boolean`               | —       | Controlled listbox open state.                                                                               |
| `placeholder`   | `string`                | —       | Input placeholder (wins over the input's own).                                                               |
| `required`      | `boolean`               | `false` | Required when `name` is set.                                                                                 |
| `search`        | `string`                | —       | Controlled query in the input.                                                                               |
| `virtualized`   | `boolean`               | `false` | **Deprecated.** No effect. For a very long list, use `GhostComboboxVirtualOptions`.                          |

| Event    | Payload                                 | Description                                                                                         |
| -------- | --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `search` | `{ query: string; requestId: number; }` | Requests options for a new query. Carries the query and a `requestId` for ignoring stale responses. |

| Slot      | Slot props | Description        |
| --------- | ---------- | ------------------ |
| `default` | —          | Container content. |

<!-- @generated docs-api:vue/ghost-combobox end -->

<!-- @generated docs-api:themes/ghost-combobox begin -->

<!-- Source: packages/themes/manifests/ghost-combobox.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostCombobox` API, which it forwards.

<!-- @generated docs-api:themes/ghost-combobox end -->

### Events

- `update:modelValue`, `update:search`, `update:open`
- `search` — `{ query: string, requestId: number }` on each query change

### Keyboard and IME

While an input method editor is composing (Japanese, Chinese, Korean, and
similar input), arrow keys, `Enter`, and `Escape` belong to the IME's candidate
list: the combobox does not move the highlight, select, or close until the
composition is committed. Your own `@keydown` handlers on `GhostComboboxInput`
still receive those events.

### Focus and dismissal

The list closes when focus leaves the whole widget: the input, the optional
`GhostComboboxTrigger`, and the content, whether it is portaled or rendered
inline with `:portal="false"`. This covers `Tab`, `Shift+Tab`, and focus moved
by your code (`element.focus()` elsewhere or `blur()`). Focus stays where it
went; it is not pulled back to the input. Moving between the input and the
trigger, selecting an option with the pointer, or pressing a non-focusable part
of the list (a group label, padding) does not close it.

Leaving also clears the unfinished query. In single mode the input shows the
committed option's label again (or becomes empty when nothing is selected); in
multiple mode the query becomes empty. The selection never changes. When the
query changes, `update:search` and `search` are emitted so filtered or async
results match the query on the next open.

With a controlled `open` or `search`, the combobox only requests the change
(`update:open` with `false`, `update:search`). If the parent keeps its value,
the list stays as the parent renders it.

### Parts

- `GhostComboboxInput`, `GhostComboboxTrigger`, `GhostComboboxContent`
- `GhostComboboxOption`, `GhostComboboxGroup`, `GhostComboboxLabel`, `GhostComboboxEmpty`
- `GhostComboboxVirtualOptions`, for [very long lists](#very-long-lists)
- `useGhostCombobox`, `useGhostComboboxAsyncSearch`

### Localization (`messages`)

Pass a reactive `messages` (`GhostComboboxMessages`) object to `GhostCombobox` or
`useGhostCombobox` to override internal announcements and native validation
strings without a global locale provider:

- `loading`: live-region announcement while `loading` is `true` (default `'Loading results'`)
- `empty`: live-region announcement when open with zero enabled options (default `'No results available'`)
- `results`: `(count: number) => string` formatter when open with results (default `` `${count} results available` ``)
- `required`: native `setCustomValidity` message when `required` is `true` and empty (default `'Select a value.'`)

See the [specification](/specs/combobox) for keyboard, highlight, portal, and
SSR behavior.
