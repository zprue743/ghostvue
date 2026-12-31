# GhostTooltip

`GhostTooltip` shows supplemental description text on pointer hover or keyboard
focus without moving focus. Import `GhostTooltip`, `GhostTooltipTrigger`, and
`GhostTooltipContent` from `@ghostvue/themes` for the default compact elevation
surface. To style the label yourself, see
[Advanced: headless composition](#advanced-headless-composition).

## Describe dashboard actions {#dashboard-actions}

<GhostExample id="tooltip/themed" />

The tooltip parts in this example come from `@ghostvue/themes`. Press `Tab` to
reach **Copy SHA**: its tip appears after a short delay and is linked to the
button through `aria-describedby`. Focus stays on the button, so `Enter` still
copies. Press `Escape` to hide the tip while keeping focus, or `Tab` onward to
**Rebuild** and the metric help button, whose tips replace it. Leaving a
trigger hides its tip after the close delay. The status footer shows the result
of each action, because a tooltip only adds a description and never replaces
the control's own label.

Importing from `@ghostvue/themes` loads `default.css`, styling
`.ghost-tooltip-content` with elevation-2 surface, hairline border, radius,
inset padding, and small type tokens. Tooltip content uses
`pointer-events: none` so it never intercepts pointer input unless hoverable
content is enabled.

The themed tip opens 6px above its trigger and is centered on it. Set `placement` or
`offset` on `GhostTooltipContent` to move it, for example `placement="right"` beside
an icon rail.

## Timing and the shared provider {#shared-provider-and-skip-delay}

A tooltip waits `delayDuration` before it opens and `closeDelay` (300 ms by
default) before it hides, so a pointer can cross to the tip without losing it
(WCAG 1.4.13). The two actions in the example share a `GhostTooltipProvider`
with a 300 ms open delay. When the pointer moves to the other action while a tip
is open, or within `skipDelayDuration` (250 ms here) after it closes, the next
tip opens at once and the previous tip hides without waiting for its
`closeDelay`, so only one message is on screen. The first tip in a provider
still waits the full delay, and
keyboard focus keeps per-root timing. The metric help button sits outside the
provider and waits the 700 ms default.

`GhostTooltipProvider` renders no element. It is the same component in
`@ghostvue/themes` and `@ghostvue/vue`, so import it with your tooltips.

## One tooltip for many triggers {#shared}

The columns of a chart show one tooltip at a time, so they need only one. Put
every trigger in the same `GhostTooltip` and give each a `triggerValue`. The
content slot receives the `value` of the trigger the tooltip is open for:

```vue
<GhostTooltip :delay-duration="150">
  <GhostTooltipTrigger
    v-for="month in months"
    :key="month.id"
    :trigger-value="month.id"
    :aria-label="`${month.label}: ${month.total} findings`"
    class="column"
    @click="openMonth(month.id)"
  />
  <GhostTooltipContent v-slot="{ value }">
    <MonthTotals :month-id="value" />
  </GhostTooltipContent>
</GhostTooltip>
```

Give `.column` a size and draw the bar inside it, as the example does. Without
styles, each trigger is a small empty button.

<GhostExample id="tooltip/shared" />

The first tip waits `delayDuration`. After that it follows the pointer and
keyboard focus from column to column at once, and it closes `closeDelay` after
both have left. A clicked column keeps focus but does not pull the tip back.

Each column is a button because it does something when pressed, and its name
carries the total, so the tooltip only adds detail. Marks that do nothing on a
click should not become buttons for the sake of a tooltip. `GhostLineChart` has
its own readout and does not need this.

`triggerValue`, the content slot's `value` and the root slot's `activeValue`
work as they do for a [shared hover card](./hover-card.md#shared). Inside a
`GhostTooltipProvider` the shared tooltip counts as one tooltip.

## Turn a tooltip off {#disabled}

Set `disabled` on `GhostTooltip` when its text is already on screen, such as in a
navigation rail that is open:

```vue
<GhostTooltip :disabled="!collapsed">
  <GhostTooltipTrigger :as="GhostButton" aria-label="Invoices">
    <InvoiceIcon aria-hidden="true" />
    <span v-if="!collapsed">Invoices</span>
  </GhostTooltipTrigger>
  <GhostTooltipContent>Invoices</GhostTooltipContent>
</GhostTooltip>
```

Pointer and focus then open nothing, and an open tooltip closes at once. The button
keeps its focus and its clicks. `disabled` on `GhostTooltipTrigger` is different: it
disables the button too. After you turn the tooltip back on, it waits for the next
hover or focus. A tooltip that your app opens through `open` still shows.

## Escape and other overlays

An open tooltip joins the shared overlay layer stack for `Escape` only. When a
tooltip is open inside (or above) a `GhostDialog`, `GhostPopover`, or menu, one
`Escape` closes just the topmost open overlay: the tooltip closes first and a
second `Escape` reaches the dialog. Tooltips never act as a modal or
click-away layer: pressing outside still dismisses the dialog or popover
beneath an open tooltip, and pressing the tooltip itself does not. Calling
`event.preventDefault()` on `Escape` (or pressing it during IME composition)
leaves every layer open.

## Advanced: headless composition

Teams that bring their own design system can import the same parts from
`@ghostvue/vue`. They keep the timing, positioning, and dismissal behavior and
paint nothing, so each example brings its own consumer CSS for the label.

### Basic use

<GhostExample id="tooltip/basic" />

The headless `GhostTooltip` owns `open` via `useControllableState`, assigns
deterministic IDs via `useGhostId`, applies the open and close delays,
positions the floating label with `useFloating`, renders it through
`GhostPortal` by default, unmounts it with `v-if` when closed, and dismisses on
`Escape`. The example's short style block is a starting point to copy: it
paints the label through the content's `[data-state="open"]` hook.

### Headless skip delay

<GhostExample id="tooltip-provider/skip-delay" />

The same provider timing with unstyled toolbar buttons: hover **Undo**, wait
for its tip, then move to **Redo** to see the delay skipped.

### Your own markup with `useGhostTooltip` {#use-ghost-tooltip}

`useGhostTooltip` from `@ghostvue/vue` holds the open state and the ids. The
delay, the position and closing on `Escape` are yours, and a
`GhostTooltipProvider` has no effect on it:

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import {
  useDismissableLayer,
  useFloating,
  useGhostTooltip,
} from '@ghostvue/vue'

const trigger = useTemplateRef<HTMLElement>('trigger')
const content = useTemplateRef<HTMLElement>('content')

const { isOpen, open, close, triggerId, contentId } = useGhostTooltip()
const { x, y, strategy } = useFloating(trigger, content, {
  placement: 'top',
  offset: 6,
})
useDismissableLayer(content, { onDismiss: close })
</script>

<template>
  <span @pointerenter="open" @pointerleave="close">
    <button
      :id="triggerId"
      ref="trigger"
      type="button"
      :aria-describedby="isOpen ? contentId : undefined"
      @focus="open"
      @blur="close"
    >
      Archive
    </button>
    <span
      v-if="isOpen"
      :id="contentId"
      ref="content"
      role="tooltip"
      :style="{ position: strategy, left: `${x}px`, top: `${y}px` }"
    >
      Moves the project out of the list
    </span>
  </span>
</template>
```

The wrapper around both keeps the tooltip open while the pointer is on its text.

### Styling hooks

<!-- @generated docs-api:styling/ghost-tooltip begin -->

<!-- Source: styling in packages/vue/manifests/ghost-tooltip.manifest.json, packages/vue/manifests/ghost-tooltip-content.manifest.json, packages/vue/manifests/ghost-tooltip-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component             | Hook                  | Description                                                                       |
| --------------------- | --------------------- | --------------------------------------------------------------------------------- |
| `GhostTooltipContent` | `data-part="content"` | Floating tooltip marked with data-part="content" and class ghost-tooltip-content. |
| `GhostTooltipContent` | `data-state="open"`   | Visible while mounted.                                                            |
| `GhostTooltipTrigger` | `data-part="trigger"` | Trigger element marked with data-part="trigger".                                  |
| `GhostTooltipTrigger` | `data-state="open"`   | Tooltip is open.                                                                  |
| `GhostTooltipTrigger` | `data-state="closed"` | Tooltip is closed.                                                                |

<!-- @generated docs-api:styling/ghost-tooltip end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-tooltip begin -->

<!-- Source: packages/vue/manifests/ghost-tooltip.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                      | Type      | Default | Description                                                                                          |
| ------------------------- | --------- | ------- | ---------------------------------------------------------------------------------------------------- |
| `closeDelay`              | `number`  | `300`   | Milliseconds before hiding after hover/focus ends (WCAG hoverable grace).                            |
| `defaultOpen`             | `boolean` | `false` | Initial open state when `open` is omitted.                                                           |
| `delayDuration`           | `number`  | —       | Milliseconds before showing after hover or focus begins.                                             |
| `disabled`                | `boolean` | `false` | Keeps pointer and focus from opening the tooltip, and closes an open one. The triggers keep working. |
| `disableHoverableContent` | `boolean` | `false` | When `true`, hides immediately on pointer/focus leave.                                               |
| `open`                    | `boolean` | —       | Controlled open state. Omit for uncontrolled mode.                                                   |

| Slot      | Slot props                                          | Description                        |
| --------- | --------------------------------------------------- | ---------------------------------- |
| `default` | `activeValue: string \| undefined`, `open: boolean` | Tooltip trigger and content parts. |

<!-- @generated docs-api:vue/ghost-tooltip end -->

<!-- @generated docs-api:themes/ghost-tooltip begin -->

<!-- Source: packages/themes/manifests/ghost-tooltip.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostTooltip` API, which it forwards.

<!-- @generated docs-api:themes/ghost-tooltip end -->

### `GhostTooltip` (root)

Supports `delayDuration`, `closeDelay`, `disableHoverableContent`, and
[`disabled`](#disabled).
Emits `update:open` with `(open: boolean)`. The default slot receives
`{ open: boolean, activeValue: string | undefined }`.

`GhostTooltip` renders no element, so `class`, `style` and other attributes on
it have nowhere to go and are dropped. Put them on `GhostTooltipTrigger` or
`GhostTooltipContent`. In development, passing them logs
[GHOST124](../warnings.md#ghost124).

### `GhostTooltipTrigger`

Sets `type="button"` (when `as="button"`), `aria-describedby` merging consumer
ids with the tooltip id while open,
`data-part="trigger"`, and `data-state="open" | "closed"`. Schedules show on
`pointerenter` / `focusin` and hide on `pointerleave` / `focusout` when not
`disabled`. Exposes `{ element, focus, blur }`.

With `as="a"` and an `href` the trigger stays a link for assistive technology
and `Enter` follows it. Other tags, including an `a` without an `href`, get
`role="button"`. `disabled` stops the tooltip but not the link; leave out `href`
to remove the link too.

`triggerValue` lets [several triggers share one tooltip](#shared). Whether it is
set is read once, when the trigger is created.

### `GhostTooltipContent`

Keeps `visibility: hidden` until `useFloating().isPositioned` resolves. Sets
`role="tooltip"`, `data-part="content"`, `data-state="open"`, and
`data-placement`. Must not contain focusable descendants. The default slot
receives `{ value: string | undefined }`, the `triggerValue` of the trigger the
tooltip is open for. Exposes `{ element, focus, blur }`.

## Accessibility

- **Supplemental descriptions:** `aria-describedby` links the trigger to
  tooltip text while open; tooltips must not be the only source of required
  information.
- **WCAG 1.4.13:** `closeDelay` preserves a grace period before hiding;
  hoverable content keeps the tooltip open while the pointer is over the trigger,
  content, or while the trigger stays focused. Press `Escape` to dismiss immediately;
  inside a dialog or popover, the first `Escape` closes only the tooltip.
- **No focus theft:** Opening does not move focus; tooltip content is not
  tabbable.

## Specification

See [GhostTooltip specification](/specs/tooltip) and
[ADR 0011](../adr/0011-overlay-primitives.md).
