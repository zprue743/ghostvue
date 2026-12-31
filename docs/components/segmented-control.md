# GhostSegmentedControl

`GhostSegmentedControl` is a single-select segmented bar for switching views,
layout modes, or filters. It reuses `useGhostToggleGroup` toggle-button
semantics (`aria-pressed`, roving focus) and adds a sliding `data-part="indicator"`
positioned from CSS variables—no layout reads during SSR.

See the [specification](/specs/segmented-control) for the accessibility contract.

<GhostExample id="segmented-control/analytics-period" />

The API traffic card uses one `GhostSegmentedControl` for the time window and
another for the metric. In **Time window**, press `ArrowRight` from **7d** to
focus **30d**, then press `Space` to update the traffic summary. Each bar keeps
one selected segment, so reactivating **30d** keeps the same time window.

## Examples

### Themed

<GhostExample id="segmented-control/themed" />

### Size {#size}

<GhostExample id="segmented-control/size" />

Set `size` to `sm`, `md` (the default) or `lg` on the themed root to match a
`GhostButton` or `GhostInput` of the same size. The track takes its height from
`control.size.<size>`, its label size and segment padding follow, and every
segment uses the root size. Each density changes those tokens, and on touch
screens every size keeps a 44px segment.

### Vertical

<GhostExample id="segmented-control/vertical" />

Set `orientation="vertical"` to stack the segments; the indicator slides along
the block axis. ArrowDown and ArrowUp move focus, and ArrowLeft and ArrowRight
are ignored. The root renders `data-orientation="vertical"` for styling and no
`aria-orientation`, which ARIA does not allow on `role="group"`.

## Usage

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'

const view = ref<'list' | 'grid'>('list')
</script>

<template>
  <GhostSegmentedControl v-model="view" aria-label="Content view">
    <GhostSegmentedControlItem value="list">List</GhostSegmentedControlItem>
    <GhostSegmentedControlItem value="grid">Grid</GhostSegmentedControlItem>
  </GhostSegmentedControl>
</template>
```

By default `deselectable` is `false`, so the active segment stays pressed when
clicked again (typical view switching). Set `deselectable` to allow clearing the
selection like `GhostToggleGroup` single mode.

### Model type {#model-type}

The `v-model` type is the type of the values in use, so `view` can be a
`ref<'list' | 'grid'>`. `undefined` is part of the payload only with
`deselectable`, because only then can a person clear the selection. The items'
`value` stays a `string`: a value outside your union is not an error in the
template. The type is exported as
`GhostSegmentedControlModelValue<Value, Deselect>`.

### Motion {#motion}

The themed highlight slides to its new place, and takes its new size, on the
gentle spring, which never overshoots, so it stays inside the track. It moves at
once under `prefers-reduced-motion: reduce`, and without an animation when it
appears for the first selection.

## Advanced: headless composition

### Headless

<GhostExample id="segmented-control/basic" />

Use the parts from `@ghostvue/vue` when your application paints the segments
and indicator.

### Your own markup with `useGhostSegmentedControl` {#use-ghost-segmented-control}

`useGhostSegmentedControl` from `@ghostvue/vue` holds the pressed segment.
Register the segments in their order: `selectedIndex` and `itemCount` then tell
you where to draw an indicator. `useRovingFocus` adds the arrow keys:

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useGhostSegmentedControl, useRovingFocus } from '@ghostvue/vue'

const views = ['Day', 'Week', 'Month']
const group = useTemplateRef<HTMLElement>('group')
const {
  isPressed,
  toggle,
  tabStopValue,
  registerItem,
  selectedIndex,
  itemCount,
} = useGhostSegmentedControl({ defaultValue: 'Week' })

for (const view of views) registerItem(view, false)

useRovingFocus(group)
</script>

<template>
  <div
    ref="group"
    role="group"
    aria-label="Calendar view"
    :style="{ '--selected': selectedIndex, '--count': itemCount }"
  >
    <button
      v-for="view in views"
      :key="view"
      type="button"
      :aria-pressed="isPressed(view)"
      :tabindex="tabStopValue === view ? 0 : -1"
      @click="toggle(view)"
    >
      {{ view }}
    </button>
  </div>
</template>
```

`toggle` keeps the pressed segment pressed, unless you set `deselectable`. Call
`setItemDisabled` when a segment is disabled, and `unregisterItem` when it
leaves.

## API

### `GhostSegmentedControl`

<!-- @generated docs-api:vue/ghost-segmented-control begin -->

<!-- Source: packages/vue/manifests/ghost-segmented-control.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                           | Default        | Description                                                                                                                                                                                                      |
| -------------- | ------------------------------ | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`           | `GhostSegmentedControlElement` | `"div"`        | Root host element.                                                                                                                                                                                               |
| `defaultValue` | `GhostSegmentedControlValue`   | —              | Initial selection when `modelValue` is omitted.                                                                                                                                                                  |
| `deselectable` | `boolean`                      | —              | Lets the active segment be cleared by pressing it again. Defaults to `false`, for switching views. Sets the `update:modelValue` payload: it can be `undefined` only when this is `true` or bound to a `boolean`. |
| `dir`          | `'ltr' \| 'rtl'`               | —              | Explicit text direction for horizontal arrow keys. When omitted, they follow the computed CSS `direction`.                                                                                                       |
| `disabled`     | `boolean`                      | `false`        | Disables every item.                                                                                                                                                                                             |
| `modelValue`   | `string`                       | —              | Controlled selection.                                                                                                                                                                                            |
| `orientation`  | `'horizontal' \| 'vertical'`   | `"horizontal"` | Arrow-key roving layout and indicator slide axis.                                                                                                                                                                |

| Slot      | Slot props | Description    |
| --------- | ---------- | -------------- |
| `default` | —          | Segment items. |

<!-- @generated docs-api:vue/ghost-segmented-control end -->

<!-- @generated docs-api:themes/ghost-segmented-control begin -->

<!-- Source: packages/themes/manifests/ghost-segmented-control.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostSegmentedControl` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                                                                                                                                                                      |
| ------ | ---------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Track height, label size, and segment padding from `control.size.<size>`, matching a GhostButton or GhostInput of the same size. Segments take the root size. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-segmented-control end -->

