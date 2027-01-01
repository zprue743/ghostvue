# GhostTimePicker

`GhostTimePicker` is a field for a time of day. People type the time the way they
write it, such as `2:30 PM`, `230p` or `14:30`, or pick it from a list. Import the
parts from `@ghostvue/themes` for the default look, or from `@ghostvue/vue` for
headless use.

<GhostExample id="time-picker/basic" />

Use it for one time of day. For a date, use [`GhostDatePicker`](./date-picker.md),
and for both as one value [`GhostDateTimePicker`](./date-time-picker.md). It does not
take durations or seconds.

Importing from `@ghostvue/themes` loads every style the picker needs. If you import
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/time-picker.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## Basic use

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostInputGroup,
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  Time,
} from '@ghostvue/themes'

const startsAt = shallowRef<Time | null>(null)
</script>

<template>
  <GhostTimePicker v-model="startsAt" name="startsAt">
    <GhostInputGroup v-slot="control">
      <GhostTimePickerInput v-bind="control" aria-label="Start time" />
      <GhostTimePickerTrigger />
    </GhostInputGroup>
    <GhostTimePickerContent />
  </GhostTimePicker>
</template>
```

The value is a `Time`, or `null` when the field is empty. Make one with
`new Time(9, 30)` or `parseTime('09:30')`. Both are exported next to the picker, so
you don't need to install `@internationalized/date`.

`Time` has private fields, which a deep `ref` or `reactive` breaks. Keep it in a
`shallowRef` or in a `shallowReactive` object.

[`GhostInputGroup`](./input-group.md) draws one frame around the input and its button.
In a [`GhostField`](./field.md), bind the slot props of `GhostFieldControl` to the
group. Without a group, the two are separate boxes, and your layout sets the space
between them.

`GhostTimePickerTrigger` and `GhostTimePickerContent` are optional. Without the
content, the field is a plain text input.

The themed list opens 6px from the field, lined up with its start edge (the right edge
in RTL). Set `placement` or `offset` on `GhostTimePickerContent` to move it.

## What people can type {#typed-text}

| Text                        | Meaning                                                |
| --------------------------- | ------------------------------------------------------ |
| `9`, `14`                   | The hour                                               |
| `930`, `1430`               | The last two digits are minutes                        |
| `9:30`, `9.30`, `9h30`      | Hour and minutes, also with the locale's own separator |
| `9 AM`, `230p`, `2:30 p.m.` | With AM or PM, also in the words of the locale         |

The text is committed when the person presses **Enter** or leaves the field, and
then written in the short form of the locale.

In a 12-hour format, `2:30` can mean two times. When only one of them is between
`minValue` and `maxValue`, the picker uses that one. Otherwise it asks for AM or PM,
because a wrong guess is hard to notice.

Text that is not an allowed time stays in the field with an error. The value keeps
the last valid time. Nothing is rounded or moved to the nearest allowed time.

## Limit the times

| Prop             | Use                                                                         |
| ---------------- | --------------------------------------------------------------------------- |
| `minValue`       | The earliest time                                                           |
| `maxValue`       | The latest time                                                             |
| `step`           | The minutes between allowed times, counted from `minValue` or from midnight |
| `isTimeDisabled` | Single times that are not available                                         |
| `listStep`       | The minutes between times in the list. It does not limit what people type.  |

### Appointments in a form

<GhostExample id="time-picker/appointment" />

Give the `GhostField` the path of the value in your schema. The field then shows the
picker's own errors too, and text that the picker rejects blocks the submit. The
schema only has to handle an empty field. See
[how a date picker works in a form](./date-picker.md#use-with-ghostform) for the
details, which are the same here.

A time that `isTimeDisabled` excludes stays in the list, marked as disabled. The
`option` slot of `GhostTimePickerContent` can say why.

### Through midnight

<GhostExample id="time-picker/night-shift" />

When `maxValue` is before `minValue`, the range runs through midnight, and the list
follows it.

## Locale and 24-hour time

`locale` sets the format of the text and the words for AM and PM. The locale also
decides between 12-hour and 24-hour time. Set `hour-cycle` to `h12` or `h23` to
decide it yourself:

```vue
<GhostTimePicker v-model="startsAt" locale="en-US" hour-cycle="h23">
```

The picker's own texts are English. Replace them with `messages`. Times in their
arguments are already written in the locale:

```vue
<GhostTimePicker
  v-model="startsAt"
  :messages="{
    trigger: 'Pick a start time',
    list: 'Start times',
    dayPeriod: 'Is that in the morning or in the afternoon?',
    outOfRange: (min, max) => `We are open from ${min} to ${max}.`,
  }"
