# GhostInput

`GhostInput` is an unstyled native single-line text control with a string
`v-model` and first-class disabled, readonly, invalid, and required states.
Import it from `@ghostvue/vue` for headless use, or from `@ghostvue/themes` for
the default visual treatment.

<GhostExample id="input/account-details" />

The account form composes themed `GhostInput` with
[`GhostField`](./field.md) for labels, hints, and errors. The work email
validates as you type: `invalid` on the field sets `aria-invalid` on the input
and links the error through `aria-describedby`. The workspace URL is
`readonly`, so it stays focusable and is submitted. The billing contact is
`disabled`. Long values stay on one line and end with an ellipsis at rest;
long hints and errors wrap. The form keeps a 28rem maximum width and the
name row stacks when it gets narrow.

## Basic use

Use a visible label with the native `<input>`. Use [`GhostField`](./field.md)
when the field also needs a hint or error.

## Themed use

<GhostExample id="input/themed" />

Importing `GhostInput` from `@ghostvue/themes` loads every style it needs. If
you import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/input.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

Visual props exist only on the themed wrapper:

<!-- @generated docs-api:themes/ghost-input begin -->

<!-- Source: packages/themes/manifests/ghost-input.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostInput` API, which it forwards:

| Prop    | Type                   | Default | Description                                                                      |
| ------- | ---------------------- | ------- | -------------------------------------------------------------------------------- |
| `size`  | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control size. The default omits data-size so CSS can treat a missing hook as md. |
| `block` | `boolean`              | `false` | Stretch to the available inline size via data-block.                             |

<!-- @generated docs-api:themes/ghost-input end -->

Themed size, padding, radius, and type come from density and control tokens.
Comfortable `md` is 40px tall with an 8px radius at `--ghost-roundness: 1`.
See [density, type, and roundness](../themes/density.md). There are no
per-component tokens.

You can also import the stylesheet and wrap unstyled inputs in `.ghost-theme`
when you want a region of headless components to pick up the defaults. See the
[default theme guide](../themes/default.md).

## Disabled, readonly, invalid, and required

<GhostExample id="input/states" />

Each state is set on `GhostField`, which forwards `disabled`, `invalid`, and
`required` to the input; `readonly` goes on the input directly. Without a field,
pass the same props to `GhostInput`.

Disabled uses the native `disabled` attribute. Readonly uses native `readonly`.
Required uses native `required`. Invalid is a consumer flag for custom or async
errors; native constraint validation still runs on submit for `required` /
`pattern` / `maxlength`.

## Password

For a password, use [`GhostPasswordInput`](./password-input.md). It adds a button
that shows and hides the text. `type="password"` still works when you don't want
the button.

## Codes and PINs

For a short code of a known length, such as a sign-in code, use
[`GhostPinInput`](./pin-input.md). It shows a cell for each character and takes a
pasted code with separators.

## Search

`type="search"` keeps native search behavior for DataTable-style filters. This
sample filters a local list of reports and announces the match count:

<GhostExample id="input/search" />

## Dates {#date}

`type="date"` is the device's own date field: a date wheel or calendar on a phone, and
a field with a calendar button in a desktop browser.

<GhostExample id="input/date-filter" />

- **Which one to use.** Use `GhostInput` for one known date, such as a birthday, or for
  a simple filter. Use [`GhostDatePicker`](./date-picker.md) when people choose by
  weekday, need a range, or some days are not available.
- **The value** is an ISO date such as `2026-03-15`, or `''` while there is no complete
  date. The browser shows it in the reader's own format. A string that is not an ISO
  date shows as empty.
- **Dates on the way.** While someone types the year 2026, most browsers give the dates
  `0002`, `0020` and `0202` first. Set `min` to the earliest date that makes sense, and
  skip anything before it, as the example does. Waiting for the native `change` event
  is not enough: Chrome and Edge send it for each of those dates too.
- **Half-typed dates stay.** Deleting the day gives `''`, and the month and year stay on
  the screen. Setting the model to `''` then changes nothing, because it is `''`
  already. To clear the field too, use a reset button in a form, as the example does.
- **`min`, `max` and `step`** are native attributes. A date out of range, an incomplete
  date and an impossible one block a native submit, and also a
  [`GhostForm`](./form.md) without a schema. A schema gets `''` for a half-typed date
  and can't tell it from an empty field. Add `:novalidate="false"` to let the browser
  check first.
- **Read-only.** Firefox gives no focus to a read-only date field, so keyboard users skip
  it there. The date is still submitted.

For the time of day use [`GhostTimePicker`](./time-picker.md), and for both together
[`GhostDateTimePicker`](./date-time-picker.md).

## Add a prefix, unit, or button {#add-a-unit-icon-or-clear-button}

`GhostInput` has no slots. To put a prefix, a unit or a button in the same frame,
wrap it in [`GhostInputGroup`](./input-group.md):

<GhostExample id="input-group/address" />

The group reads the prefix or unit with the value, focuses the input when the
text is pressed, and keeps the label, value and validation on the input. Only the
input's own value is submitted. See the [input group guide](./input-group.md) for
units, icons, sizes and states.

### Separate parts

When the parts should keep their own borders, or for a clear button, lay them out
in a grid of your own, next to `GhostField` and `GhostButton`. The input keeps its
label, value, validation attributes, ref, and form behavior.

<GhostExample id="input/unit-suffix" />

A unit that readers must hear is visible text with its own ID. Put that ID
first in the input's `aria-describedby`, ahead of the IDs `GhostFieldControl`
supplies, which it does not merge for you. The unit is not submitted:
`timeoutSeconds=30` carries it in the field name. A prefix such as `https://`
works the same way at the start of the grid.

