---
schemaVersion: 1.0.0
component: GhostColorPicker
components:
  - GhostColorPicker
  - GhostColorPickerTrigger
  - GhostColorPickerContent
  - GhostColorPickerPanel
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting the choices listed under "Open architectural questions", after an independent review whose recommended changes were applied. The approved text merged in PR #1088: https://github.com/zprue743/ghostvue/pull/1088. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/themes/manifests/ghost-color-picker-trigger.manifest.json
  - packages/themes/manifests/ghost-color-picker.manifest.json
  - packages/themes/manifests/ghost-color-picker-content.manifest.json
  - packages/vue/manifests/ghost-color-picker-content.manifest.json
  - packages/vue/manifests/ghost-color-picker-panel.manifest.json
  - packages/vue/manifests/ghost-color-picker-trigger.manifest.json
  - packages/vue/manifests/ghost-color-picker.manifest.json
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

# GhostColorPicker specification

**Status:** Approved for 0.9.0 on 2026-12-25 and implemented. The manual
screen reader checks are open.

**Related:** [GhostSlider](/specs/slider), [GhostPopover](/specs/popover),
[GhostRadioGroup](/specs/radio-group) and [GhostInput](/specs/input).

## Purpose and user problems

`GhostColorPicker` sets one color, for a brand color, a label or a chart series.
A person can choose a prepared swatch, adjust the color by eye, or type an exact
hex value. All three work on the same model.

The native `<input type="color">` opens a different dialog in every browser and
operating system, offers no named swatches, and does not support transparency
everywhere. It stays the right choice when none of that matters, and the
documentation says so.

## Non-goals

- Color formats other than hex in the model or the text field, and wide-gamut
  colors.
- Gradients, palettes that the user edits, recent colors and an eyedropper.
- Contrast checks and theme generation. `defineTheme` covers themes.
- Undo of a whole session. The application can store the value from before the
  picker opened.

## Public API

### Parts and exports

- `GhostColorPicker`: root. Owns the value, the open state and the form field.
  It renders no element of its own.
- `GhostColorPickerTrigger`: the closed field, which shows the current color and
  its value.
- `GhostColorPickerContent`: a popover around the panel.
- `GhostColorPickerPanel`: the controls. Place it in the content, or directly in
  the root for a picker that is always visible.
- Types for props, exposed refs, messages and `GhostColorPickerSwatch`.

Both packages export the same names.

```vue
<GhostColorPicker v-model="brand" :swatches="swatches" name="brand">
  <GhostColorPickerTrigger aria-labelledby="brand-label" />
  <GhostColorPickerContent>
    <GhostColorPickerPanel />
  </GhostColorPickerContent>
</GhostColorPicker>
```

### Props and configuration

#### `GhostColorPicker` (root)

| Prop            | Type                                | Default | Contract                                                                                                            |
| --------------- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| `modelValue`    | `string \| null`                    | omitted | Controlled hex color. `undefined` is uncontrolled; `null` is no color.                                              |
| `defaultValue`  | `string \| null`                    | `null`  | Initial uncontrolled value and form reset baseline. Captured at setup.                                              |
| `open`          | `boolean`                           | omitted | Controlled open state of the content (`v-model:open`).                                                              |
| `defaultOpen`   | `boolean`                           | `false` | Initial open state.                                                                                                 |
| `swatches`      | `readonly GhostColorPickerSwatch[]` | `[]`    | Prepared colors, each `{ value: string, label: string }`. The label is required, because a color alone has no name. |
| `alpha`         | `boolean`                           | `false` | Adds an opacity slider and eight-digit values.                                                                      |
| `disabled`      | `boolean`                           | `false` | Disables every part. Not submitted.                                                                                 |
| `required`      | `boolean`                           | `false` | Native validation through the form mirror. Needs `name`.                                                            |
| `invalid`       | `boolean`                           | `false` | `aria-invalid` on the trigger and the hex field.                                                                    |
| `name` / `form` | `string`                            | omitted | Form field name and external form id.                                                                               |
| `messages`      | `Partial<GhostColorPickerMessages>` | English | Text overrides.                                                                                                     |

#### Other parts