>
```

## Submit the value

With a `name`, a hidden input submits the time as `HH:mm`, such as `14:30`, in every
locale. This is what `<input type="time">` submits. An empty field submits an empty
string.

A value with seconds is shown without them and submitted as `HH:mm:ss`. The seconds
stay until the person commits a different time.

The browser blocks a native submit while the text is not committed.

## Sizes

The themed input has the sizes of [`GhostInput`](./input.md), and `block` makes it as
wide as its container. The themed button beside it takes the same `size`:

<!-- @generated docs-api:themes/ghost-time-picker begin -->

<!-- Source: packages/themes/manifests/ghost-time-picker.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostTimePicker` API, which it forwards.

<!-- @generated docs-api:themes/ghost-time-picker end -->

<!-- @generated docs-api:themes/ghost-time-picker-input begin -->

<!-- Source: packages/themes/manifests/ghost-time-picker-input.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostTimePickerInput` API, which it forwards:

| Prop    | Type                   | Default | Description                                                                      |
| ------- | ---------------------- | ------- | -------------------------------------------------------------------------------- |
| `block` | `boolean`              | `false` | Stretch to the available inline size via data-block.                             |
| `size`  | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control size. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-time-picker-input end -->

<!-- @generated docs-api:themes/ghost-time-picker-trigger begin -->

<!-- Source: packages/themes/manifests/ghost-time-picker-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostTimePickerTrigger` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                      |
| ------ | ---------------------- | ------- | -------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control size. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-time-picker-trigger end -->

In a `GhostInputGroup`, set `size` and `block` on the group. Both parts take them from
it. Without a group, set them on the parts:

```vue
<GhostTimePickerInput size="sm" block />
<GhostTimePickerTrigger size="sm" aria-label="Show times" />
```

## Accessibility

- With a list, the input is a combobox. The value is its text, so a screen reader
  reads the time as it is written.
- Focus stays in the input while the list is open. The button is not a Tab stop,
  because the arrow keys open the same list.
- Give the input a label with [`GhostField`](./field.md) or `aria-label`.

| Key            | Behavior                                                                      |
| -------------- | ----------------------------------------------------------------------------- |
| `Down` / `Up`  | Open the list, then move over the times that are available                    |
| `Alt` + `Down` | Opens the list                                                                |
| `Alt` + `Up`   | Closes the list                                                               |
| `Enter`        | Commits the highlighted time, or the changed text. Otherwise submits the form |
| `Escape`       | Closes the list. Pressed again, restores the last committed time              |
| `Tab`          | Closes the list, commits the text and moves on                                |

The list opens at the time in the field. A time is highlighted only when the text
names it or the arrow keys moved to it, so **Enter** never replaces typed text with
another time.

NVDA, VoiceOver and phone keyboard checks have not been recorded yet. See the
[GhostTimePicker specification](/specs/time-picker) for the full contract.

## Advanced: headless use

<GhostExample id="time-picker/headless" />

`GhostTimePicker` renders no element of its own, so put `class` and other attributes
on a part. Its slot receives the value, the errors and actions such as `clear()`.

Let the `listbox` part scroll, not the `content` part around it. The picker scrolls
the list to the time in the field and follows the arrow keys.

While the list is open, `--ghost-time-picker-available-height` is the room on its
side of the field. Cap the `content` part with it, so that the list stays inside a
low window:

```css
.my-times {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  max-block-size: var(--ghost-time-picker-available-height);
}

.my-times [data-part='listbox'] {
  max-block-size: 12rem;
  overflow: auto;
}
```

### Composable

`useGhostTimePicker` holds the value, the text, the rules and the list for markup of
your own. It takes the props of `GhostTimePicker` as values, refs or getters, except
`name` and `form`, and calls `onValueChange` and `onOpenChange`.

```ts
const { text, setDraft, commitText, errors, options } = useGhostTimePicker({
  defaultValue: new Time(9),
  minValue: new Time(8),
})
```

`setDraft(text)` stores what the person types, and `commitText()` returns `false`
when it is not an allowed time. `options` is empty while the list is closed.

### Component refs

The refs of `GhostTimePickerInput`, `GhostTimePickerTrigger` and
`GhostTimePickerContent` expose `element`, `focus(options?)` and `blur()`. The
content's `element` is `null` while the list is closed.

### Styling hooks

<!-- @generated docs-api:styling/ghost-time-picker begin -->

