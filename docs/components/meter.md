# GhostMeter

`GhostMeter` shows a measurement inside a known range, such as storage used,
seats taken or a battery level. It can also color the bar by how good the value
is, from thresholds you set. Import it from `@ghostvue/themes` for the default
look, or see [Advanced: headless composition](#advanced-headless-composition).

## Storage quota {#storage-quota}

<GhostExample id="meter/storage-quota" />

`low` and `high` split the range into three parts, and `optimum` says which part
is the good one. For a quota, set `low` and `high` to your two warning points
and `optimum` to `0`: less is better.

**Say the level in words.** Color must not be the only signal, and the component
doesn't know your word for it. The example puts "almost full" in the text beside
the bar and in `value-text`, which is what a screen reader announces.

## When a high value is good {#battery-levels}

<GhostExample id="meter/battery-levels" />

Set `optimum` to the top of the range when more is better.

| `optimum` is         | Good (`optimum`) | Borderline (`suboptimum`) | Bad (`critical`) |
| -------------------- | ---------------- | ------------------------- | ---------------- |
| below `low`          | up to `low`      | up to `high`              | above `high`     |
| above `high`         | from `high`      | from `low`                | below `low`      |
| from `low` to `high` | `low` to `high`  | everything else           | never            |

These are the rules of the native `<meter>`. A value exactly on a threshold gets
the better of its two levels. Without `low` and `high` there is no level, and
the bar has the accent color.

## Name and value text {#name}

Every meter needs a name. Point `aria-labelledby` at visible text, or pass
`aria-label`. Without one, the development build logs
[`GHOST210`](../warnings.md#ghost210).

The value text defaults to the rounded percentage. Pass `value-text` when a
number in its own unit reads better. A function gets the resolved numbers and
the level:

```vue
<GhostMeter
  aria-labelledby="seats"
  :value="seats"
  :max="50"
  :value-text="({ value, max }) => `${value} of ${max} seats`"
/>
```

The bar stops at the ends of the range, but the text gets the real number, so 52
of 50 can be said as such.

## Missing values {#missing-values}

A meter must have a value. When a reading can be missing, show your own text
instead of the meter, as the cellar sensor does above. If a value still arrives
as `NaN`, or `max` is not above `min`, the meter shows an empty track, hides it
from screen readers and logs [`GHOST211`](../warnings.md#ghost211). It does not
fall back to `0`, which would report a measurement nobody made.

## Meter, progress or slider {#which-one}

| You show                                             | Use                                                |
| ---------------------------------------------------- | -------------------------------------------------- |
| A measurement in a known range                       | `GhostMeter`                                       |
| A task that runs and will finish, or a loading state | [`GhostProgress`](./progress.md)                   |
| A value the user can change                          | [`GhostSlider`](./slider.md)                       |
| Several values, or a value over time                 | A chart, such as [`GhostBarChart`](./bar-chart.md) |

## Sizes {#themed-use}

The themed meter adds `size`, the thickness of the track, with the same steps as
`GhostProgress`. There is no `tone` prop: the level sets the color, so the color
and the numbers can't disagree.

<!-- @generated docs-api:themes/ghost-meter begin -->

<!-- Source: packages/themes/manifests/ghost-meter.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostMeter` API, which it forwards:

| Prop   | Type                   | Default | Description                                                        |
| ------ | ---------------------- | ------- | ------------------------------------------------------------------ |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Track thickness, as on GhostProgress. The default omits data-size. |

<!-- @generated docs-api:themes/ghost-meter end -->

Importing from `@ghostvue/themes` loads every style it needs. If you import it
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css` and `@ghostvue/themes/recipes/meter.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## Accessibility

- The root has `role="meter"` with `aria-valuemin`, `aria-valuemax`,
  `aria-valuenow` and `aria-valuetext`, as in the
  [APG Meter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/).
- It is not focusable and has no keys. Changes are not announced.
- Some screen readers announce a meter as a progress bar or read only its value
  text, so write a value text that makes sense on its own.
- Every fill has at least 3:1 contrast with the track in the four built-in
  themes, light and dark. In forced colors all levels look the same, which is
  another reason to say the level in text.

NVDA and VoiceOver checks have not been done yet. The server and the client
render the same markup.

See the [GhostMeter specification](/specs/meter) for the complete contract.

## Advanced: headless composition {#advanced-headless-composition}

`GhostMeter` from `@ghostvue/vue` has the same behavior and no styles. The fill
gets its width inline, so it needs only a background and a height.

<GhostExample id="meter/headless" />

### Composable {#composable}

<GhostExample id="meter/composable" />

`useGhostMeter` takes the same options as the props, as values, refs or getters.
Use it to draw another shape, or to get the level for text beside a
`GhostMeter`, as the storage quota does. It returns:

- `rootProps`: attributes for the element that is the meter. Add a name.
- `indicatorProps`: attributes for a fill inside it, if you have one.
- `context`: `value`, `min`, `max`, `percent` and `level`, or `null` when the
  input can't be measured.

### Styling hooks

<!-- @generated docs-api:styling/ghost-meter begin -->

<!-- Source: styling in packages/vue/manifests/ghost-meter.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component    | Hook                                              | Description                                                                                           |
| ------------ | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GhostMeter` | `data-part="root"`                                | The track and the element with role=meter. Consumer attributes land here.                             |
| `GhostMeter` | `data-part="indicator"`                           | The fill. Its inline-size is set inline, from the inline start.                                       |
| `GhostMeter` | `data-state="unknown"`                            | On the root when value, min or max cannot be used. The root then has no role, and the track is empty. |
| `GhostMeter` | `data-level`: `optimum`, `suboptimum`, `critical` | On the root: how good the value is. Absent when neither low nor high is set.                          |

<!-- @generated docs-api:styling/ghost-meter end -->

## API

<!-- @generated docs-api:vue/ghost-meter begin -->

<!-- Source: packages/vue/manifests/ghost-meter.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop        | Type                                                 | Default  | Description                                                                                                                                                                          |
| ----------- | ---------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `high`      | `number`                                             | —        | Values above it are in the high part of the range. Omitted, it is `max`.                                                                                                             |
| `low`       | `number`                                             | —        | Values below it are in the low part of the range. Omitted, it is `min`.                                                                                                              |
| `max`       | `number`                                             | `100`    | Upper end of the range. Must be above `min`.                                                                                                                                         |
| `min`       | `number`                                             | `0`      | Lower end of the range.                                                                                                                                                              |
| `optimum`   | `number`                                             | —        | The best value. It only decides which part is the good one. Omitted, it is the middle of the range.                                                                                  |
| `value`     | `number`                                             | Required | The measurement. The bar and `aria-valuenow` are clamped to the range; the text gets the real number. When it is not a finite number, the meter shows an empty track without a role. |
| `valueText` | `((context: GhostMeterContext) => string) \| string` | —        | `aria-valuetext`. A string replaces the default, the rounded percentage. A function gets the resolved numbers and the level.                                                         |

<!-- @generated docs-api:vue/ghost-meter end -->
