# GhostRating

`GhostRating` collects a score on a short scale, usually one to five stars, or
shows a score that already exists. Import it from `@ghostvue/themes` for the
stars and sizes.

## Collect a score {#themed-use}

<GhostExample id="rating/feedback" />

```vue
<span id="support-rating">How was our support?</span>
<GhostRating v-model="score" name="score" aria-labelledby="support-rating" />
```

`score` is a whole number, or `null` while there is no score. Name the group with
`aria-labelledby` or `aria-label`. A `<label for>` cannot point at it, because
the control is a group of radios. In a [GhostField](./field.md), pass the id of
the field's label as `aria-labelledby`.

The radios are native, so the form submits the score under `name`, `required`
blocks an empty one, and a reset returns to `defaultValue`. Without a score the
form submits nothing for this field.

## Let people clear it {#clearable}

<GhostExample id="rating/clearable" />

Radios cannot be unchecked, so by default a score can be changed but not taken
back. With `clearable`, choosing the same star again or pressing `Delete` or
`Backspace` sets `null`. Tell people about it, as the hint in this example does.

## Show an average {#show-an-average}

<GhostExample id="rating/average" />

With `readonly`, the rating becomes one image, such as "Average rating, 3.5 out
of 5", and a fraction fills part of a star. It is not a Tab stop. The score still
submits when you set `name`.

Only a read-only rating shows fractions. In an editable one, 3.5 would light
stars that the form does not submit, so it shows no score, and development
builds log [GHOST193](../warnings.md#ghost193). To show an average and also
collect a vote, use two ratings.

When a rating turns read-only right after a vote, keyboard focus stays on it.

## Your own mark {#custom-mark}

<GhostExample id="rating/custom-mark" />

The `item` slot replaces the star. It receives the step as `value`, `fill` from 0
to 1, and `preview` while a pointer hovers. Make filled and empty marks differ in
shape or outline, not only in color. The slot is hidden from screen readers, so
put the meaning of each step in `messages.valueLabel`.

## Number of steps {#number-of-steps}

`max` is a whole number from 1 to 10. For any other value the rating uses 5, and
development builds log [GHOST192](../warnings.md#ghost192).

## Translate it {#translate}

```vue
<GhostRating
  :messages="{
    valueLabel: (value, max) => t('rating.value', { value: n(value), max }),
    empty: t('rating.empty'),
  }"
/>
```

`valueLabel` names each radio and the read-only image. The default text prints at
most one decimal and does not format digits for the locale.

## Keyboard and screen readers {#keyboard-and-screen-readers}

| Key                        | Result                                                                      |
| -------------------------- | --------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab`        | Enters and leaves the group, which is one stop                              |
| `ArrowDown` / `ArrowUp`    | Chooses the next or previous step, and wraps                                |
| `ArrowRight` / `ArrowLeft` | The same. Right to left, Chrome and Firefox mirror them and Safari does not |
| `Space`                    | Chooses the focused step. With `clearable`, clears the chosen one           |
| `Delete` / `Backspace`     | With `clearable`, clears the score                                          |

- Each step is a radio named "3 out of 5". Hovering changes only the picture.
- On touch screens each star has a target of at least 44 by 44 pixels.

NVDA with Firefox, and VoiceOver on macOS and iOS, have not been checked by hand
yet. See the [GhostRating specification](/specs/rating) for the full contract.

## When not to use it

- **For steps with their own meaning**, such as a row of faces. Use
  [GhostRadioCard](./choice-card.md), which gives each choice visible text.
- **For a range of values**, such as a volume. Use [GhostSlider](./slider.md).

## Advanced: headless use {#advanced-headless-use}

<GhostExample id="rating/headless" />

`GhostRating` from `@ghostvue/vue` renders the native radios and an empty
`indicator` for each step. Draw the mark in the `item` slot, or in CSS from
`--ghost-rating-fill`, which every item sets from 0 to 1.

## Styling hooks

<!-- @generated docs-api:styling/ghost-rating begin -->

<!-- Source: styling in packages/vue/manifests/ghost-rating.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component     | Hook                      | Description                                                                              |
| ------------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| `GhostRating` | `data-part="root"`        | The radiogroup, or the image when read-only.                                             |
| `GhostRating` | `data-part="item"`        | One step: a label around its radio, or a span when read-only.                            |
| `GhostRating` | `data-part="control"`     | The native radio. Absent when read-only.                                                 |
| `GhostRating` | `data-part="indicator"`   | aria-hidden wrapper around the item slot. The theme draws a star in it when it is empty. |
| `GhostRating` | `data-state="disabled"`   | The rating is disabled. Wins over readonly.                                              |
| `GhostRating` | `data-state="readonly"`   | The rating is one image.                                                                 |
| `GhostRating` | `data-state="invalid"`    | The invalid prop is set.                                                                 |
| `GhostRating` | `data-preview` (presence) | On the root while a hovering pointer previews a step.                                    |
| `GhostRating` | `--ghost-rating-fill`     | Set on each item: how much of its mark is filled, from 0 to 1.                           |

<!-- @generated docs-api:styling/ghost-rating end -->

## API

<!-- @generated docs-api:vue/ghost-rating begin -->

<!-- Source: packages/vue/manifests/ghost-rating.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                           | Default | Description                                                             |
| -------------- | ------------------------------ | ------- | ----------------------------------------------------------------------- |
| `clearable`    | `boolean`                      | `false` | Lets the user return to `null` by choosing the checked step again.      |
| `defaultValue` | `null \| number`               | `null`  | Initial uncontrolled score and form reset baseline. Captured at setup.  |
| `disabled`     | `boolean`                      | `false` | Disables every radio. The score is not submitted.                       |
| `form`         | `string`                       | —       | Id of an external form.                                                 |
| `invalid`      | `boolean`                      | `false` | Marks the group as invalid for assistive technology and themes.         |
| `max`          | `number`                       | `5`     | Number of steps, an integer from 1 to 10.                               |
| `messages`     | `Partial<GhostRatingMessages>` | —       | Text overrides.                                                         |
| `modelValue`   | `null \| number`               | —       | Controlled score. `undefined` is uncontrolled; `null` is not rated.     |
| `name`         | `string`                       | —       | Form field name.                                                        |
| `readonly`     | `boolean`                      | `false` | Shows the score as one image, fractions included, and still submits it. |
| `required`     | `boolean`                      | `false` | Requires a score before the form submits.                               |

| Slot   | Slot props                                          | Description                                                     |
| ------ | --------------------------------------------------- | --------------------------------------------------------------- |
| `item` | `fill: number`, `preview: boolean`, `value: number` | The visible mark of one step. Hidden from assistive technology. |

<!-- @generated docs-api:vue/ghost-rating end -->

<!-- @generated docs-api:themes/ghost-rating begin -->

<!-- Source: packages/themes/manifests/ghost-rating.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostRating` API, which it forwards:

| Prop   | Type                   | Default | Description                                                    |
| ------ | ---------------------- | ------- | -------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Size of the marks. Every step is at least 24 by 24 CSS pixels. |

<!-- @generated docs-api:themes/ghost-rating end -->
