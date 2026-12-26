---
schemaVersion: 1.0.0
component: GhostMeter
components:
  - GhostMeter
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting its decisions as written, after an independent review whose changes were applied. The specification was merged in PR #1086: https://github.com/zprue743/ghostvue/pull/1086. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-meter.manifest.json
  - packages/themes/manifests/ghost-meter.manifest.json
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

# GhostMeter specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` by zprue743 on 2026-12-25, with the
> [decisions](#meter-decisions) as written. Design approval only.

## Purpose and user problems

`GhostMeter` shows a measurement inside a known range: storage used, seats
taken, a password's strength, a battery. It can also say whether the value is
good, borderline or bad, from thresholds the app sets.

It is not progress. The [progress spec](/specs/progress) keeps quotas and other
measurements out of `GhostProgress`, because a `progressbar` tells assistive
technology that a task is running and will finish. Today an app that wants a
storage bar has to use the wrong role or draw its own.

## Non-goals

- **Task progress**, an unknown or loading value, and motion between updates.
  Those are `GhostProgress`.
- **Input.** The user cannot change the value. That is `GhostSlider`.
- **Several values in one bar**, a target marker, or tick labels. Those belong
  to charts.
- **Circular and vertical forms.**
- **Deciding what the value means.** The component compares numbers. The app
  says "almost full".

## Public API

Exports from `@ghostvue/vue`: `GhostMeter`, `useGhostMeter`. Themed export from
`@ghostvue/themes`: `GhostMeter`. Types: `GhostMeterProps`, `GhostMeterLevel`,
`GhostMeterContext`, `UseGhostMeterOptions`, `UseGhostMeterReturn`.

```vue
<p id="storage">Storage</p>
<GhostMeter
  aria-labelledby="storage"
  :value="used"
  :max="50"
  :low="35"
  :high="45"
  :optimum="0"
  :value-text="
    ({ value, level }) =>
      `${value} of 50 GB${level === 'critical' ? ', almost full' : ''}`
  "
/>
<p>{{ used }} of 50 GB used<template v-if="used > 45">, almost full</template></p>
```

### Props and configuration

| Prop        | Type                                                 | Default            | Contract                                                                                                 |
| ----------- | ---------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| `value`     | `number`                                             | required           | The measurement. The bar and `aria-valuenow` are clamped to `[min, max]`; the text gets the real number. |
| `min`       | `number`                                             | `0`                | Lower end of the range.                                                                                  |
| `max`       | `number`                                             | `100`              | Upper end of the range. Must be above `min`.                                                             |
| `low`       | `number`                                             | omitted (`min`)    | Values below it are in the low part. Clamped to `[min, max]`.                                            |
| `high`      | `number`                                             | omitted (`max`)    | Values above it are in the high part. Clamped to `[low, max]`.                                           |
| `optimum`   | `number`                                             | omitted (midpoint) | The best value. It only decides which part is the good one. Clamped to `[min, max]`.                     |
| `valueText` | `string \| ((context: GhostMeterContext) => string)` | rounded percentage | `aria-valuetext`. A string replaces the default. A function gets the resolved numbers and level.         |

```ts
export type GhostMeterLevel = 'optimum' | 'suboptimum' | 'critical'

export interface GhostMeterContext {
  /** The value as given, so 52 of 50 can be said as such. */
  readonly value: number
  readonly min: number
  readonly max: number
  /** Position in the range, clamped to 0 to 100, not rounded. */
  readonly percent: number
  /** `null` when neither `low` nor `high` is set. */
  readonly level: GhostMeterLevel | null
}
```

`low`, `high` and `optimum` have the names and meaning of the native `<meter>`,
so the rules are the ones in the HTML standard:

1. `optimum` between `low` and `high`, both included: values between them are
   `optimum`, all others are `suboptimum`. Nothing is `critical`.
2. `optimum` below `low`: values up to `low` are `optimum`, values up to `high`
   are `suboptimum`, and higher values are `critical`.
3. `optimum` above `high`: values from `high` are `optimum`, values from `low`
   are `suboptimum`, and lower values are `critical`.

A value exactly on a threshold gets the better of its two levels. For a quota,
set `low` and `high` to the two warning points and `optimum` to `0`.

The name comes from a native `aria-label` or `aria-labelledby`, which falls
through to the root like every other attribute. `role`, `data-level`,
`data-state` and the `aria-value*` attributes belong to the component.

The themed `GhostMeter` adds `size` (`'sm' | 'md' | 'lg'`, default `'md'`), the
track thickness, as on `GhostProgress`. It has no `tone` prop: the level sets the
color.

### v-model contracts

None. `value` is one-way.

### Events, callbacks, slots, and exposed methods

No events and no slots. Text beside the bar is the app's markup. An app that
needs the level for that text calls `useGhostMeter` with the same options. The
component exposes `element`. `useGhostMeter(options)` returns `rootProps`,
`indicatorProps` and `context`, so an app can render its own text or shape from
the same level.

## State model

A pure function of the props. `data-level` on the root is the level and is
absent when `level` is `null`.

### Loading, empty, disabled, read-only, and error states

**Input that cannot be measured** is a `value`, `min` or `max` that is not finite,
or a `max` that is not above `min`. A meter must have a value, and showing `0`
would be a wrong measurement. The component then renders an empty track with
`data-state="unknown"`, without a role or a level and with
`aria-hidden="true"`, because a name on an element without a role is not allowed. It
warns in development. `context` is `null` in the composable. An app that expects a
missing value shows its own text, such as "Not measured yet", instead of the
meter.

A non-finite threshold is treated as omitted, with the same warning.

### Async behavior

None.

## Consumer data

Numbers only.

## Accessibility contract

### Semantics and relationships

The APG [Meter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/).

```html
<div
  class="ghost-meter"
  data-part="root"
  data-level="critical"
  role="meter"
  aria-labelledby="storage"
  aria-valuemin="0"
  aria-valuemax="50"
  aria-valuenow="47"
  aria-valuetext="47 of 50 GB, almost full"
>
  <div data-part="indicator" style="inline-size: 94%"></div>
</div>
```

- It needs a name. A meter with neither `aria-label` nor `aria-labelledby` warns
  in development.
- **The level is not announced on its own.** The component does not know the
  word for it. An app that sets thresholds puts that word in visible text next
  to the bar and in `valueText`, because color must not be the only signal and
  `valueText` cannot be seen. The guide and every threshold example do this.

### Keyboard interaction

None. A meter is not focusable.

### Focus behavior

None.

### Assistive technology expectations

Reading the element gives the name, "meter" and the value text. Changes are not
announced. Some screen readers announce `meter` as a progress bar or by its
value only, which is why the value text has to be complete on its own.

## Rendering and customization

Class `ghost-meter`; `data-part="root"` and `data-part="indicator"`;
`data-level="optimum | suboptimum | critical"`; `data-state="unknown"`. The
indicator's `inline-size` is inline, so the headless component works without a
stylesheet, and it fills from the inline start in both directions.

The themed recipe uses the progress track and thickness tokens. The fill is the
accent color without a level, and the success, warning and danger status colors
for the three levels, each at least 3:1 against the track in light and dark in
the four flagships. In forced colors the fill is `Highlight` with a border on
the track, and the three levels look alike there, which the text covers.

## Environment behavior

### SSR and hydration

The same markup on server and client.

### Mobile and touch

Not a target.

## Performance

Two elements and no listeners.

## Composition

Its own small composable. It does not extend `useGhostProgress`, whose value can
be unknown. The recipes share tokens, not a component.

## Decisions {#meter-decisions}

| Id  | Decision                                                | Alternative not taken                                                                                                      |
| --- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| M1  | `role="meter"` on a `div` with an indicator part.       | Native `<meter>`, which engines style through different private pseudo-elements, as for `<progress>`.                      |
| M2  | Native names and rules for `low`, `high` and `optimum`. | A `thresholds` array or a `tone` prop, which would let the color and the numbers disagree.                                 |
| M3  | Unusable numbers show an empty track without a role.    | Falling back to `0`, which reports a wrong measurement.                                                                    |
| M4  | The app supplies the words for the level.               | Built-in words such as "critical", which are wrong for most measurements.                                                  |
| M5  | One value per meter.                                    | Segments that add up to a total, such as storage by file type. That is a stacked bar with a legend, and belongs to charts. |

## Test plan

| Invariant                                                              | A violation                         | Evidence                                                                              |
| ---------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------- |
| `aria-valuenow` stays in the range, and the text says the real number. | 52 of 50 announced as "50 of 50".   | Unit test below, at and above both ends.                                              |
| The level matches the native rules, also exactly on a threshold.       | `critical` at the value of `high`.  | Unit table that compares with the HTML rules, one row per boundary.                   |
| Unusable input never exposes a value.                                  | `role="meter"` with `NaN` or `0`.   | Unit test for each case.                                                              |
| The level can be read without color.                                   | A red bar whose text is only "94%". | Browser test of the quota example's visible text and accessible value; forced colors. |

Also: a negative range, `min` above `0` in the default percentage, RTL fill, SSR,
the name warning, type tests for `valueText`, fill contrast and axe.

## Documentation plan

`docs/components/meter.md` with a storage quota, a value where high is good, and
a short table for choosing between meter, progress and slider. The progress page
links to it.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. Unlike
`GhostProgress`, there is no `label` prop, because the name belongs to the root
element. The progress spec links to this one. Ships as `experimental`.
