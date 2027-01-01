# GhostColorPicker

`GhostColorPicker` is a form field for one color: a brand color, a label, a chart
series. A person picks a prepared swatch, adjusts the color by eye, or types a
hex value. Import it from `@ghostvue/themes` for the styled field, or from
`@ghostvue/vue` for your own.

## Brand color {#themed-use}

<GhostExample id="color-picker/brand-color" />

```vue
<GhostColorPicker v-model="brand" :swatches="swatches" name="brand">
  <GhostColorPickerTrigger aria-label="Brand color" />
  <GhostColorPickerContent>
    <GhostColorPickerPanel />
  </GhostColorPickerContent>
</GhostColorPicker>
```

Every change applies at once, so a preview can follow. Closing the field does not
undo anything. To offer that, keep the color from before.

`name`, `form`, `required`, `disabled` and `invalid` work as on a
[GhostSelect](./select.md): one value is submitted, and a form reset restores
`default-value`. No color is submitted as an empty text.

The styled parts use the recipes of other components. If you import theme CSS per
component, add `select.css`, `popover.css`, `slider.css`, `input.css`,
`color-swatch.css` and `color-picker.css`.

The themed popover opens 6px from its trigger, lined up with its start edge (the right
edge in RTL). Set `placement` or `offset` on `GhostColorPickerContent` to move it.

## Values {#values}

The value is a hex color or `null`. The picker takes 3, 4, 6 or 8 digits in any
case, and always gives you lowercase `#rrggbb`. The same color therefore always
has the same text.

