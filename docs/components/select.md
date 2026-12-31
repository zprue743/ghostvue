# GhostSelect

`GhostSelect` is a listbox combobox for forms, filters, and DataTable controls,
supporting single-value (`string | undefined`) and `multiple` (`string[]`)
models. The examples on this page import the styled parts from
`@ghostvue/themes`; they need no consumer CSS beyond layout. Teams that bring
their own design system can start from
[Advanced: headless composition](#advanced-headless-composition).

<GhostExample id="select/billing-preferences" />

The billing form composes themed `GhostSelect` from `@ghostvue/themes` with
[`GhostField`](./field.md) for labels, hints, and errors. The plan list shows a
price line under each name, but `textValue` keeps the trigger to the short name
and drives typeahead; Enterprise is a `disabled` option that keyboard focus and
clicks skip. Invoice currency starts empty, so the trigger shows its muted
placeholder. Saving without a currency marks the field invalid and moves focus
to its trigger; choosing one clears the error. A long delivery choice ends with
an ellipsis in the trigger and wraps inside the list. The tax region select is
`disabled`. Each list opens in a body portal that picks up the light or dark
theme. The form keeps a 32rem maximum width and the cycle and currency row
stacks when it gets narrow.

## Field integration

The billing form above shows the wiring. Spread `GhostFieldControl` slot props
onto `GhostSelectTrigger`, the single tab stop. The trigger takes the field
`id` and `aria-describedby`, and combines the field's `invalid` and `required`
state with the root's own `invalid` and `required` props for `aria-invalid`
and `aria-required`. Set `required` on the root as well when native form
validation should block submit.

## Forms and reset

<GhostExample id="select/alert-routing-form" />

Set `name` on the root and a visually hidden input submits the selected value
with the surrounding `<form>`, so `new FormData(form)` reads the same values
the server would receive. **Save routing** lists them under **Submitted form
data**. `defaultValue` (`default-value`) is the form-reset seed, read at reset
time: change the severity or channel, then press **Reset** and each trigger
returns to its default.

A form reset with no `default-value` clears a single select, so its `v-model`
type is `string | undefined`. The trigger shows the placeholder again, the
field submits an empty string, and `required` validation fails until the user
chooses an option. Setting the bound value to `undefined` yourself clears the
select the same way. A string `default-value` is the reset target in
controlled mode too, so the select can never emit `undefined` and its
`v-model` type narrows to `string`: `<GhostSelect v-model="region"
default-value="us-east">` binds to a `ref<string>`.

**Escalation owner** sets `required` on the root. The form uses `novalidate`
to skip the browser's bubbles but still calls `form.checkValidity()`. The
empty select fails native validation, its trigger gets `aria-invalid` without
extra wiring, and the example shows a field error and moves focus to the
trigger. Choosing an owner clears the error.

With the keyboard, `Tab` to a trigger, press `Enter`, `Space`, or `ArrowDown`
to open the list on the selected option, move with `ArrowDown` / `ArrowUp`
(or type the first letters), and press `Enter` to choose. `Escape` closes the
list and returns focus to the trigger.

Rendering options conditionally never clears the selection. If the selected
option unmounts, the value stays selected, keeps submitting with the form, and
`GhostSelectValue` keeps its last known label; no `update:modelValue` is emitted.

## No choice and clearing {#no-choice}

<GhostExample id="select/optional-choice" />

When "nothing" is a valid answer, add an option for it with a value of its own, such as
`none`. Start the model at that value, and translate it where your app saves. Do not use
`value=""`: the keyboard cannot choose that option.

When a choice is required, offer no such option. A button that sets the model to
`undefined` brings the placeholder back, and `required` fails again until something is
chosen. Move focus to the select if the button then goes away.

Render options from data with `v-for`, and use the object's id as `value`.

## Server rendering and long lists {#lazy}

<GhostExample id="select/lazy-options" />

An option tells the select its label only in the browser. Until then, the trigger shows the
raw value, which can be a long id. Server output and a select whose options are still
loading look like that. Pass `getLabel` to `GhostSelect` when your app already knows the
names:

```vue
<GhostSelect v-model="repoId" :get-label="(id) => repos.get(id)?.name">
  <GhostSelectTrigger><GhostSelectValue /></GhostSelectTrigger>
  <GhostSelectContent lazy>
    <GhostSelectOption v-for="repo in repos.values()" :key="repo.id" :value="repo.id">
      {{ repo.name }}
    </GhostSelectOption>
  </GhostSelectContent>
</GhostSelect>
```

`getLabel` gets one chosen value and returns its label, or `undefined` if it has none. A
mounted option keeps its own text, so `getLabel` does not change the list or what typing
finds. It has to be synchronous, and the label follows when reactive data that it reads
changes.

Every option of a closed list is in the page's HTML too. With `lazy` on
`GhostSelectContent`, the options are created when the list first opens, and stay after
that. Keys, focus, forms and the position of the list work the same. For a
list of 128 repositories this saves about 24 KB of HTML before compression. Use it together with `getLabel`,
or with a default slot in `GhostSelectValue` that shows the label. Without either, the
trigger shows the raw value until the list opens, and development logs
[GHOST300](../warnings.md#ghost300).

A list that starts open has its options from the start. For hundreds of options, a
[`GhostCombobox`](./combobox.md#very-long-lists) is easier to use.

## Grouped options {#grouped-options}

<GhostExample id="select/grouped" />

Wrap related options in `GhostSelectGroup` and start each group with a
`GhostSelectLabel`. The label is the group's name for assistive technology, with no id to
connect. It is not an option: the arrow keys and typing skip it. The trigger shows
the chosen option without its group, so write option names that are clear alone.

## Multiple selection {#multiple-selection}

Add `multiple` to switch the root from `string | undefined` to a `string[]`
model while keeping the same parts. Selecting an option appends it, deselecting
removes it in place, and pressing `Space` or `Enter` (or clicking an option)
toggles membership while keeping the listbox open and focus on that option.

<GhostExample id="select/multiple-labels" />

By default, `GhostSelectValue` joins selected option labels in model order with
`', '` (override with `messages.listSeparator`). Use the scoped default slot
`{ values, labels }` when you need a summary such as `"3 labels selected"`.

<GhostExample id="select/multiple-form" />

In native forms, `multiple` submits one repeated `FormData` entry per selected
value (`new FormData(form).getAll(name)`), submits nothing (`[]`) when empty,
and validates `required` when at least one non-empty value is present. Calling
`form.reset()` restores a copy of `defaultValue` (or `[]`). An empty multiple
combobox submits one empty string instead, so check
[what choice controls submit](./form.md#native-form-entries) before you replace
one with the other.

### Choosing a multiple-selection control {#one-value-per-select}

- **`GhostSelect` with `multiple`** — compact trigger with a popup listbox and
  no text filter, keeping a `string[]` model in selection order.
- **[`GhostCombobox` with `multiple`](./combobox.md#multiple-selection)** —
  searchable popup list where users filter options by typing.
- **[`GhostCheckboxGroup`](./checkbox-group.md)** — inline choices that stay
  visible on the page without opening a popup.

## Themed use

<GhostExample id="select/themed" />

The themed trigger takes its label's width in a toolbar or table cell, fills a
`GhostField` or grid cell, and fills any container with `block`; see
[form control widths](../themes/default.md#form-control-widths). The value takes the free space and ends a long label with an ellipsis; extra
children such as an icon keep their size. Like a native `<select>`, a long label
still counts toward the trigger's minimum width, so give a grid track or flex
item that holds it a zero minimum (`minmax(0, 1fr)` or `min-inline-size: 0`)
when the label should truncate. A placeholder is softer than a value. Keyboard focus
and the open state share the focus ring, an `aria-invalid` trigger gets the
danger border, and a disabled trigger uses the disabled action tokens. Hover
changes only colors, so the control never shifts. In the list, long option
labels wrap and hovered options get a light tint. The selected option has a
muted fill, medium weight and a bar at its start edge, so it stays easy to find
while you point at another row. With `multiple`, a chosen option has a
[check](#option-checks) instead.

### Checks for several choices {#option-checks}

With `multiple`, a chosen option has a muted fill and a check at its end edge. Every
option keeps the space for it, so a label does not move when you choose its option,
and a long label wraps beside the check. The check is painted: it adds no text, and
`aria-selected` carries the state for assistive technology. The themed
[listbox](./listbox.md) and [combobox](./combobox.md) work the same way.

- **Use your own mark** in a direct child with `data-part="item-indicator"`. The
  default check and its space are then gone for that option. Keep the element while
  the option is not chosen, and change only its content:

  ```vue
  <GhostSelectOption v-for="label in labels" :key="label" :value="label">
    {{ label }}
    <span
      data-part="item-indicator"
      aria-hidden="true"
      style="inline-size: 1em; margin-inline-start: auto"
    >
      {{ chosen.includes(label) ? '★' : '' }}
    </span>
  </GhostSelectOption>
  ```

- **Remove the check** with `content: none` on the option's `::after`.

### List size and position {#list-size-and-position}

The themed list opens 6px under the trigger, lined up with its start edge (the right
edge in RTL), and is at least as wide as the trigger. Set `placement` or `offset` on
`GhostSelectContent` to move it, for example `placement="bottom"` to center it.
A list that does not fit below opens above when there is more room. A long list
is capped to the room on its side and scrolls.

A list opens with the selected option in view. The arrow keys, `Home`, `End` and
typeahead scroll the list to the option they move to. The page never scrolls.

While the list is open, `GhostSelectContent` sets two custom properties that
your own CSS can read, with or without a theme:

```css
.my-select-list {
  inline-size: var(--ghost-select-trigger-width);
  max-block-size: min(20rem, var(--ghost-select-available-height));
  overflow: auto;
}
```

### Default chevron {#default-chevron}

The themed trigger draws a chevron at its inline end (the left in RTL), so a
trigger that holds only a `GhostSelectValue` reads as a select, not a text
box. The mark is painted with CSS in the trigger's text color, follows the
trigger's `size` and density, turns gray when the trigger is disabled, and
stays visible in forced colors. It adds nothing to the accessible name. The
built-in selects of [`GhostBoard`](./board.md) and
[`GhostQueryBuilder`](./query-builder.md) show it too on a themed page.

To use your own artwork, put it inside the trigger as a direct child marked
`data-part="expand-indicator"`, as the billing form above does. The default
mark then turns off for that trigger. Mark the artwork `aria-hidden="true"`
(and `focusable="false"` on an SVG). `data-part="icon"` does not turn it off,
so a leading icon beside the value keeps the chevron.

```vue
<GhostSelectTrigger v-bind="field">
  <GhostSelectValue />
  <svg data-part="expand-indicator" aria-hidden="true" focusable="false">
    <!-- your chevron -->
  </svg>
</GhostSelectTrigger>
```

To remove it without a replacement, set `content: none` on the trigger's
`::after`. The theme rule has zero specificity, so no `!important` is needed:

```css
.my-select-trigger::after {
  content: none;
}
```

## Size {#size}

<GhostExample id="select/size" />

Set `size` to `sm`, `md` (the default) or `lg` on the themed
`GhostSelectTrigger` to match a `GhostButton` or `GhostInput` of the same size.
The trigger takes its height, minimum width, label size and padding from
`control.size.<size>`. The open list keeps the same option size at every
trigger size. On touch screens every size keeps a 44px trigger. When `as` is a
component, the wrapper keeps `size` for itself and does not pass it on.

## Advanced: headless composition {#advanced-headless-composition}

This section is for teams that bring their own design system and style the
parts themselves. Import the same parts from `@ghostvue/vue`; behavior, ARIA,
and form participation are identical, but nothing is painted.

### Headless select {#basic-use}

<GhostExample id="select/basic" />

The trigger is a `role="combobox"` control; options live in a portaled listbox.
The headless layer paints nothing, so the example's short style block is a
starting point to copy: it turns the trigger's chevron on `[data-state="open"]`,
marks the selected option through `[data-state="checked"]`, highlights the
focused option, and mutes options with `aria-disabled="true"`.

### Headless form {#headless-form}

<GhostExample id="select/form" />

The same `name` and `default-value` contract without a theme. The list renders
inline (`:portal="false"`) and the sample brings its own consumer CSS. The
headless field wiring is the `select/field` example on the
[GhostSelect reference page](/reference/vue/ghost-select).

### Styling hooks

<!-- @generated docs-api:styling/ghost-select begin -->

<!-- Source: styling in packages/vue/manifests/ghost-select.manifest.json, packages/vue/manifests/ghost-select-content.manifest.json, packages/vue/manifests/ghost-select-group.manifest.json, packages/vue/manifests/ghost-select-label.manifest.json, packages/vue/manifests/ghost-select-option.manifest.json, packages/vue/manifests/ghost-select-trigger.manifest.json, packages/vue/manifests/ghost-select-value.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component            | Hook                              | Description                                                                                                                                                             |
| -------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostSelectContent` | `data-part="content"`             | Floating positioning wrapper (role=presentation). It stays mounted and is hidden while closed, once its exit motion has ended.                                          |
| `GhostSelectContent` | `data-part="listbox"`             | The role=listbox element inside the content that holds the options and is named by the trigger.                                                                         |
| `GhostSelectContent` | `data-state="open"`               | The listbox is open and positioned.                                                                                                                                     |
| `GhostSelectContent` | `data-state="closed"`             | The listbox is closed. The content is hidden, or inert while it plays its own CSS exit motion.                                                                          |
| `GhostSelectContent` | `--ghost-select-available-height` | Set by the component while open: room in pixels between the list's anchored edge and the end of the window or clipping ancestor. Cap the list's max-block-size with it. |
| `GhostSelectContent` | `--ghost-select-trigger-width`    | Set by the component while open: the trigger's width in pixels. Use it as the list's inline-size or min-inline-size.                                                    |
| `GhostSelectGroup`   | `data-part="group"`               | The role=group element around related options, named by its label.                                                                                                      |
| `GhostSelectLabel`   | `data-part="label"`               | Visible name of a group of options.                                                                                                                                     |
| `GhostSelectOption`  | `data-part="option"`              | The role=option element.                                                                                                                                                |
| `GhostSelectOption`  | `data-state="checked"`            | The option is selected.                                                                                                                                                 |
| `GhostSelectOption`  | `data-state="disabled"`           | The option is disabled and not selected. A selected disabled option reports checked.                                                                                    |
| `GhostSelectTrigger` | `data-part="trigger"`             | The combobox control (a button by default) that opens the listbox; aria-controls names the listbox.                                                                     |
| `GhostSelectTrigger` | `data-state="open"`               | The listbox is open.                                                                                                                                                    |
| `GhostSelectTrigger` | `data-state="closed"`             | The listbox is closed.                                                                                                                                                  |
| `GhostSelectValue`   | `data-part="value"`               | Span showing the selected option labels or the placeholder.                                                                                                             |
| `GhostSelectValue`   | `data-state="checked"`            | At least one option is selected; absent while the placeholder shows.                                                                                                    |

The components on this page also set `[aria-expanded]`, `[aria-selected]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-select end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

### `GhostSelect`

`GhostSelect` renders no element around its parts, only hidden form inputs
beside them, so `class`, `style` and other attributes on it have nowhere to go
and are dropped. Put them on `GhostSelectTrigger` or another part, or wrap
`GhostSelect` in your own element for layout. In development, passing them logs
[GHOST124](../warnings.md#ghost124).

<!-- @generated docs-api:vue/ghost-select begin -->

<!-- Source: packages/vue/manifests/ghost-select.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                                       | Default | Description                                                                                                                                                                                                                                          |
| -------------- | ------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultOpen`  | `boolean`                                  | `false` | Initial open state.                                                                                                                                                                                                                                  |
| `defaultValue` | `readonly string[] \| string`              | —       | Uncontrolled seed and reset value. Native form reset restores it in controlled mode too, so a string value narrows the scalar `update:modelValue` payload to `string`.                                                                               |
| `disabled`     | `boolean`                                  | `false` | Disables the control.                                                                                                                                                                                                                                |
| `form`         | `string`                                   | —       | Id of an external `<form>` that the hidden submit input(s) belong to.                                                                                                                                                                                |
| `getLabel`     | `((value: string) => string \| undefined)` | —       | Label of a chosen value while no mounted option has it, such as on the server or before a `lazy` list first opens. Called for each chosen value whenever the labels are worked out, so keep it fast. Return `undefined` for a value you cannot name. |
| `invalid`      | `boolean`                                  | `false` | `aria-invalid` on the trigger.                                                                                                                                                                                                                       |
| `messages`     | `GhostSelectMessages`                      | —       | Overridable internal strings (`required` validation message, default `'Select a value.'`; `listSeparator`, default `', '`).                                                                                                                          |
| `modelValue`   | `GhostSelectValueInput<Multiple>`          | —       | Controlled value.                                                                                                                                                                                                                                    |
| `multiple`     | `boolean`                                  | —       | Enables multiple-value selection in `string[]`. Read once at setup.                                                                                                                                                                                  |
| `name`         | `string`                                   | —       | Submit input name.                                                                                                                                                                                                                                   |
| `open`         | `boolean`                                  | —       | Controlled listbox open state.                                                                                                                                                                                                                       |
| `placeholder`  | `string`                                   | —       | Shown when no value is selected.                                                                                                                                                                                                                     |
| `required`     | `boolean`                                  | `false` | Required when `name` is set.                                                                                                                                                                                                                         |

| Slot      | Slot props | Description                        |
| --------- | ---------- | ---------------------------------- |
| `default` | —          | Trigger, value, and content parts. |

<!-- @generated docs-api:vue/ghost-select end -->

<!-- @generated docs-api:themes/ghost-select begin -->

<!-- Source: packages/themes/manifests/ghost-select.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostSelect` API, which it forwards.

<!-- @generated docs-api:themes/ghost-select end -->

### `GhostSelectTrigger`

The themed trigger adds `block` and `size`. `sm` and `lg` render `data-size` on
the trigger; the default `md` renders none.

A `tabindex` you pass is kept on every host. Set `-1` when a widget such as a
grid or toolbar moves focus itself.

<!-- @generated docs-api:themes/ghost-select-trigger begin -->

<!-- Source: packages/themes/manifests/ghost-select-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostSelectTrigger` API, which it forwards:

| Prop    | Type                   | Default | Description                                                                                                                                                                                                                                                                                                                |
| ------- | ---------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `block` | `boolean`              | `false` | Fill the container's inline size via data-block. Without it the trigger takes its content width, except in a flex column such as GhostField, which stretches it.                                                                                                                                                           |
| `size`  | `'sm' \| 'md' \| 'lg'` | `"md"`  | Trigger height, minimum width, label size, and padding from `control.size.<size>`, matching a GhostButton or GhostInput of the same size. The open listbox does not change. The wrapper consumes size and does not forward it to a component `as` host. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-select-trigger end -->

### Parts

- `GhostSelectTrigger`, `GhostSelectValue`, `GhostSelectContent`
- `GhostSelectOption`, `GhostSelectGroup`, `GhostSelectLabel`
- `useGhostSelect` for advanced composition. Pass `{ multiple: true }` for an
  array model, including when specifying `useGhostSelect<true>` explicitly.

See the [specification](/specs/select) for keyboard, typeahead, portal, and
SSR behavior. Keys owned by an active IME composition do not run typeahead or
listbox commands.
