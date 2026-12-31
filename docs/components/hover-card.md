# GhostHoverCard

`GhostHoverCard` shows a rich preview on pointer hover or keyboard focus of a
trigger, with open and close delays so users can move onto interactive content.
Import `GhostHoverCard`, `GhostHoverCardTrigger`, and `GhostHoverCardContent`
from `@ghostvue/vue` for headless use, or from `@ghostvue/themes` for the default
elevation surface.

<GhostExample id="hover-card/themed" />

Hover over or focus the **@ghostvue/themes** button to preview the package.
The delay lets the pointer move from the trigger into the card, and the card
stays open while focus is inside. Press `Escape` to dismiss it; focus inside the
card returns to its trigger. Put essential information on the page so it remains
available without opening the preview.

The themed card opens 6px below its trigger and is centered on it. Set `placement` or
`offset` on `GhostHoverCardContent` to move it, for example `placement="bottom-start"`
to line up the start edges.

## Touch screens {#touch}

A hover card is for a mouse and a keyboard, and has no tap behavior of its own.
A tap on a link trigger follows the link and never opens the card, whether the
link is an `a` or a component such as `RouterLink`. A tap on a button trigger
opens the card only where the browser focuses a tapped button. Give people on a
touch screen another way to the same content:

- Keep what they need to use the page on the page itself.
- Put the rest in a [`GhostPopover`](./popover.md), which opens on a tap, a
  click, `Enter` or `Space`.

<GhostExample id="hover-card/touch" />

Each name is a link with a hover card, the review status stays on the page, and
**Details** opens the same details in a popover. The button is there on every
screen, so nothing has to detect touch, and it also works on a laptop with a
touch screen. To show it only where there is a touch screen, hide it by default
and reveal it inside `@media (any-pointer: coarse)`.

## One card for many triggers {#shared}

A strip or grid of cells shows one card at a time, so it needs only one. Put
every trigger in the same `GhostHoverCard` and give each a `triggerValue`. The
content slot receives the `value` of the trigger the card is open for:

```vue
<GhostHoverCard :close-delay="150">
  <GhostHoverCardTrigger
    v-for="check in checks"
    :key="check.id"
    as="a"
    :href="`/checks/${check.id}`"
    :trigger-value="check.id"
    :aria-label="check.title"
    class="cell"
  />
  <GhostHoverCardContent v-slot="{ value }">
    <CheckDetails :check-id="value" />
  </GhostHoverCardContent>
</GhostHoverCard>
```

A trigger has no size or color of its own, and these are empty links, so nothing
shows until you style `.cell`. The example's style block has rules to copy.

<GhostExample id="hover-card/shared" />

Rest on a cell, then slide along the strip: the open card moves to the cell
under the pointer without closing. It waits `closeDelay` before it moves, so the
pointer can cross other cells to reach a link in the card. Keyboard focus moves
the card at once.

- `triggerValue` is a string, such as the id of a record. The content slot's
  `value` keeps the last one while the card closes, so handle a record that no
  longer exists.
- The root's slot receives `activeValue`, which is `undefined` while the card is
  closed. The example outlines the active cell with it.
- The card element stays in place when it moves. To reset state inside the card
  for each trigger, put `:key="value"` on your own element in the slot.
- Render the content after the triggers. With `defaultOpen`, the card opens on
  the first trigger.
- Every cell in the example is its own `Tab` stop. In a large grid, add your own
  arrow keys and give all but one trigger `tabindex="-1"`. The card follows
  focus.