**Emits:** `update:modelValue` with the selected value, or `undefined` when
`deselectable` lets a person clear it. See [Model type](#model-type).

**Exposed:** `{ element, focus(), blur() }`. Type a template ref with
`GhostSegmentedControlExposed`.

### `GhostSegmentedControlItem`

<!-- @generated docs-api:vue/ghost-segmented-control-item begin -->

<!-- Source: packages/vue/manifests/ghost-segmented-control-item.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                                          | Default    | Description                                       |
| ---------- | --------------------------------------------- | ---------- | ------------------------------------------------- |
| `as`       | `GhostSegmentedControlItemElement \| TTarget` | `"button"` | Tag name or component for the segment control.    |
| `disabled` | `boolean`                                     | `false`    | Disables toggling and roving focus for this item. |
| `value`    | `string`                                      | Required   | Stable value for this item in the group model.    |

| Slot      | Slot props | Description                                         |
| --------- | ---------- | --------------------------------------------------- |
| `default` | —          | Visible segment label, which also names the button. |

<!-- @generated docs-api:vue/ghost-segmented-control-item end -->

**Exposed:** `{ element, focus(), blur() }`.

### Stable styling hooks

- Classes: `ghost-segmented-control`, `ghost-segmented-control-item`,
  `ghost-segmented-control-indicator`
- Attributes: `data-ghost-segmented-control`, `data-ghost-segmented-control-value`,
  `data-indicator-visible`, `data-part`, `data-state` (`on` / `off`),
  `data-orientation` (`horizontal` / `vertical`, always present on the root)
- CSS variables: `--ghost-segmented-item-count`, `--ghost-segmented-selected-index`

Themed styles ship from `@ghostvue/themes` (`GhostSegmentedControl`,
`GhostSegmentedControlItem`).

<!-- @generated docs-api:styling/ghost-segmented-control begin -->

<!-- Source: styling in packages/vue/manifests/ghost-segmented-control.manifest.json, packages/vue/manifests/ghost-segmented-control-indicator.manifest.json, packages/vue/manifests/ghost-segmented-control-item.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                   | Hook                                         | Description                                                                                                                            |
| --------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostSegmentedControl`     | `data-part="root"`                           | Group host with role=group; carries aria-disabled="true" while the whole group is disabled.                                            |
| `GhostSegmentedControl`     | `data-part="indicator"`                      | Decorative sliding thumb rendered after the items; aria-hidden. Carries the indicator CSS variables and data-indicator-visible.        |
| `GhostSegmentedControl`     | `data-orientation`: `horizontal`, `vertical` | Resolved orientation on the root. Always present. The root renders no `aria-orientation`, which ARIA does not allow on `role="group"`. |
| `GhostSegmentedControl`     | `data-indicator-visible`: `true`, `false`    | On the indicator part: "true" while an item is pressed, "false" when none is.                                                          |
| `GhostSegmentedControl`     | `--ghost-segmented-item-count`               | Set inline on the indicator part: registered item count (at least 1) for indicator geometry.                                           |
| `GhostSegmentedControl`     | `--ghost-segmented-selected-index`           | Set inline on the indicator part: zero-based index of the pressed item, or -1 when none is pressed.                                    |
| `GhostSegmentedControlItem` | `data-part="item"`                           | Toggle button host.                                                                                                                    |
| `GhostSegmentedControlItem` | `data-state="on"`                            | Pressed segment.                                                                                                                       |
| `GhostSegmentedControlItem` | `data-state="off"`                           | Unselected segment.                                                                                                                    |

The components on this page also set `[aria-pressed]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-segmented-control end -->

### Sizing

Themed segments always share the control equally, because the sliding indicator
is positioned as an equal fraction of the track. By default the control is an
inline grid that sizes to its widest label. To stretch the control across a
container, set `display: grid` (or a width) on the root:

```css
.view-switcher {
  display: grid;
}
```

Existing block-level `display: flex` overrides that fill their container (as
in the Popover sharing example), or flex roots with an explicit width, keep
equal segments through a `flex: 1 1 0` fallback. A shrink-to-fit `inline-flex`
root divides the combined label widths evenly, so longer labels can wrap even
when the container has space for a wider control.

Vertical controls keep equal rows on the default grid, even when a narrow width
makes a label wrap. A vertical `display: flex` override keeps equal rows only
while every label fits on one line, because each flex row takes its own label's
height. Keep the default grid for vertical labels that can wrap.

#### Narrow containers {#narrow-containers}

A label wraps between words, never inside one. When a word is wider than its
segment, the segments first give up padding. If the longest word still does not
fit, every segment becomes as wide as that word needs and the control scrolls
sideways, not the page. The checked segment is in view from the start, and a
segment that you focus or press scrolls into view.

A control that scrolls is still one Tab stop. Only a disabled control that
scrolls becomes one, in browsers that let the keyboard scroll: that way every
label can be read.

## Accessibility

- Root: `role="group"` with an accessible name.
- Items: native `button` (default) with `aria-pressed="true" | "false"`.
- Indicator: `aria-hidden="true"`, decorative only.
- Arrow keys, `Home`, `End`, and Tab behavior match `GhostToggleGroup` single mode.