`GhostColorPickerTrigger` takes `as` (default `button`) and `disabled`, as
`GhostPopoverTrigger` does. `GhostColorPickerContent` takes the positioning and portal
props of [GhostPopoverContent](/specs/popover#ghostpopovercontent). With the theme,
`offset` defaults to `6` and `placement` to `bottom-start`; see [Popup
position](../standards/public-api.md#convention-popup-position).
`GhostColorPickerPanel` has no props. The themed trigger adds `size`
(`'sm' | 'md' | 'lg'`, default `md`) and `block` (default `false`).

```ts
interface GhostColorPickerMessages {
  empty: string // "No color"
  hue: string // "Hue"
  saturation: string // "Saturation"
  brightness: string // "Brightness"
  opacity: string // "Opacity"
  hex: string // "Hex color"
  swatches: string // "Swatches"
  invalid: string // "Enter a hex color, such as #1d4ed8."
  required: string // "Choose a color."
}
```

### v-model contracts

- Every emitted color is lowercase `#rrggbb`, or `#rrggbbaa` when `alpha` is
  true, also when it is fully opaque. The same color therefore always has the
  same text.
- Accepted input, from the model, a swatch or the text field, is 3, 4, 6 or 8
  hex digits in any case. The text field also accepts a missing `#` and
  surrounding spaces.
- A supplied value is never rewritten or emitted back. `#FFF` from the parent
  shows as white and stays `#FFF` until the user changes the color.
- With `alpha` false, a supplied alpha is shown, and the next change emits an
  opaque color.
- A model value that is not hex shows as no color, logs a development warning
  and is kept until the user changes it.
- `update:modelValue` fires when the resulting color differs from the current
  one. Sliders and the area emit while they move, as `GhostSlider` does, so a
  preview can follow. An application that saves on each change debounces its
  save.

### Events, callbacks, slots, and exposed methods

- `update:modelValue(value: string | null)` and `update:open(open: boolean)`.
- Default slot of the trigger with
  `{ value: string | null, label: string | undefined }`, where `label` is the
  label of the matching swatch. The default content is a decorative
  `GhostColorSwatch` and the label, the hex value or `messages.empty`.
- Exposed: the root gives `focus()` (the trigger, or the first panel control
  when there is no trigger). The trigger, content and panel give `element`.

## State model

The picker keeps working channels (hue, saturation, brightness, opacity) next to
the hex model. They are needed because hex loses information: black has no hue.

- While the model equals the last emitted color, the channels are kept. Moving
  brightness to 0 and back returns to the same hue and saturation.
- A different color from outside sets the channels again. For gray and black the
  previous hue is kept.
- Moving a channel that does not change the color, such as hue on white, moves
  the slider and emits nothing.
- If a controlled parent has not taken an emitted color after the next render,
  the channels, the text and the checked swatch return to the parent's color.
- With `null`, the sliders start at hue 0, saturation 100 and brightness 100,
  and nothing is emitted until the first change.

### Text entry

The hex field holds a draft. `Enter` or leaving the field commits a valid draft,
and an empty draft commits `null`. For an invalid draft, `Enter` keeps the text
and shows `messages.invalid`, and leaving the field restores the current color.
An invalid draft never emits. While there is a draft, changes from other
controls or the parent update the model and replace the draft.

### Cancellation

| Situation                                              | Result                                                                    |
| ------------------------------------------------------ | ------------------------------------------------------------------------- |
| `Escape` in the hex field with a changed draft         | Restores the current color text. The popover stays open.                  |
| `Escape` during a drag on the area, or `pointercancel` | Returns to the color from the start of the drag, with one emit if needed. |
| `Escape` anywhere else in the content                  | Closes the popover. The current color stays.                              |
| Press outside                                          | Commits a valid draft, as leaving the field does, then closes.            |

Closing does not undo changes, as in `GhostDatePicker` and `GhostPopover`.

### Loading, empty, disabled, read-only, and error states

`null` is the empty state. Disabled wins over all others. There is no read-only
mode: show a `GhostColorSwatch` with its value. A supplied value, swatch or
draft can be invalid as described above.

### Async behavior

None.

## Consumer data

`swatches` is read and never changed. A swatch with an invalid color is left out
with a development warning. When two swatches have the same color, both render
and only the first is marked as chosen. Keys combine color and position.

## Accessibility contract

### Semantics and relationships

- **Trigger:** a native button with `role="combobox"`, as `GhostSelectTrigger`
  has, with `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`, and
  `aria-required` and `aria-invalid` when they apply. The consumer or
  `GhostField` supplies the name, and the color text is the combobox value, so a
  label never hides the color.
- **Content:** a non-modal `role="dialog"` with the trigger's label: its
  `aria-label`, its `aria-labelledby`, or the `GhostField` label. It does not
  refer to the trigger itself, whose text is the color. With a plain
  `<label for>` the consumer names the content with `aria-label`.
- **Panel:** `role="group"`. In an inline picker the consumer names it with
  `aria-label` or `aria-labelledby`.
- **Channel sliders:** one `GhostSlider` each for hue (0 to 359), saturation and
  brightness (0 to 100), and opacity when `alpha` is true, with a value text
  such as "221°" or "84%".
- **Area:** a square for saturation and brightness that works with a pointer. It
  is `aria-hidden` and not focusable, because a two-dimensional slider has no
  ARIA role. The sliders do everything the area does, one dimension at a time.
- **Swatches:** a group of native radios named `messages.swatches`, each named
  by its label. The radio that matches the current color is checked. None is
  checked for another color.
- **Hex field:** a labelled native text input. Its error is linked with
  `aria-describedby` and announced politely.

### Keyboard interaction

| Focus     | Key                               | Result                                                                       |
| --------- | --------------------------------- | ---------------------------------------------------------------------------- |
| Trigger   | `Enter` / `Space`                 | Opens or closes the content.                                                 |
| Trigger   | `ArrowDown` / `ArrowUp`           | Opens the content.                                                           |
| Slider    | [GhostSlider keys](/specs/slider) | Changes one channel. Arrows follow the text direction.                       |
| Swatches  | Arrow keys                        | Move to the next or previous swatch and choose it (native radios).           |
| Swatches  | `Space`                           | Chooses the focused swatch.                                                  |
| Hex field | `Enter`                           | Commits the draft. Always prevented, so it never submits an owning form.     |
| Hex field | `Escape`                          | See [Cancellation](#cancellation).                                           |
| Content   | `Escape`                          | Closes and returns focus to the trigger.                                     |
| Content   | `Tab` / `Shift+Tab`               | Moves through swatches, sliders and the hex field, with the popover's order. |

### Focus behavior

Opening focuses the checked swatch, else the first swatch, else the hue slider.
On touch this avoids opening the on-screen keyboard. Closing with `Escape` or
the trigger returns focus to the trigger, and a press on another control keeps
focus there. Choosing a swatch does not close the content, because people
compare colors.

### Assistive technology expectations

A slider reads its channel and value, not a color name, since the component does
not invent names. The trigger reads the swatch label when the color matches one.

## Rendering and customization

Classes `ghost-color-picker-trigger`, `ghost-color-picker-content` and
`ghost-color-picker-panel`. Parts `trigger`, `swatch`, `value`, `content`,
`panel`, `area`, `area-thumb`, `hue`, `saturation`, `brightness`, `opacity`,
`swatches`, `swatch-option`, `hex` and `error`. The panel sets
`--ghost-color-picker-hue` and `--ghost-color-picker-color` for the recipe's
gradients.

The themed recipe draws a checkerboard behind transparent colors, a two-tone
ring around thumbs so that they are visible on any color, and a checked mark on
a swatch that does not rely on color. In forced-colors mode the area, slider
rails and swatches keep their colors and their borders use system colors.

## Environment behavior

### SSR and hydration

Hex parsing and conversion are pure functions, so server and client render the
same sliders, value text and checked swatch. Closed content is not rendered.

### Mobile and touch

The area captures the pointer and sets `touch-action: none` on itself only, so
the page scrolls everywhere else. Swatches and thumbs meet the control target
size with a coarse pointer. The panel fits a 320-pixel-wide screen.

## Performance

Conversions are constant time. The area measures itself at the start of a drag
and when it changes size. A closed picker has no document listeners except form
reset.

## Composition

Uses the `GhostPopover` primitives, `GhostSlider`, `GhostInput`,
`GhostColorSwatch` and native radios with the `GhostRadioGroup` rules. The form
mirror, required validation and focus on an invalid submit follow
[GhostSelect](/specs/select) with a single value: an empty color submits an
empty string. An inline picker moves focus to its first control when validation
fails. The sliders, swatch radios and hex field inside the panel have no form
owner. In an inline picker they therefore submit nothing of their own, and a
form reset does not reach them. The root alone follows the
[GhostInput policy](/specs/input#v-model-contracts): it discards a draft and
emits at most once.

## Test plan

| Guarantee                                            | A violation looks like                                                            | Evidence                                                   |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Swatch, slider and text give the same output format. | Choosing `#FFF` emits `#FFF` and typing `fff` emits `#ffffff`.                    | Browser: all three routes to one color, `FormData`         |
| Everything works without the area.                   | A keyboard user cannot change saturation.                                         | Browser: complete keyboard path                            |
| Invalid text never reaches the model.                | Typing `#12` emits, or clears the color on blur.                                  | Browser: `Enter`, blur, `Escape`                           |
| Hue survives black and gray.                         | Brightness to 0 and back turns blue into red.                                     | Vue                                                        |
| A supplied value is not rewritten.                   | Mounting with `#FFF` emits `#ffffff`.                                             | Vue                                                        |
| Cancelled drags restore the color.                   | `Escape` during a drag keeps the last color or closes the popover.                | Browser: mouse and touch                                   |
| One form entry and one reset.                        | An inline picker submits a generated radio name, or a reset emits several colors. | Browser: `FormData` and emits, inline and popup            |
| A refused color is undone everywhere.                | The brightness slider stays at 10 while the trigger shows the old color.          | Vue                                                        |
| Label and color are both spoken.                     | In a `GhostField`, the trigger reads only "Brand color".                          | Browser: name and value of the trigger, name of the dialog |
| Focus returns to the trigger.                        | Focus falls to `body` after `Escape`.                                             | Browser: `toBeFocused()`, also inside a dialog             |

Also cover changes from the parent during a draft and a drag, duplicate and
invalid swatches, RTL sliders and area, axe with the content open and closed and
inline, forced colors, hydration and type fixtures. Review NVDA with Firefox,
VoiceOver with Safari and VoiceOver on iOS before `stable`.

## Documentation plan

`docs/components/color-picker.md` with a brand color form, an inline picker,
opacity, a debounced save and a comparison with the native input.

## Compatibility and release impact

Additive minor Changesets for both packages. Slider, popover and swatch
contracts do not change.

## Open architectural questions

None blocking. The approval of 2026-12-25 covers these choices:

1. Hex only, in and out, always lowercase and full length.
2. The square area is for pointers. Keyboard and screen reader users get one
   slider per channel.
3. Changes apply immediately, and closing does not undo them.