<!-- Source: styling in packages/vue/manifests/ghost-time-picker.manifest.json, packages/vue/manifests/ghost-time-picker-content.manifest.json, packages/vue/manifests/ghost-time-picker-input.manifest.json, packages/vue/manifests/ghost-time-picker-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                | Hook                                   | Description                                                                                                                           |
| ------------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostTimePicker`        | `data-part="error-description"`        | Visually hidden errors that no GhostField shows. They describe the input.                                                             |
| `GhostTimePickerContent` | `data-part="content"`                  | The positioned surface around the list. Rendered only while it is open.                                                               |
| `GhostTimePickerContent` | `data-part="listbox"`                  | The list of times inside the content.                                                                                                 |
| `GhostTimePickerContent` | `data-part="option"`                   | One time.                                                                                                                             |
| `GhostTimePickerContent` | `data-state="open"`                    | The list is open. On the trigger and the content.                                                                                     |
| `GhostTimePickerContent` | `data-state="checked"`                 | The option is the committed time.                                                                                                     |
| `GhostTimePickerContent` | `data-state="disabled"`                | The input is disabled, or isTimeDisabled excludes the option.                                                                         |
| `GhostTimePickerContent` | `--ghost-time-picker-available-height` | Set by the component while open: room in pixels for the list on the side it opened on. Cap the max-block-size of the content with it. |
| `GhostTimePickerInput`   | `data-part="input"`                    | The text field.                                                                                                                       |
| `GhostTimePickerInput`   | `data-state="invalid"`                 | The input has an error, or the invalid prop is set.                                                                                   |
| `GhostTimePickerInput`   | `data-state="disabled"`                | The input is disabled, or isTimeDisabled excludes the option.                                                                         |
| `GhostTimePickerInput`   | `data-state="readonly"`                | The input is read-only.                                                                                                               |
| `GhostTimePickerTrigger` | `data-part="trigger"`                  | The button that opens the list.                                                                                                       |
| `GhostTimePickerTrigger` | `data-state="open"`                    | The list is open. On the trigger and the content.                                                                                     |
| `GhostTimePickerTrigger` | `data-state="closed"`                  | The list is closed. On the trigger.                                                                                                   |

The components on this page also set `[aria-expanded]`, `[aria-invalid]`, `[aria-selected]`, `[aria-disabled]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-time-picker end -->

The highlighted option also has `data-highlighted`.

## API

Inside a [config provider](./config-provider.md), an unset `locale` or `portalTo`
follows the provider, as do the strings that `messages` leaves out. A teleported list
carries the provider's `dir`.

### `GhostTimePicker`

<!-- @generated docs-api:vue/ghost-time-picker begin -->