- Several triggers in one root without a `triggerValue` log
  [GHOST160](../warnings.md#ghost160) in development.

For short hints without links or buttons, share a
[tooltip](./tooltip.md#shared) instead.

## Turn a card off {#disabled}

Set `disabled` on `GhostHoverCard` to stop the card and keep its triggers. Links
still navigate and buttons still click, and a trigger no longer announces a popup. An
open card closes at once, and focus inside it goes to its trigger. The rules are the
same as for [a tooltip](./tooltip.md#disabled).

## Advanced: headless composition

### Basic use

<GhostExample id="hover-card/basic" />

Use the headless parts when your application supplies the preview surface and
focus styling. The same delay, positioning, and dismissal behavior applies.

### Long cards {#long-cards}

A card with more content than fits on its side of the trigger is capped to that
room and scrolls. While it scrolls, `Tab` from the trigger moves to the card
itself, so the arrow keys and `End` can reach all of it. A shared card starts at
its top at each trigger.

Without a theme, the content gives your CSS the same two hooks. Scroll only a
card that needs it, because scrolling cuts off a menu rendered inside it with
`:portal="false"`:

```css
.my-card[data-overflow='vertical'] {
  max-block-size: var(--ghost-hover-card-available-height);
  overflow: auto;
}
```

A long card is a sign that a [popover](./popover.md) fits better, and what people
need belongs on the page.

### Your own markup with `useGhostHoverCard` {#use-ghost-hover-card}

`useGhostHoverCard` from `@ghostvue/vue` holds the open state and the ids. The
delays, the position and closing on `Escape` are yours. This card stays open
while the pointer moves from the link to the card:

```vue
<script setup lang="ts">
import { onUnmounted, useTemplateRef } from 'vue'
import {
  useDismissableLayer,
  useFloating,
  useGhostHoverCard,
} from '@ghostvue/vue'

const trigger = useTemplateRef<HTMLElement>('trigger')
const card = useTemplateRef<HTMLElement>('card')

const { isOpen, open, close, triggerId, contentId } = useGhostHoverCard()
const { x, y, strategy } = useFloating(trigger, card)
let timer: ReturnType<typeof setTimeout> | undefined
function schedule(action: () => void, delay: number) {
  clearTimeout(timer)
  timer = setTimeout(action, delay)
}
function openNow() {
  clearTimeout(timer)
  open()
}
function closeNow() {
  clearTimeout(timer)
  close()
}
function closeSoon() {
  // Keyboard focus on the link keeps the card open without the pointer.
  if (document.activeElement !== trigger.value) schedule(close, 300)
  else clearTimeout(timer)
}

useDismissableLayer(card, { onDismiss: closeNow, ignore: trigger })
onUnmounted(() => {
  clearTimeout(timer)
})
</script>

<template>
  <a
    :id="triggerId"
    ref="trigger"
    href="/people/ada"
    @pointerenter="schedule(open, 700)"
    @pointerleave="closeSoon"
    @focus="openNow"
    @blur="closeNow"
  >
    Ada
  </a>
  <div
    v-if="isOpen"
    :id="contentId"
    ref="card"
    :style="{ position: strategy, left: `${x}px`, top: `${y}px` }"
    @pointerenter="openNow"
    @pointerleave="closeSoon"
  >
    Writes the release notes
  </div>
</template>
```

This card holds only text. For links or buttons inside, use `GhostHoverCard`,
which also keeps the card open while focus is in it.

### Styling hooks

<!-- @generated docs-api:styling/ghost-hover-card begin -->

<!-- Source: styling in packages/vue/manifests/ghost-hover-card.manifest.json, packages/vue/manifests/ghost-hover-card-content.manifest.json, packages/vue/manifests/ghost-hover-card-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component               | Hook                                  | Description                                                                                                                                                      |
| ----------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostHoverCardContent` | `data-part="content"`                 | The role=dialog floating card with class ghost-hover-card-content. It stays mounted while its exit motion plays.                                                 |
| `GhostHoverCardContent` | `data-state="open"`                   | Applied on data-state while mounted and open.                                                                                                                    |
| `GhostHoverCardContent` | `data-state="closed"`                 | Applied on data-state while the surface plays its exit motion after logical close; the surface is also inert with inline pointer-events: none until it unmounts. |
| `GhostHoverCardContent` | `data-overflow`: `none`, `vertical`   | Set while open and positioned: vertical when the content needs more room than --ghost-hover-card-available-height. Scroll the card only then.                    |
| `GhostHoverCardContent` | `--ghost-hover-card-available-height` | Set by the component while open: room in pixels for the card on the side it opened on. Cap a long one's max-block-size with it.                                  |
| `GhostHoverCardTrigger` | `data-part="trigger"`                 | The element that opens the card on hover or focus; aria-expanded mirrors the open state.                                                                         |
| `GhostHoverCardTrigger` | `data-state="open"`                   | The card is open for this trigger.                                                                                                                               |
| `GhostHoverCardTrigger` | `data-state="closed"`                 | The card is closed, or open for another trigger that shares it.                                                                                                  |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-hover-card end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-hover-card begin -->

<!-- Source: packages/vue/manifests/ghost-hover-card.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop            | Type      | Default | Description                                                                                       |
| --------------- | --------- | ------- | ------------------------------------------------------------------------------------------------- |
| `closeDelay`    | `number`  | `300`   | Milliseconds before hiding after hover/focus leaves the trigger and content.                      |
| `closeOnEscape` | `boolean` | `true`  | When `true`, `Escape` dismisses the open card via `useDismissableLayer`.                          |
| `defaultOpen`   | `boolean` | `false` | Initial open state when `open` is omitted.                                                        |
| `disabled`      | `boolean` | `false` | Keeps pointer and focus from opening the card, and closes an open one. The triggers keep working. |
| `open`          | `boolean` | —       | Controlled open state. Omit for uncontrolled mode.                                                |
| `openDelay`     | `number`  | `700`   | Milliseconds before showing after hover or focus begins.                                          |

| Slot      | Slot props                                                               | Description                                                                 |
| --------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `default` | `activeValue: string \| undefined`, `close: () => void`, `open: boolean` | Trigger and content parts plus optional custom UI reading the scoped state. |

<!-- @generated docs-api:vue/ghost-hover-card end -->

<!-- @generated docs-api:themes/ghost-hover-card begin -->

<!-- Source: packages/themes/manifests/ghost-hover-card.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostHoverCard` API, which it forwards.

<!-- @generated docs-api:themes/ghost-hover-card end -->

### `GhostHoverCard` (root)

Supports `openDelay`, `closeDelay`, `closeOnEscape`, and [`disabled`](#disabled).
Emits `update:open` with `(open: boolean)`. The default slot receives
`{ open: boolean, close: () => void, activeValue: string | undefined }`.

`GhostHoverCard` renders no element, so `class`, `style` and other attributes on
it have nowhere to go and are dropped. Put them on `GhostHoverCardTrigger` or
`GhostHoverCardContent`. In development, passing them logs
[GHOST124](../warnings.md#ghost124).

### `GhostHoverCardTrigger`

Sets `type="button"` (when `as="button"`), `aria-haspopup="dialog"`,
`aria-expanded`, and `aria-controls`, `data-part="trigger"`, and
`data-state="open" | "closed"`. Schedules show on `pointerenter` / `focusin` and
hide on `pointerleave` / `focusout` when not `disabled`. Exposes
`{ element, focus, blur }`.

For a link preview, render the trigger as the link itself:
`<GhostHoverCardTrigger as="a" href="/people/ada">`. It stays a link for
assistive technology and `Enter` follows it. Other tags, including an `a`
without an `href`, get `role="button"`. `disabled` stops the card but not the
link; leave out `href` to remove the link too.

`triggerValue` lets [several triggers share one card](#shared). Whether it is
set is read once, when the trigger is created. Such a trigger has
`aria-expanded="true"`, `aria-controls` and `data-state="open"` only while the
card is open for it.

### `GhostHoverCardContent`

Keeps `visibility: hidden` until `useFloating().isPositioned` resolves. Sets
`role="dialog"`, `tabindex="-1"` (`0` while it [scrolls](#long-cards)),
`data-part="content"`, `data-hoverable`, `data-state="open"`, `data-placement`,
and `data-overflow`. Interactive descendants are allowed.
The default slot receives `{ value: string | undefined }`, the `triggerValue` of
the trigger the card belongs to.
Exposes `{ element, focus, blur }`.

## Accessibility

- **Preview semantics:** The trigger exposes `aria-expanded` and names the
  associated dialog surface via `aria-controls` / `aria-labelledby`.
- **WCAG 1.4.13:** `closeDelay` preserves a grace period before hiding; pointer
  movement onto the card keeps it open while the trigger stays focused.
- **Dismissal:** `Escape` and outside pointerdown close the card without trapping
  focus. Focus stays where it is.
- **Tab order:** Opening never moves focus. The card takes the place right
  after its trigger in the `Tab` order, portaled (the default) or inline, so
  `Tab` from the focused trigger of an open card reaches its links and
  buttons, `Tab` from the card's last control continues to the control after
  the trigger, and `Shift+Tab` from its first control returns to the trigger.
  `Tab` never closes the card itself: it closes `closeDelay` after focus and
  pointer leave both the trigger and the card. Pressing `Tab` before
  `openDelay` elapses moves on without entering the card. A card that
  [scrolls](#long-cards) is a stop itself, before its controls.

## Specification

See [GhostHoverCard specification](/specs/hover-card) and
[ADR 0011](../adr/0011-overlay-primitives.md).
