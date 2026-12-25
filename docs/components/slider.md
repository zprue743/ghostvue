# GhostSlider

`GhostSlider` is a range input with WAI-ARIA slider semantics. It supports
single values and optional two-thumb intervals, native form participation
through hidden inputs, and horizontal or vertical orientation. Keyboard support
follows the APG Slider pattern (arrows, Page Up/Down, Home, End). Import it from
`@ghostvue/themes` for the track, fill and thumb recipes. To paint the parts
yourself, see [Advanced: headless composition](#advanced-headless-composition).

<GhostExample id="slider/audio-mixer" />

The mastering panel composes themed `GhostSlider` controls from
`@ghostvue/themes` inside `GhostCard`: a single-thumb gain, a two-thumb
passband `range`, and a `disabled` limiter, each with a live readout in its
unit.

## Value text and units {#value-text}

A slider's number means little without its unit. Show the value next to the
label, as the readouts above do, and pass `value-text` so assistive technology
hears the same thing: the master output thumb announces "72 percent" through
`aria-valuetext` instead of a bare 72. `value-text` applies to single-thumb
sliders only. In `range` mode, put the unit in the label instead, as the
passband does with "Passband frequency (Hz)".

## Filter by a range {#range-mode}

<GhostExample id="slider/price-filter" />

Enable `range` and bind `v-model` to a two-number tuple. Each thumb is its own
`role="slider"` named from the root label plus "minimum" or "maximum", and each
keeps the interval valid: the low thumb's `aria-valuemax` follows the high
thumb's value, so the thumbs never cross. Tab to a thumb and use the arrow keys
to move it one `step`, Page Up / Page Down for larger jumps, and Home / End to
go as far as the thumb can: End on the low thumb stops at the high thumb. `name` and `nameMax` submit both ends with a form.

The `v-model` type follows `range`: a single slider emits a `number`, so it
binds to a `ref<number>`, and a `range` slider emits a
`readonly [number, number]`. A `range` bound to a `boolean` expression emits
`GhostSliderValue`, the union of both. Type a template ref with
`GhostSliderExposed`.

## Vertical orientation {#themed-vertical}

The themed wrapper adds track, fill, and thumb recipes via `size` and `tone`.
Track and fill share `--ghost-track-thickness-*` (4 / 6 / 8px) and the thumb uses
`--ghost-track-thumb-*` (12 / 16 / 20px) at every density and theme. Transparent
hit areas grow the track and thumb to at least `--ghost-track-target` (24px)
without changing layout or the focus ring.

<GhostExample id="slider/vertical" />

With `orientation="vertical"`, Arrow Up increases the value and Arrow Down
decreases it.

## Width {#width}

Both sliders take their size from ordinary CSS on the root: a `class`, a media
query, or `style`. Neither needs `!important`.

- **Themed.** A horizontal slider fills a `GhostField` and is 12rem wide
  elsewhere, such as in a toolbar or a table cell, following the
  [form control width rule](../themes/default.md#form-control-widths). A
  vertical slider is 12rem tall and 2.5rem wide. Set `inline-size` (or
  `block-size` for a vertical slider) to choose another size, and `display:
none` to hide it.
- **Headless.** The root sets only `position: relative` and
  `contain: layout` inline. Its display is
  the browser default for a `div`, `block`, and its default size comes from
  empty content boxes: 2.5rem thick and 12rem long. Default-slot content, such
  as a visible label, starts at the top of the root and shares that box. So a horizontal slider fills
  a block container's width and is 12rem wide in a flex row or with
  `display: inline-block`; a vertical slider is 12rem tall and fills a block
  container's width with the rail centered. Set `inline-size` and
  `block-size` on the root to size it, and `display` to change or hide it:

```css
.film-scrubber {
  block-size: 1.5rem;
  inline-size: 20rem;
}

@media (max-width: 30rem) {
  .film-scrubber {
    display: none;
  }
}
```

The rail spans the root, and the thumbs follow it, whatever size you give it.

## Accessibility

Provide an accessible name on the root (`aria-label` or `aria-labelledby`).
In range mode, each thumb is its own slider with constrained min/max. Arrow keys
adjust the focused thumb; RTL flips horizontal arrows. See
[slider-spec.md](/specs/slider) for the full contract.

A disabled `fieldset` around a slider disables it too: the thumbs leave the tab
order and get `aria-disabled="true"`. Server markup shows them enabled until the
slider mounts, so also pass `disabled` when that first moment matters.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, the headless `GhostSlider` from
`@ghostvue/vue` positions the rail, range and thumbs but paints nothing. Each
example below carries the consumer CSS it needs, using system colors so it
works without a theme.

### Basic use

<GhostExample id="slider/basic" />

The example's short style block is a starting point to copy: it paints the
rail, range and thumb through their `data-part` hooks, rings the focused thumb,
and dims a thumb with `aria-disabled="true"`.

### Headless range {#headless-range}

<GhostExample id="slider/range" />

The [`slider/value-text`](/reference/vue/ghost-slider) example on the reference page shows
`value-text` on a headless single-thumb slider.

### Custom controls with `useGhostSlider` {#use-ghost-slider}

When the control should not look like a rail at all, build it on the
`useGhostSlider` composable from `@ghostvue/vue`. It returns the value and the
bindings `GhostSlider` renders, so you keep the stepping and slider semantics
and replace only the parts your design needs.

<GhostExample id="slider/photo-compare" />

- **Warmth slider: keeps every binding.** `rootProps`, `trackProps`,
  `rangeProps`, `thumbProps` and `inputProps` go on your own elements, which
  give it the same pointer, keyboard and form submission behavior as
  `GhostSlider`. The composable does not listen for form `reset`: inside a
  form, call the returned `applyFormReset()` from your own `reset` listener,
  as `GhostSlider` does.
- **Photo comparison: keeps** `rootProps` and each thumb's role, ARIA
  attributes, `tabindex`, `onKeydown` and position style, plus `dir`,
  `setThumbValue` and `focusThumb`.
- **Photo comparison: replaces** the track (the whole photo is the drag
  surface), the thumb's `onPointerdown` (set to `undefined`), and the range
  fill (a clip on the edited photo). It drops `inputProps`, since it submits
  nothing.
- **Keyboard.** Tab to the handle. Arrow Left / Arrow Right move one `step`,
  Page Up / Page Down move ten steps or a tenth of the range, whichever is
  larger, and Home / End jump to the ends. RTL flips the arrows.
- **Mouse and touch.** A mouse press anywhere on the photo moves the divider
  and drags it. The photo sets `touch-action: pan-y`, so a vertical swipe that
  starts on it still scrolls the page. A sideways swipe drags the divider, and
  a tap moves it to that point.

### Styling hooks

<!-- @generated docs-api:styling/ghost-slider begin -->

<!-- Source: styling in packages/vue/manifests/ghost-slider.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component     | Hook                                         | Description                                                                                                  |
| ------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `GhostSlider` | `data-part="root"`                           | Track container; native attributes fall through here.                                                        |
| `GhostSlider` | `data-part="rail"`                           | Positioned wrapper around the track, range, and thumbs.                                                      |
| `GhostSlider` | `data-part="track"`                          | Full axis span; pointer press moves the nearest thumb.                                                       |
| `GhostSlider` | `data-part="range"`                          | Selected interval or fill from min to the value. Ignores pointer events, so a press on it reaches the track. |
| `GhostSlider` | `data-part="thumb"`                          | role=slider handle, one per value. Carries aria-valuenow, and aria-disabled while the slider is disabled.    |
| `GhostSlider` | `data-orientation`: `horizontal`, `vertical` | Resolved orientation on the root. Always present.                                                            |
| `GhostSlider` | `data-thumb-index`: `0`, `1`                 | On each thumb: 0 for the only or lower thumb, 1 for the upper thumb in range mode. Always present.           |

<!-- @generated docs-api:styling/ghost-slider end -->

## API

Inside a [config provider](./config-provider.md), the direction follows the provider until
the component mounts and can read its own.

<!-- @generated docs-api:vue/ghost-slider begin -->

<!-- Source: packages/vue/manifests/ghost-slider.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                         | Default        | Description                                                                                                                                                                                                     |
| -------------- | ---------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultValue` | `GhostSliderValue`           | —              | Uncontrolled seed and form-reset baseline.                                                                                                                                                                      |
| `disabled`     | `boolean`                    | `false`        | Non-operable; hidden inputs not submitted.                                                                                                                                                                      |
| `form`         | `string`                     | —              | External form association.                                                                                                                                                                                      |
| `max`          | `number`                     | `100`          | Upper bound.                                                                                                                                                                                                    |
| `messages`     | `GhostSliderMessages`        | —              | Overridable range-thumb naming strings (`minimum`, `maximum`) and `aria-label` formatters (`formatMinimumLabel`, `formatMaximumLabel`).                                                                         |
| `min`          | `number`                     | `0`            | Lower bound.                                                                                                                                                                                                    |
| `modelValue`   | `GhostSliderValue`           | —              | Controlled value; tuple when `range` is true.                                                                                                                                                                   |
| `name`         | `string`                     | —              | Primary hidden field name.                                                                                                                                                                                      |
| `nameMax`      | `string`                     | —              | High thumb name when `range` is true.                                                                                                                                                                           |
| `orientation`  | `'horizontal' \| 'vertical'` | `"horizontal"` | Axis and keyboard mapping.                                                                                                                                                                                      |
| `range`        | `Range`                      | —              | Two-thumb interval mode. Defaults to `false`. Sets the `update:modelValue` payload: a `number` when omitted, a `readonly [number, number]` tuple when `true`, and `GhostSliderValue` when bound to a `boolean`. |
| `step`         | `number`                     | `1`            | Snap increment.                                                                                                                                                                                                 |
| `valueText`    | `string`                     | —              | `aria-valuetext` for single-thumb mode.                                                                                                                                                                         |

| Slot      | Slot props | Description                                                          |
| --------- | ---------- | -------------------------------------------------------------------- |
| `default` | —          | Optional inner content. Prefer aria-labelledby or an external label. |

<!-- @generated docs-api:vue/ghost-slider end -->

<!-- @generated docs-api:themes/ghost-slider begin -->

<!-- Source: packages/themes/manifests/ghost-slider.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostSlider` API, which it forwards:

| Prop   | Type                                | Default    | Description                                              |
| ------ | ----------------------------------- | ---------- | -------------------------------------------------------- |
| `tone` | `'accent' \| 'neutral' \| 'danger'` | `"accent"` | Semantic color intent for the range fill and thumb ring. |
| `size` | `'sm' \| 'md' \| 'lg'`              | `"md"`     | Track thickness and thumb diameter.                      |

<!-- @generated docs-api:themes/ghost-slider end -->

Native attributes (`id`, `class`, `aria-labelledby`, and listeners) fall
through to the root (`data-part="root"`). Thumbs expose `role="slider"` with
`aria-valuenow` / `aria-valuemin` / `aria-valuemax`.

### Template ref

`GhostSliderExposed` provides `element`, `value`, `focus()`, and `blur()`.
