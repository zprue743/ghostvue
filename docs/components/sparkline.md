# GhostSparkline

`GhostSparkline` draws a trend at the size of a word: one line, no axes and no Tab
stop. Put it next to the number it explains, in a tile, a table cell or a sentence.
A text summary says the same to people who cannot see the line.

Import it from `@ghostvue/vue`. The full contract is the
[GhostSparkline specification](/specs/sparkline). The component is `experimental`.

<GhostExample id="sparkline/tiles" />

```vue
<GhostSparkline label="Platform closures" :values="[4, 5, null, 6]" />
```

A screen reader reads one image: "Platform closures: from 4 to 6, lowest 4, highest 6,
1 of 4 values missing."

## Sparkline or line chart? {#which-chart}

A sparkline shows which way a value has been heading. It has no hover and no exact
values, so put the current value next to it as text. When readers need to look up a
value, compare several series or open records, use a [line chart](./line-chart.md), or
link to one.

A sparkline inside a link or button is part of its name. If the text around it already
says the same, add `aria-hidden="true"`.

## Values {#values}

`values` is a plain list in order, evenly spaced. From the `points` and `values` of a
line chart, it is one line:

```ts
const values = points.map(
  (point) => series.values.find((v) => v.pointKey === point.key)?.value,
)
```

### Missing values {#missing-values}

`null` and `undefined` are missing values. The line has a gap there, also at the start
and the end, and the summary counts them. When the latest value is missing, the summary
says so. Never pass 0 for a week without data: that is a measurement.

A value with no measured value on either side is drawn as a dot. A value that is not a
finite number is treated as missing, and development builds warn
([GHOST257](../warnings.md#ghost257)). When nothing is measured, there is no line, the
name says "No data" and the root has `data-empty`.

## Compare several {#compare}

By default the scale runs from the smallest to the largest value and includes 0, so a
change of 1% does not look like a collapse. Each sparkline then fills its own box. To
compare them, give all of them the same `valueDomain`:

<GhostExample id="sparkline/table" />

A value outside the domain is drawn at the edge, and the summary still states it. A
domain that is not two finite, ascending numbers is ignored
([GHOST258](../warnings.md#ghost258)).

## Summary text {#summary}

`formatValue` or `locale` changes how values are written. `messages.summary` changes the
sentence. It gets the facts, already formatted:

```vue
<GhostSparkline
  label="Revenue"
  :values="revenue"
  :format-value="(value) => `$${value}k`"
  :messages="{
    summary: ({ label, first, last }) =>
      last ? `${label} went from ${first} to ${last}` : `${label}: no data`,
  }"
/>
```

The default sentence never says "up" or "down", because the component cannot know which
one is good.

## Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` don't need the CSS below. Import the recipe once, next to
the theme, and put the sparkline inside a theme scope: `.ghost-theme` on the app, or a
`.ghost-themed-scope` wrapper as in the examples on this page.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/sparkline.css'
```

The recipe is opt-in: neither `default.css` nor any import from `@ghostvue/themes` loads it.
Your own CSS always wins over it.

- **Color.** The line takes the first [chart color](../architecture/tokens.md#chart-colors) of
  the palette. Set `color` on the sparkline to change it: `inherit` gives it the color of the
  text around it.
- **Size.** The drawing is `6rem` by `1.5rem`, and sits in a line of text like a word. Set
  `--ghost-sparkline-width` and `--ghost-sparkline-height` on the sparkline or any ancestor
  to change it.

```css
/* As wide as its tile */
.tile {
  --ghost-sparkline-width: 100%;
  --ghost-sparkline-height: 2rem;
}
```

## Size and color {#styling}

The drawing is 96 by 24 pixels until your CSS sizes it. It stretches to any size, and
the line stays 2 pixels thick. It takes the text color around it:

```css
.trend {
  color: var(--ghost-chart-series-0);
}
.trend [data-part='drawing'] {
  block-size: 2rem;
  inline-size: 100%;
}
```

The line and its dots can reach a little past the box, so leave some space around it.

<!-- @generated docs-api:styling/ghost-sparkline begin -->

<!-- Source: styling in packages/vue/manifests/ghost-sparkline.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component        | Hook                              | Description                                                                                              |
| ---------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GhostSparkline` | `data-part="root"`                | The image, with the summary as its accessible name.                                                      |
| `GhostSparkline` | `data-part="drawing"`             | The svg, hidden from assistive technology. 96 by 24 pixels until CSS sizes it.                           |
| `GhostSparkline` | `data-part="line"`                | One path for each run of values without a gap.                                                           |
| `GhostSparkline` | `data-part="point"`               | A dot for a value with no measured value on either side.                                                 |
| `GhostSparkline` | `data-state="data-empty"`         | On the root: no value is measured, so nothing is drawn.                                                  |
| `GhostSparkline` | `data-ghost-sparkline` (presence) | Present on the root. The recipe starts at it.                                                            |
| `GhostSparkline` | `--ghost-sparkline-width`         | Set by your stylesheet, for the recipes/sparkline.css recipe: the width of the drawing. Default 6rem.    |
| `GhostSparkline` | `--ghost-sparkline-height`        | Set by your stylesheet, for the recipes/sparkline.css recipe: the height of the drawing. Default 1.5rem. |

<!-- @generated docs-api:styling/ghost-sparkline end -->

## Right to left and server rendering {#rtl-ssr}

The first value is on the left, or on the right when the page reads right to left.
Server markup cannot know the direction, so the line is mirrored right after mount. Pass
`dir` to have it right from the start.

There is no observer and no listener, so a table can hold hundreds.

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider,
and so does the direction until the sparkline mounts.

<!-- @generated docs-api:vue/ghost-sparkline begin -->

<!-- Source: packages/vue/manifests/ghost-sparkline.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                       | Default  | Description                                                                                                                                |
| ------------- | ------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `dir`         | `LineChartDirection` `'ltr' \| 'rtl'`      | —        | The first value is on the left, or on the right in `rtl`. When omitted, read from the computed `direction` once after mount.               |
| `formatValue` | `((value: number) => string)`              | —        | Text for the values in the summary. When omitted, `Intl.NumberFormat` with `locale`.                                                       |
| `label`       | `string`                                   | Required | What the trend shows. Starts the accessible name.                                                                                          |
| `locale`      | `string`                                   | —        | Locale of the default formatter.                                                                                                           |
| `messages`    | `Partial<GhostSparklineMessages>`          | —        | Text overrides, merged over the English defaults.                                                                                          |
| `valueDomain` | `readonly [number, number]`                | —        | Bottom and top of the drawing. When omitted, the smallest and largest value, extended to include 0. Pass it to compare several sparklines. |
| `values`      | `readonly (null \| number \| undefined)[]` | Required | The values in order, evenly spaced. `null` and `undefined` are missing values, which leave a gap in the line.                              |

<!-- @generated docs-api:vue/ghost-sparkline end -->
