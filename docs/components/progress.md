# GhostProgress

`GhostProgress` is a determinate progress indicator with an indeterminate
fallback. Import it from `@ghostvue/themes` for the default track and fill. The
consumer owns `value`; the primitive does not start, cancel, or announce the
result of asynchronous work. For headless `progressbar` semantics with your own
styles, see [Advanced: headless composition](#advanced-headless-composition).

Use this when percent-complete is known. [`GhostSpinner`](./spinner.md) is the
compact status for work with no percent; [`GhostSkeleton`](./skeleton.md) is the
silent layout placeholder. [`GhostMeter`](./meter.md) shows a measurement, such
as storage used. The distinction is the contract, not a runtime dependency.

## Artifact upload queue

<GhostExample id="progress/upload-queue" />

An upload queue card built from `@ghostvue/themes` combines determinate percent
progress, custom `valueText` for shard counts, and an indeterminate bar when
the total is unknown.

## From unknown to known progress {#indeterminate-fallback}

<GhostExample id="progress/report-export" />

When the current value is unknown, omit `value` (or pass `null`). The bar keeps
`role="progressbar"` and `aria-valuemax` but drops `aria-valuenow` /
`aria-valuetext` and sets `data-state="indeterminate"`, and the themed recipe
sweeps the fill. As soon as the total is known, pass a number: the same bar
becomes determinate and fills to `value / max`. Press **Finish counting**, then
**Export next batch**, to walk the export from counting rows to done, and
**Start new export** to return to the unknown total. The bar itself is not a
live region, so the visible status line beside the file name carries
`role="status"` and announces each phase.

## Custom value text {#custom-value-text}

The default value text is the rounded percent of `max` (default `100`). Pass
`max` in the task's own unit and `valueText` when a count reads better than a
percent: the export bar sets `max` to the row total and announces "480 of 960
rows" instead of "50%". `valueText` is ignored while the bar is indeterminate,
so show the pending state in visible text, as "Counting rows…" does.

Pass `label` so the bar has an accessible name (`aria-label`). The root is a
`<div role="progressbar">`, and its contents cannot name it.

## Sizes and tones {#themed-use}

<GhostExample id="progress/themed" />

Importing `GhostProgress` from `@ghostvue/themes` loads every style it needs. If
you import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/progress.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

Visual props exist only on the themed wrapper:

<!-- @generated docs-api:themes/ghost-progress begin -->

<!-- Source: packages/themes/manifests/ghost-progress.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostProgress` API, which it forwards:

| Prop     | Type                                                          | Default    | Description                                                                                                                                                                                                                                                                                                                               |
| -------- | ------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tone`   | `'accent' \| 'neutral' \| 'danger' \| 'success' \| 'warning'` | `"accent"` | Semantic color intent. success and warning fill with the status tokens, as on GhostBadge; there is no info tone. With success or warning, also say the status in text (label, valueText, or visible copy linked with aria-describedby): color alone is not enough. The default omits data-tone so CSS can treat a missing hook as accent. |
| `size`   | `'sm' \| 'md' \| 'lg'`                                        | `"md"`     | Track thickness. The default omits data-size so CSS can treat a missing hook as md.                                                                                                                                                                                                                                                       |
| `active` | `boolean`                                                     | `false`    | Moves the fill while work continues between value updates. Visual only: the label, valueText, or visible copy still has to say what is happening. No effect while the bar is indeterminate or complete.                                                                                                                                   |

<!-- @generated docs-api:themes/ghost-progress end -->

Defaults omit `data-size` / `data-tone` so CSS can treat a missing hook as `md`
/ `accent`. Thickness uses `--ghost-track-thickness-sm` / `md` / `lg` (4 / 6 /
8px at every density and theme, so `sm` stays visible under compact Calm). Fill uses
`--ghost-action-*-bg` for `accent`, `neutral`, and `danger`, and
`--ghost-status-success-fg` / `--ghost-status-warning-fg` for the status tones.
The track is `--ghost-border-muted`, which keeps every tone's fill at 3:1 or more
against it in the bundled themes, light and dark.

### Status tones {#status-tones}

<GhostExample id="progress/status-tones" />

`tone` picks a color for the task's state. Choose the one that matches it:

- `success` for a task that is on track, such as a backup running cleanly.
- `warning` for one that is behind schedule or retrying.
- `danger` for one that failed.
- `accent` (the default) or `neutral` when the bar shows no state.

Do not use `accent` to mean success. It follows the brand color, so it turns
purple in Vibrant and is close to `neutral` in Mono. `success` and `warning`
use the same status tokens as [`GhostBadge`](./badge.md#themed-use), so a bar
and a status badge beside it match. There is no `info` tone.

Progress is for tasks that finish. Storage used against a quota, or any other
measurement, is not progress, and a status tone does not make it one. Use
[`GhostMeter`](./meter.md) for those.

**Say the status in text.** Color must not be the only cue, and the component
cannot add the words for you: an indeterminate bar has no value text, and a
determinate bar announces a percent. With `success` or `warning`, put the
status in at least one of these places:

- the accessible name: `label="Syncing files, retrying"`, or
  `aria-labelledby` pointing at visible text;
- `valueText` on a determinate bar: `value-text="40%, behind schedule"`;
- visible copy next to the bar, linked with `aria-describedby`.

`label="Syncing files"` with `tone="warning"` and nothing else is not enough:
a screen reader hears "Syncing files" and never learns the job is behind.
`label="Syncing files, retrying"` is.

### Motion while a step runs {#active-motion}

<GhostExample id="progress/active" />

With a value, the fill is still between updates, so a long step can look stuck.
Set `active` while work continues and a soft band crosses the fill. The value,
the width, and what a screen reader hears do not change. Press **Pause** to see
the motion stop, and **Finish step** until the release is done: a bar at `max`
stops by itself.

- Say what is happening in text. The example names the current step beside the
  bar and in `valueText`; movement alone does not.
- Clear `active` when the work pauses or fails, so a stopped task does not look
  busy.
- The band is inside the fill, so a bar at `0` shows no motion. Omit `value`
  until there is progress to report, and the bar sweeps instead.

Under `prefers-reduced-motion: reduce`, the band stays in place and pulses.
For the same effect without the theme, see
[Headless active motion](#headless-active-motion).

Across the bundled themes, a value update takes 120 ms and an indeterminate
sweep takes 700 ms. Under `prefers-reduced-motion: reduce`, the update takes
80 ms and the sweep becomes a full bar with a pulsing band, with the same 700 ms
period as `GhostSpinner`. The fill never fades, so it keeps at least 3:1 against
the track on every frame in every tone.

You can also import the stylesheet and wrap unstyled progress bars in
`.ghost-theme` when you want a region of headless components to pick up the
defaults. See the [default theme guide](../themes/default.md).

## Ring {#ring}

<GhostExample id="progress/ring" />

Import the opt-in stylesheet next to your theme and set `data-shape="ring"`:

```ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/progress-ring.css'
```

In 0.9.0 and earlier, import it after
`@ghostvue/themes/default.css`. Later versions take [any order](../themes/default.md#opt-in-recipe-order).

```vue
<GhostProgress
  v-slot="{ percent }"
  data-shape="ring"
  size="lg"
  :value="uploaded"
  :max="total"
  label="Uploading photos"
  :value-text="`${uploaded} of ${total} photos`"
>
  {{ percent === null ? '' : `${Math.round(percent)}%` }}
</GhostProgress>
```

It is the same component, so the role, the name and the value are those of the
bar. Without the stylesheet, the attribute does nothing and the bar is shown.

- **Size.** `size` sets the diameter, 32px, 48px or 72px, and the thickness of the
  bar. `--ghost-progress-ring-size` sets another diameter.
- **Text in the middle.** The default slot gets `percent`, `value` and `max`, and
  `percent` and `value` are `null` while the value is unknown. The text is hidden
  from assistive technology, which reads `valueText`, so say the same in both. It
  needs `size="md"` or `lg` to be readable. A bar is too thin for the slot: put its
  text beside it.
- **Unknown value.** A quarter of the ring turns. Under
  `prefers-reduced-motion: reduce`, the ring is full and pulses.
- **Direction.** The ring starts at the top and fills clockwise, also in
  right-to-left pages.
- `tone` works as on the bar. `active` has no effect.

To draw a shape of your own, read `--ghost-progress-value` on the root. It is the
share of the range from `0` to `1`, and it is absent while the value is unknown.

## Progress vs Spinner vs Skeleton

| Need                                     | Primitive       |
| ---------------------------------------- | --------------- |
| Known percent-complete of a task         | `GhostProgress` |
| Compact pending status, duration unknown | `GhostSpinner`  |
| Unready layout that must not speak       | `GhostSkeleton` |

Do not put `aria-busy` on the progressbar itself. Busy belongs on the
surrounding region when the workflow should announce.

## Accessibility and environment behavior

Assistive technology encounters a named `progressbar`. Determinate instances
expose `aria-valuemin="0"`, `aria-valuemax`, `aria-valuenow`, and
`aria-valuetext`. Indeterminate instances omit now/text because the value is
unknown. The component is not a live region and does not announce every tick.

The bar is not focusable and adds no keyboard handling. Native `<progress>` is
not used: it is a replaced element and cannot host `data-part="indicator"` or a
tokenized reduced-motion recipe. See the spec for the full justification.

SSR markup is deterministic from props. Reduced motion is a CSS media query,
not a client-only JavaScript branch.

See the [GhostProgress specification](/specs/progress) for the complete
behavior and compatibility contract.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, the headless `GhostProgress`
from `@ghostvue/vue` renders the same `progressbar` with no styles. Each
example below carries the consumer CSS it needs, using system colors so it
works without a theme.

### Basic use

<GhostExample id="progress/basic" />

`value` and `max` set `aria-valuenow` / `aria-valuemax`, and the default value
text is the rounded percent.

### Composable

<GhostExample id="progress/composable" />

`useGhostProgress` returns `rootProps` and `indicatorProps` for elements you
already render.

### Headless indeterminate {#headless-indeterminate}

<GhostExample id="progress/indeterminate" />

The headless bar ships no animation, so the sample brings its own. Copy its
CSS: the fill sweeps from start to end in both writing directions, and under
`prefers-reduced-motion: reduce` it fills the track and fades in place.

### Headless active motion {#headless-active-motion}

`active` belongs to the themed wrapper. On a headless bar, set an attribute of
your own while work continues, and animate inside the fill:

```vue
<GhostProgress
  label="Building images"
  :value="40"
  :data-active="isRunning ? '' : undefined"
/>
```

```css
.ghost-progress[data-active] [data-part='indicator'] {
  overflow: hidden;
}

.ghost-progress[data-active] [data-part='indicator']::after {
  animation: progress-active 1.4s ease-in-out infinite;
  background: linear-gradient(90deg, transparent, Canvas, transparent);
  block-size: 100%;
  content: '';
  display: block;
  inline-size: 40%;
  opacity: 0.6;
}

@keyframes progress-active {
  from {
    margin-inline-start: -40%;
  }

  to {
    margin-inline-start: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ghost-progress[data-active] [data-part='indicator']::after {
    animation: progress-active-pulse 1.4s ease-in-out infinite;
    inline-size: 100%;
    opacity: 0;
  }
}

@keyframes progress-active-pulse {
  50% {
    opacity: 0.4;
  }
}
```

In a scoped style block, wrap the indicator selector in `:deep()`, as the
examples on this page do. Remove the attribute when the bar is complete; only
the themed wrapper does that for you.

### Headless value text {#headless-value-text}

<GhostExample id="progress/value-text" />

### Styling

The unstyled component renders a root with class `ghost-progress` and
`data-part="root"`, plus an indicator with `data-part="indicator"`. Determinate
fill size is the indicator's inline `inline-size` percentage.
`data-state="indeterminate"` is present only while the value is unknown.

```css
.ghost-progress[data-state='indeterminate'] [data-part='indicator'] {
  /* Applies only to the unknown-value fallback. */
}
```

The themed wrapper's `.ghost-themed-scope` span is `display: contents` and is
not a layout surface. Do not target internal wrapper nesting. There is no `pt`
passthrough object.

<!-- @generated docs-api:styling/ghost-progress begin -->

<!-- Source: styling in packages/vue/manifests/ghost-progress.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                         | Description                                                                                                                   |
| --------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `GhostProgress` | `data-part="root"`           | The progressbar div. data-state=indeterminate is present only while the value is unknown.                                     |
| `GhostProgress` | `data-part="indicator"`      | The fill. Determinate width is an inline inline-size percentage so headless consumers get a functional bar without the theme. |
| `GhostProgress` | `data-part="value"`          | The span around the default slot. Rendered only when the slot is used; always aria-hidden.                                    |
| `GhostProgress` | `data-state="indeterminate"` | Value is omitted, null, or non-finite. aria-valuenow and aria-valuetext are omitted.                                          |
| `GhostProgress` | `--ghost-progress-value`     | Set on the root by the component: the share of the range, from 0 to 1. Absent while the value is unknown.                     |

<!-- @generated docs-api:styling/ghost-progress end -->

## API

<!-- @generated docs-api:vue/ghost-progress begin -->

<!-- Source: packages/vue/manifests/ghost-progress.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop        | Type             | Default | Description                                                                                                                                                                   |
| ----------- | ---------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`     | `string`         | —       | Accessible name applied as aria-label. role=progressbar is nameFrom author; contents are presentational and cannot name the widget.                                           |
| `max`       | `number`         | `100`   | Exclusive upper bound of the range. Defaults to 100 (ARIA progressbar valuemax), not HTML progress's 1. Invalid values fall back to 100.                                      |
| `value`     | `null \| number` | —       | Current progress in the same unit as max. Omit or pass null for the indeterminate fallback. Non-finite numbers are treated as unknown. Finite values are clamped to [0, max]. |
| `valueText` | `string`         | —       | Accessible value text (aria-valuetext) for determinate instances. When omitted, the default is the rounded percent. Ignored while indeterminate.                              |

| Slot      | Slot props                                                        | Description                                                                                                                                                                                                       |
| --------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` | `max: number`, `percent: null \| number`, `value: null \| number` | Text for shapes with room for it, such as a ring. Rendered in data-part=value only when used, and hidden from assistive technology, which reads valueText. percent and value are null while the value is unknown. |

<!-- @generated docs-api:vue/ghost-progress end -->

Native attributes and listeners fall through to the progressbar root. There is
no v-model and no exposed ref. The fill is `data-part="indicator"`, not a Vue
slot. The default slot is for [shapes with room for text](#ring).