<GhostExample id="input/clearable-search" />

The magnifier is decorative: `aria-hidden="true"` and `focusable="false"`.
**Clear search** is an icon-only `GhostButton`, which defaults to
`type="button"`. Activating it never submits the form, and Enter in the field
submits without clearing. It appears only while there is text and the field
is editable. Clearing writes `''` to the `v-model` and moves focus to
the input, and focus also moves there if the button disappears while it has
focus. The button stays in the Tab order because browsers differ on whether
Escape clears a search field. Inside the group, the browser's own cancel
button is hidden so there is one clear control. Columns follow the inline
direction, so the icon sits at the start and the button at the end in RTL
too. A [headless version](/reference/vue/ghost-input) uses the same markup
with styles the example owns.

Use a plain field when the unit fits in the label ("Request timeout
(seconds)"), when a search needs no clear button, or when the value is a
bounded or formatted number: use
[`GhostNumberInput`](./number-input.md#locale-and-format-parsing-contract) with
`formatOptions` instead of a suffix. Do not wrap the group in a `<label>`, and
never use a placeholder as a unit or label. See the
[input group specification](/specs/input-group) for the full contract.

## Count characters {#character-count}

Show the count as a `GhostInputGroupText`. It is part of the field's description,
so a screen reader reads "47 of 80" when the reader arrives at the field:

<GhostExample id="input/character-count" />

- **Don't announce every key.** The visible count changes with each letter, but
  nothing speaks it while the reader types. A separate polite status says once
  that 10 or fewer characters are left. Its text stays the same until the reader
  is past the limit, and then the field's error speaks.
- **Don't cut the text.** A native `maxlength` silently drops the end of a pasted
  text. The example keeps it, shows the error, and does not submit until the text
  fits.
- **Count what the reader sees.** `Array.from(text).length` counts most emoji as
  one character, where `text.length` says two. Use the same rule on the server.

## Format when the reader leaves the field {#format-on-change}

There is no input mask. A mask rewrites the text on every key, which fights with
pasting, deleting in the middle, input methods and screen readers. Accept what
people type, and format it in a `change` listener:

<GhostExample id="input/format-on-change" />

`change` fires when the reader leaves the field after an edit and when they press
Enter, never while they type. `ab12 cd34 ef56` becomes `AB12-CD34-EF56`. Text that
doesn't fit stays as it was typed and gets an error, so nothing is lost. The submit
handler formats again, because a value set by your own code fires no `change`.

For numbers use [`GhostNumberInput`](./number-input.md), for dates
[`type="date"`](#date) or [`GhostDatePicker`](./date-picker.md), and for one-time codes
[`GhostPinInput`](./pin-input.md).

## Enter a duration (mm:ss) {#duration}

There is no duration component. For an elapsed time such as a bake time or a
segment length, use one `GhostInput` inside `GhostField`, keep the value in
seconds, and convert at the edges.

<GhostExample id="input/duration" />

The field holds the text the reader types, and the saved value is a number of
seconds. Three small functions do the work, and you can copy them from the
source:

- `parseDuration` accepts one or two minute digits and exactly two second
  digits, so `5:00` and `05:00` both save 300 seconds. It returns an error
  message instead of throwing: `01:75` gives "Seconds must be from 00 to 59.",
  text without a colon asks for the format, and anything outside 00:30 to
  30:00 gives the range.
- `formatDuration` turns seconds back into zero-padded `mm:ss`. After a save
  the field shows that text, so `5:00` becomes `05:00`.
- `speakDuration` gives the progress bar spoken value text such as
  "2 min 10 s of 5 min", because screen readers read `02:10` as digits or a
  clock time.

The format is in the label's description, not a placeholder. Errors wait for
the first **Save**, then update as the reader corrects the text, and a failed
save moves focus to the field. Leave `inputmode` unset: many phone number pads
have no colon key.

`GhostProgress` already takes seconds, so the bar beside the field uses the
same saved value as `max` and needs no conversion. Its visible text uses
`formatDuration` and its `valueText` uses `speakDuration`.

### An hour or more

Don't let minutes run past 59, because `90:00` is hard to read. Add an hours
segment instead, say so in the description ("h:mm:ss"), and keep storing
seconds:

```ts
const match = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(text.trim())
// match[1] is hours or undefined; check minutes and seconds are 0 to 59.
const total =
  Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3])
```

Format it back the same way (`1:05:00`). The pattern also accepts plain
`mm:ss`, so drop the hours segment when it is zero.

## Customize with headless controls

Import from `@ghostvue/vue` to provide your own styles, or bind the
composable to a native element.

<GhostExample id="input/basic" />

<GhostExample id="input/composable" />

For a headless adornment with consumer-owned styles, see the clearable search
example in the [headless input reference](/reference/vue/ghost-input).

### Component refs

<GhostExample id="input/ref" />

The ref exposes `element`, `focus(options?)`, and `blur()`. Before mount and
after unmount, `element` is `null` and the methods are safe no-ops. Use
`element` for `select()` or selection APIs.

### Styling

The unstyled component renders one native `<input>` with class `ghost-input`,
`data-part="root"`, and `data-state` of `invalid`, `disabled`, or `readonly`.
Invalid wins when those overlap because native `disabled` / `readonly` already
cover unavailability. There is no internal wrapper to target.

```css
.ghost-input[data-state='invalid'] {
  /* Applies while invalid, including when also disabled. */
}
```

The themed wrapper sets `data-size` and `data-block` from visual props. The
default size omits `data-size`.

<!-- @generated docs-api:styling/ghost-input begin -->

<!-- Source: styling in packages/vue/manifests/ghost-input.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component    | Hook                    | Description                                                                                     |
| ------------ | ----------------------- | ----------------------------------------------------------------------------------------------- |
| `GhostInput` | `data-part="root"`      | The native input element.                                                                       |
| `GhostInput` | `data-state="invalid"`  | Consumer-owned invalid. Wins over disabled and readonly when more than one applies.             |
| `GhostInput` | `data-state="disabled"` | Unavailable field. Prefer the native disabled attribute when both apply. Omitted while invalid. |
| `GhostInput` | `data-state="readonly"` | Read-only field. Omitted while invalid or disabled.                                             |

The components on this page also set `[aria-invalid]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-input end -->

## API

<!-- @generated docs-api:vue/ghost-input begin -->

<!-- Source: packages/vue/manifests/ghost-input.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                                                                                       | Default  | Description                                                                                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultValue` | `string`                                                                                   | `""`     | Initial uncontrolled value. Later changes are ignored. Also the form-reset seed.                                                                                                                                           |
| `disabled`     | `boolean`                                                                                  | `false`  | Applies native disabled semantics, prevents editing and sequential focus, and omits the field from form submit.                                                                                                            |
| `invalid`      | `boolean`                                                                                  | `false`  | Consumer-owned validity. Sets aria-invalid and data-state=invalid. Does not mirror native ValidityState.                                                                                                                   |
| `modelValue`   | `string`                                                                                   | —        | Controlled value. Omit for uncontrolled mode. An empty string is a real controlled value, not unset.                                                                                                                       |
| `readonly`     | `boolean`                                                                                  | `false`  | Applies native readonly semantics. The field stays focusable and is submitted, but cannot be edited.                                                                                                                       |
| `required`     | `boolean`                                                                                  | `false`  | Applies the native required constraint.                                                                                                                                                                                    |
| `type`         | `GhostInputType` `'date' \| 'email' \| 'password' \| 'search' \| 'tel' \| 'text' \| 'url'` | `"text"` | Native text-like type (text, search, email, password, tel, url), or date for the device's own date field with an ISO date as the model. Checkbox, radio, file, number, and the other date and time types are out of scope. |

<!-- @generated docs-api:vue/ghost-input end -->

`v-model` emits `update:modelValue` on the native `input` event, matching Vue
on a plain `<input>`. Native listeners such as `@change` and `@blur` still
attach to the element. Do not pass a native `value` attribute for the current
text.

While someone writes with an input method, such as for Japanese, Chinese or
Korean, `v-model` updates with each step, but the field shows what they are
composing. If your app changes the text, for example to uppercase, the field shows
the result once the composition ends.

The component does not generate an `id`. There is no content slot.

## Accessibility and environment behavior

The control is a native textbox. Name it with a `<label>` or ARIA naming
attributes. Descriptions and errors attach through `aria-describedby`.
Keyboard editing is native; the component adds no key handlers. Disabled
fields are not in the tab order; readonly fields are.

SSR markup is deterministic from props and the current string. Setup does not
read browser globals. An owner form `reset` restores the uncontrolled seed.

See the [GhostInput specification](/specs/input) for the complete behavior
and compatibility contract.