A color that you supply is never rewritten: `#FFF` stays `#FFF` until someone
changes the color. Any other text, such as `red`, shows as no color, and
development builds log [GHOST197](../warnings.md#ghost197).

In the text field, the `#` can be left out. `Enter` or leaving the field takes
over the text, and an empty one means no color. Text that is not a color never
reaches your value.

## Swatches {#swatches}

```ts
const swatches = [
  { value: '#1d4ed8', label: 'Cobalt' },
  { value: '#0f766e', label: 'Lagoon' },
]
```

Each swatch needs a `label`, because a color alone has no name. The closed field
shows the label while its color is chosen, and screen readers hear it.

Choosing a swatch keeps the field open, so people can compare. If two swatches
have the same color, only the first is marked. A swatch that is not a hex color
is left out, and development builds log [GHOST198](../warnings.md#ghost198).

## Always visible {#inline}

<GhostExample id="color-picker/inline" />

Put `GhostColorPickerPanel` directly into `GhostColorPicker` and name it with
`aria-label` or `aria-labelledby`. Form props work the same way. When a required
color is missing, focus goes to the first control.

## Opacity {#opacity}

<GhostExample id="color-picker/opacity" />

`alpha` adds a slider for the opacity. Every value then has eight digits, also
for an opaque color.

Without `alpha`, a color with an opacity that you supply still shows that way.
The next change makes it opaque. A cancelled drag or a form reset brings the
supplied color back with its opacity.

## Save on each change {#save-on-change}

<GhostExample id="color-picker/save-on-change" />

The sliders and the area emit while they move, up to once for each pointer move.
Wait until the color rests before you send it to a server.

## Your own field {#trigger-content}

The default slot of `GhostColorPickerTrigger` receives the current `value`, or
`null`, and the `label` of the matching swatch. Keep one of them in the text,
because it is what a screen reader reads as the value.

```vue
<GhostColorPickerTrigger aria-label="Label color">
  <template #default="{ value, label }">
    <GhostColorSwatch :color="value ?? 'transparent'" size="sm" />
    {{ label ?? value ?? 'Pick a color' }}
  </template>
</GhostColorPickerTrigger>
```

## Translate it {#translate}

```vue
<GhostColorPicker
  :messages="{
    empty: t('color.empty'),
    hue: t('color.hue'),
    saturation: t('color.saturation'),
    brightness: t('color.brightness'),
    opacity: t('color.opacity'),
    hex: t('color.hex'),
    swatches: t('color.swatches'),
    invalid: t('color.invalid'),
    required: t('color.required'),
  }"
/>
```

## Keyboard and screen readers {#keyboard-and-screen-readers}

| Focus on         | Key                                  | Result                                                    |
| ---------------- | ------------------------------------ | --------------------------------------------------------- |
| Field            | `Enter` / `Space`                    | Opens or closes it                                        |
| Field            | `ArrowDown` / `ArrowUp`              | Opens it                                                  |
| Swatch           | Arrow keys                           | Go to the next or previous swatch and choose it           |
| Swatch           | `Space`                              | Chooses it                                                |
| Slider           | `ArrowUp` / `ArrowDown`              | Change it by one                                          |
| Slider           | `ArrowLeft` / `ArrowRight`           | Change it by one, in the text direction                   |
| Slider           | `PageUp` / `PageDown`, `Home`, `End` | Change it by a tenth, or go to an end                     |
| Text field       | `Enter`                              | Takes over the text. Never submits the form around it     |
| Text field       | `Escape`                             | Restores the current color if the text was changed        |
| Any control      | `Escape`                             | Closes, keeps the color and goes back to the field        |
| Any control      | `Tab` / `Shift+Tab`                  | Go through the controls and then on. The field stays open |
| Area, while down | `Escape`                             | Returns to the color from before the drag                 |

- Name the trigger with `aria-label`, `aria-labelledby` or a `GhostField` label.
  The open content takes the same name. With a plain `<label for>`, also set
  `aria-label` on `GhostColorPickerContent`.
- A screen reader hears the field as a combobox with the color, or its label, as
  the value.
- The square area is for a pointer and hidden from screen readers. The sliders do
  everything it does, one channel at a time.
- The picker does not check contrast. Do that where you use the color.

NVDA with Firefox, VoiceOver with Safari, and VoiceOver on iOS have not been
checked by hand yet. See the [GhostColorPicker specification](/specs/color-picker)
for the full contract.

## Or the browser's own input {#native-input}

|                    | `GhostColorPicker`       | `<input type="color">`                          |
| ------------------ | ------------------------ | ----------------------------------------------- |
| Looks and controls | The same everywhere      | Different in every browser and operating system |
| Swatches           | With names               | Colors without names, where supported           |
| Opacity            | With `alpha`             | Not in every browser                            |
| No color           | `null`                   | Not possible. It starts with black              |
| Always visible     | Yes, with only the panel | No                                              |
| Size               | Adds JavaScript and CSS  | Nothing to load                                 |

Use the native input when you need one opaque color and its look does not matter,
for example in an internal tool. To only show a color, use a
[GhostColorSwatch](./color-swatch.md). For a choice from a few fixed colors, a
[radio group](./radio-group.md) is enough.

## Advanced: headless use {#advanced-headless-use}

<GhostExample id="color-picker/headless" />

The parts from `@ghostvue/vue` have the same behavior without styles. Give the
area a height and draw its gradients and those of the sliders. The panel sets
`--ghost-color-picker-hue` and `--ghost-color-picker-color` for that. In a
right-to-left page, `data-dir="rtl"` on the panel tells you to mirror them.

## Styling hooks

<!-- @generated docs-api:styling/ghost-color-picker begin -->

<!-- Source: styling in packages/vue/manifests/ghost-color-picker.manifest.json, packages/vue/manifests/ghost-color-picker-content.manifest.json, packages/vue/manifests/ghost-color-picker-panel.manifest.json, packages/vue/manifests/ghost-color-picker-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                 | Hook                                | Description                                                                                                                                   |
| ------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostColorPickerContent` | `data-part="content"`               | The floating dialog, a GhostPopoverContent. data-placement names the resolved side.                                                           |
| `GhostColorPickerContent` | `data-state="open"`                 | The content is open.                                                                                                                          |
| `GhostColorPickerContent` | `data-state="closed"`               | The content is closing.                                                                                                                       |
| `GhostColorPickerContent` | `data-overflow`: `none`, `vertical` | Set while open and positioned: vertical when the content needs more room than --ghost-popover-available-height. Scroll the content only then. |
| `GhostColorPickerContent` | `--ghost-popover-available-height`  | Set by the component while open: room in pixels for the content on the side it opened on. Cap a long one's max-block-size with it.            |
| `GhostColorPickerPanel`   | `data-part="panel"`                 | Group around the controls. data-dir is the text direction.                                                                                    |
| `GhostColorPickerPanel`   | `data-part="swatches"`              | Radio group of the prepared colors. Absent without swatches.                                                                                  |
| `GhostColorPickerPanel`   | `data-part="swatch-option"`         | Label around one native radio and its GhostColorSwatch.                                                                                       |
| `GhostColorPickerPanel`   | `data-part="area"`                  | Square for the pointer: saturation from start to end, brightness from bottom to top. Hidden from assistive technology.                        |
| `GhostColorPickerPanel`   | `data-part="area-thumb"`            | Mark at the current point of the area. Its start corner is the point.                                                                         |
| `GhostColorPickerPanel`   | `data-part="hue"`                   | A GhostSlider, as the three below. Its track and thumb have the hooks of GhostSlider.                                                         |
| `GhostColorPickerPanel`   | `data-part="saturation"`            | Saturation slider.                                                                                                                            |
| `GhostColorPickerPanel`   | `data-part="brightness"`            | Brightness slider.                                                                                                                            |
| `GhostColorPickerPanel`   | `data-part="opacity"`               | Opacity slider. Absent without alpha.                                                                                                         |
| `GhostColorPickerPanel`   | `data-part="hex"`                   | The text field, a GhostInput.                                                                                                                 |
| `GhostColorPickerPanel`   | `data-part="error"`                 | Message below the text field. Always rendered, and empty without an error.                                                                    |
| `GhostColorPickerPanel`   | `data-state="checked"`              | On the swatch option of the current color.                                                                                                    |
| `GhostColorPickerPanel`   | `data-state="unchecked"`            | On every other swatch option.                                                                                                                 |
| `GhostColorPickerPanel`   | `data-disabled` (presence)          | Present while the picker is disabled.                                                                                                         |
| `GhostColorPickerPanel`   | `--ghost-color-picker-hue`          | Current hue in degrees, for your own gradients.                                                                                               |
| `GhostColorPickerPanel`   | `--ghost-color-picker-color`        | Current color without its opacity, as #rrggbb.                                                                                                |
| `GhostColorPickerTrigger` | `data-part="trigger"`               | The combobox, a button by default.                                                                                                            |
| `GhostColorPickerTrigger` | `data-part="swatch"`                | Decorative swatch of the default content.                                                                                                     |
| `GhostColorPickerTrigger` | `data-part="value"`                 | Text of the default content: the label of the matching swatch, the hex value or the empty text.                                               |
| `GhostColorPickerTrigger` | `data-state="open"`                 | The content is open.                                                                                                                          |
| `GhostColorPickerTrigger` | `data-state="closed"`               | The content is closed.                                                                                                                        |
| `GhostColorPickerTrigger` | `data-disabled` (presence)          | Present while the field or the trigger is disabled.                                                                                           |
| `GhostColorPickerTrigger` | `data-placeholder` (presence)       | Present on the value while there is no color.                                                                                                 |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-color-picker end -->

The sliders have the [hooks of `GhostSlider`](./slider.md#styling-hooks) inside:
`data-part="track"` and `data-part="thumb"`.

## API

<!-- @generated docs-api:vue/ghost-color-picker begin -->

<!-- Source: packages/vue/manifests/ghost-color-picker.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                                | Default | Description                                              |
| -------------- | ----------------------------------- | ------- | -------------------------------------------------------- |
| `alpha`        | `boolean`                           | `false` | Adds an opacity slider and eight-digit values.           |
| `defaultOpen`  | `boolean`                           | `false` | Initial open state.                                      |
| `defaultValue` | `null \| string`                    | `null`  | Initial uncontrolled color, which a form reset restores. |
| `disabled`     | `boolean`                           | `false` | Disables every part. Nothing is submitted.               |
| `form`         | `string`                            | —       | Id of an external form.                                  |
| `invalid`      | `boolean`                           | `false` | Marks the trigger and the text field as invalid.         |
| `messages`     | `Partial<GhostColorPickerMessages>` | —       | Text overrides.                                          |
| `modelValue`   | `null \| string`                    | —       | Controlled hex color. `null` is no color.                |
| `name`         | `string`                            | —       | Form field name.                                         |
| `open`         | `boolean`                           | —       | Controlled open state.                                   |
| `required`     | `boolean`                           | `false` | Native validation. Needs `name`.                         |
| `swatches`     | `readonly GhostColorPickerSwatch[]` | `"[]"`  | Prepared colors.                                         |

| Slot      | Slot props | Description                                                                                                             |
| --------- | ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| `default` | —          | GhostColorPickerTrigger and GhostColorPickerContent, or only GhostColorPickerPanel for a picker that is always visible. |

<!-- @generated docs-api:vue/ghost-color-picker end -->

<!-- @generated docs-api:themes/ghost-color-picker begin -->

<!-- Source: packages/themes/manifests/ghost-color-picker.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostColorPicker` API, which it forwards.

<!-- @generated docs-api:themes/ghost-color-picker end -->

`GhostColorPicker` renders no element around its parts, so put `class` and other
attributes on the parts.

### `GhostColorPickerTrigger`

<!-- @generated docs-api:vue/ghost-color-picker-trigger begin -->

<!-- Source: packages/vue/manifests/ghost-color-picker-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                                        | Default    | Description                                          |
| ---------- | ------------------------------------------- | ---------- | ---------------------------------------------------- |
| `as`       | `GhostColorPickerTriggerElement \| TTarget` | `"button"` | Tag name or component rendered for the closed field. |
| `disabled` | `boolean`                                   | `false`    | Disables the trigger only.                           |

| Slot      | Slot props                                            | Description                                                                                         |
| --------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `default` | `label: string \| undefined`, `value: null \| string` | Content of the field instead of the swatch and the text. Keep the color, or its label, in the text. |

<!-- @generated docs-api:vue/ghost-color-picker-trigger end -->

The themed trigger also takes `size` (`sm`, `md` or `lg`, default `md`) and
`block`, which fills the width of its container.

### `GhostColorPickerContent`

<!-- @generated docs-api:vue/ghost-color-picker-content begin -->

<!-- Source: packages/vue/manifests/ghost-color-picker-content.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop        | Type                                                                                                                                                                             | Default      | Description                                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `flip`      | `boolean \| GhostPopoverFlipOptions`                                                                                                                                             | `true`       | Moves the content to the other side when it would overflow. With `true`, it counts the last 8px before the edge as full. |
| `offset`    | `boolean \| GhostPopoverOffsetOptions`                                                                                                                                           | —            | Distance from the trigger, in pixels or as Floating UI offsets.                                                          |
| `placement` | `Placement` `'bottom' \| 'bottom-end' \| 'bottom-start' \| 'left' \| 'left-end' \| 'left-start' \| 'right' \| 'right-end' \| 'right-start' \| 'top' \| 'top-end' \| 'top-start'` | `"bottom"`   | Preferred placement relative to the trigger.                                                                             |
| `portal`    | `boolean`                                                                                                                                                                        | `true`       | Renders the content in `portalTo` instead of in place.                                                                   |
| `portalTo`  | `GhostPortalTarget`                                                                                                                                                              | —            | Where the open content is rendered. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.              |
| `shift`     | `boolean \| GhostPopoverShiftOptions`                                                                                                                                            | `true`       | Moves the content sideways to keep it in view. With `true`, it stays 8px away from the edge.                             |
| `strategy`  | `Strategy` `'absolute' \| 'fixed'`                                                                                                                                               | `"absolute"` | CSS positioning strategy.                                                                                                |

| Slot      | Slot props | Description                                   |
| --------- | ---------- | --------------------------------------------- |
| `default` | —          | GhostColorPickerPanel and anything around it. |

<!-- @generated docs-api:vue/ghost-color-picker-content end -->

<!-- @generated docs-api:themes/ghost-color-picker-content begin -->

<!-- Source: packages/themes/manifests/ghost-color-picker-content.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostColorPickerContent` API, which it forwards.

<!-- @generated docs-api:themes/ghost-color-picker-content end -->

### `GhostColorPickerPanel`

`GhostColorPickerPanel` takes no props.