<!-- Source: packages/vue/manifests/ghost-time-picker.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                                        | Default | Description                                                                                                        |
| ---------------- | ------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------ |
| `defaultOpen`    | `boolean`                                   | `false` | Initial uncontrolled visibility of the list.                                                                       |
| `defaultValue`   | `GhostTimePickerValue`                      | `null`  | Initial uncontrolled value and form-reset target.                                                                  |
| `disabled`       | `boolean`                                   | `false` | Disables every part and omits the field from form submit.                                                          |
| `form`           | `string`                                    | —       | ID of the owner form when it is not an ancestor.                                                                   |
| `hourCycle`      | `GhostTimePickerHourCycle` `'h12' \| 'h23'` | —       | 12-hour or 24-hour text. Omitted, the locale decides.                                                              |
| `invalid`        | `boolean`                                   | `false` | Consumer-owned validity. Adds the external-invalid error.                                                          |
| `isTimeDisabled` | `((time: Time) => boolean)`                 | —       | Marks single times unavailable. Synchronous and pure.                                                              |
| `listStep`       | `number`                                    | `30`    | Minutes between times in the list. Rounded up to a multiple of step, and at least 5.                               |
| `locale`         | `string`                                    | —       | Text format and accepted AM and PM words. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`. |
| `maxValue`       | `Time`                                      | —       | Latest time, inclusive. Earlier than minValue means that the range runs through midnight.                          |
| `messages`       | `Partial<GhostTimePickerMessages>`          | —       | Localized text of the errors, the button and the list. Omitted entries use the English defaults.                   |
| `minValue`       | `Time`                                      | —       | Earliest time, inclusive.                                                                                          |
| `modelValue`     | `GhostTimePickerValue`                      | —       | Controlled value. undefined is uncontrolled and null is empty.                                                     |
| `name`           | `string`                                    | —       | Name of the hidden input that submits HH:mm.                                                                       |
| `open`           | `boolean`                                   | —       | Controlled visibility of the list.                                                                                 |
| `readonly`       | `boolean`                                   | `false` | The text can be focused and copied, but not edited, and the list stays closed.                                     |
| `required`       | `boolean`                                   | `false` | Applies the native required constraint.                                                                            |
| `step`           | `number`                                    | `1`     | Allowed minutes between values, counted from minValue, or from midnight. A whole number from 1 to 720.             |

| Slot      | Slot props                                                                                                                                                             | Description              |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `default` | `clear: () => void`, `close: () => void`, `errors: GhostTimePickerError[]`, `open: boolean`, `openList: () => void`, `pending: boolean`, `value: GhostTimePickerValue` | The parts of the picker. |

<!-- @generated docs-api:vue/ghost-time-picker end -->

Each error is `{ code, message }`. The codes are `parse`, `day-period`,
`out-of-range`, `step`, `unavailable`, `uncommitted`, `required`,
`external-invalid` and `configuration`.

`configuration` means a `step` outside 1 to 720, or a value or bound that is not a
`Time`. The list then stays closed, and development logs
[GHOST175](../warnings.md#ghost175).

### `GhostTimePickerInput`

<!-- @generated docs-api:vue/ghost-time-picker-input begin -->

<!-- Source: packages/vue/manifests/ghost-time-picker-input.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default | Description                                                               |
| ---------- | --------- | ------- | ------------------------------------------------------------------------- |
| `disabled` | `boolean` | `false` | Combines with the root `disabled` (for example from `GhostFieldControl`). |
| `invalid`  | `boolean` | `false` | Combines with root errors (for example from `GhostFieldControl`).         |
| `required` | `boolean` | `false` | Combines with the root `required` (for example from `GhostFieldControl`). |

<!-- @generated docs-api:vue/ghost-time-picker-input end -->

Other native attributes go to the input, except `name`, `form` and `value`, which
belong to `GhostTimePicker`.

### `GhostTimePickerTrigger`

<!-- @generated docs-api:vue/ghost-time-picker-trigger begin -->

<!-- Source: packages/vue/manifests/ghost-time-picker-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot      | Slot props | Description                                      |
| --------- | ---------- | ------------------------------------------------ |
| `default` | —          | Visible content. Defaults to a decorative clock. |

<!-- @generated docs-api:vue/ghost-time-picker-trigger end -->

### `GhostTimePickerContent`

<!-- @generated docs-api:vue/ghost-time-picker-content begin -->

<!-- Source: packages/vue/manifests/ghost-time-picker-content.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop        | Type                                                                                                                                                                             | Default          | Description                                                                                                 |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `flip`      | `boolean \| GhostComboboxFlipOptions`                                                                                                                                            | `true`           | Moves to the other side when there is no room. With `true`, it counts the last 8px before the edge as full. |
| `offset`    | `boolean \| GhostComboboxOffsetOptions`                                                                                                                                          | —                | Distance or axis offsets passed to the floating layer.                                                      |
| `placement` | `Placement` `'bottom' \| 'bottom-end' \| 'bottom-start' \| 'left' \| 'left-end' \| 'left-start' \| 'right' \| 'right-end' \| 'right-start' \| 'top' \| 'top-end' \| 'top-start'` | `"bottom-start"` | Preferred side and alignment relative to the input.                                                         |
| `portal`    | `boolean`                                                                                                                                                                        | `true`           | Moves the list out of its place in the page while open.                                                     |
| `portalTo`  | `GhostPortalTarget`                                                                                                                                                              | —                | Target of the portal. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.               |
| `shift`     | `boolean \| GhostComboboxShiftOptions`                                                                                                                                           | `true`           | Shifts along the input to stay in view. With `true`, it stays 8px away from the edge.                       |
| `strategy`  | `Strategy` `'absolute' \| 'fixed'`                                                                                                                                               | `"absolute"`     | CSS positioning strategy.                                                                                   |

| Slot     | Slot props                                                             | Description                                |
| -------- | ---------------------------------------------------------------------- | ------------------------------------------ |
| `option` | `disabled: boolean`, `selected: boolean`, `text: string`, `time: Time` | Content of one time. Defaults to its text. |

<!-- @generated docs-api:vue/ghost-time-picker-content end -->

<!-- @generated docs-api:themes/ghost-time-picker-content begin -->

<!-- Source: packages/themes/manifests/ghost-time-picker-content.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostTimePickerContent` API, which it forwards.

<!-- @generated docs-api:themes/ghost-time-picker-content end -->
