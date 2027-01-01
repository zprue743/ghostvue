# GhostPopover

`GhostPopover` is the non-modal floating disclosure for [GHO-78](https://linear.app/ghost-vue/issue/GHO-78)
(disclosure dialog semantics, not menu, tooltip, or modal dialog).

`GhostPopover` renders a floating, non-modal disclosure dialog anchored to a
trigger control. Import `GhostPopover`, `GhostPopoverTrigger`,
`GhostPopoverContent`, and `GhostPopoverClose` from `@ghostvue/vue` for
headless use, or from `@ghostvue/themes` for the default elevated surface.

<GhostExample id="popover/share-settings" />

**Share** opens the sharing settings for the plan next to its trigger. The panel
takes its accessible name from its own heading through `aria-labelledby`, and
focus enters on the checked **General access** option. Every setting applies
right away. The summary on the card is a polite `role="status"` region, so each
change is announced as its outcome: who can open the plan and what they can do.
**Link permission** is disabled while access is **Restricted**, since only
invited people can open the plan. **Done** and `Escape` close the panel and
return focus to **Share**. This example renders the panel inline after the
trigger. `Tab` from **Done** continues to the next control in the page, and
`Shift+Tab` from the first option returns to **Share**. A click outside the
panel closes it and leaves focus on the clicked control when it can take focus.
The panel opens `bottom-end`,
flips above the trigger near the bottom of the viewport, and shifts to stay
inside narrow screens, 8px from their edges. Its width is the smaller of 20rem and the
viewport minus 4rem. The themed surface follows the page's light and dark
appearance, and scrolls when large text makes it taller than its room.

## Themed use

<GhostExample id="popover/themed" />

Importing from `@ghostvue/themes` loads `default.css`, styling
`.ghost-popover-content` with elevation-3 surface, border, hairline width,
radius, inset padding, and focus-ring `--ghost-*` tokens. Composing
`:as="GhostButton"` delegates trigger and close styling to themed buttons while
keeping anchor measurement on the inner `<button>` element.

`GhostPopoverClose` from `@ghostvue/themes` has no look of its own: without `as` it is
the browser's plain button. For a themed button, render it as `GhostButton`:

```vue
<GhostPopoverClose :as="GhostButton" variant="soft" tone="neutral">
  Close
</GhostPopoverClose>
```

### Long popovers {#long-popovers}

A popover with more content than fits on its side of the trigger is capped to
that room and scrolls, for example on a phone with large text. While it scrolls
it is a `Tab` stop, so the arrow keys, `Page Down` and `End` can reach text after
the last control.

Without a theme, the content gives your CSS the same two hooks:

```css
.my-popover[data-overflow='vertical'] {
  max-block-size: var(--ghost-popover-available-height);
  overflow: auto;
}
```

- The room reaches to the window edge. To end 8px before it, as the themed popover
  does, subtract them: `calc(var(--ghost-popover-available-height) - 8px)`.
- Pick a trigger that leaves room beside it. For content that needs most of the
  window, use a [dialog](./dialog.md).
- A popover that scrolls cuts off a menu or list rendered inside it with
  `:portal="false"`. Keep the default portal, or set `strategy="fixed"` on it.

### Position {#position}

The themed popover opens 6px below its trigger and is centered on it. Set `placement`
or `offset` on `GhostPopoverContent` to move it, for example
`placement="bottom-start"` to line up the start edges.

Where there is no room, the popover moves back onto the screen and stays 8px away
from the edge. It opens on the other side of its trigger when it would come closer
than that. For another gap, pass it to both props:

```vue
<GhostPopoverContent :flip="{ padding: 16 }" :shift="{ padding: 16 }" />
```

`{ padding: 0 }` lets the popover touch the edge. Every other popup, such as a menu,
a select list or a tooltip, has the same 8px and the same props.

## Advanced: headless composition

### Basic use

<GhostExample id="popover/basic" />

The headless parts keep positioning, dismissal, and focus handling. In this
example the application supplies the panel and trigger styles. The panel uses
`GhostPortal` by default and unmounts after its exit motion. The example's
short style block is a starting point to copy: it paints an opaque panel and
turns the trigger's marker through its `[data-state="open"]` hook.

### Your own markup with `useGhostPopover` {#use-ghost-popover}

`useGhostPopover` from `@ghostvue/vue` holds the open state and the ids. It does
not place the surface, move focus or close on `Escape`. Add those with
`useFloating`, `useFocusScope` and `useDismissableLayer`, as `GhostPopover` does:

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import {
  useDismissableLayer,
  useFloating,
  useFocusScope,
  useGhostPopover,
} from '@ghostvue/vue'

const trigger = useTemplateRef<HTMLElement>('trigger')
const content = useTemplateRef<HTMLElement>('content')

const { isOpen, close, toggle, triggerId, contentId } = useGhostPopover()
const { x, y, strategy } = useFloating(trigger, content, { offset: 8 })
useFocusScope(content)
useDismissableLayer(content, { onDismiss: close, ignore: trigger })
</script>

<template>
  <button
    :id="triggerId"
    ref="trigger"
    type="button"
    aria-haspopup="dialog"
    :aria-expanded="isOpen"
    :aria-controls="isOpen ? contentId : undefined"
    @click="toggle"
  >
    Share
  </button>
  <div
    v-if="isOpen"
    :id="contentId"
    ref="content"
    role="dialog"
    tabindex="-1"
    :aria-labelledby="triggerId"
    :style="{ position: strategy, left: `${x}px`, top: `${y}px` }"
  >
    <button type="button" @click="close">Copy link</button>
  </div>
</template>
```

`ignore` keeps a press on the trigger from closing the popover just before the
click opens it again.

### Styling hooks

<!-- @generated docs-api:styling/ghost-popover begin -->

<!-- Source: styling in packages/vue/manifests/ghost-popover.manifest.json, packages/vue/manifests/ghost-popover-close.manifest.json, packages/vue/manifests/ghost-popover-content.manifest.json, packages/vue/manifests/ghost-popover-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component             | Hook                                                                                                                                                           | Description                                                                                                                                                      |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostPopoverClose`   | `data-part="close"`                                                                                                                                            | Close control marked with data-part="close".                                                                                                                     |
| `GhostPopoverContent` | `data-part="content"`                                                                                                                                          | Floating surface with class ghost-popover-content.                                                                                                               |
| `GhostPopoverContent` | `data-state="open"`                                                                                                                                            | Applied on data-state while mounted and open.                                                                                                                    |
| `GhostPopoverContent` | `data-state="closed"`                                                                                                                                          | Applied on data-state while the surface plays its exit motion after logical close; the surface is also inert with inline pointer-events: none until it unmounts. |
| `GhostPopoverContent` | `data-placement`: `top`, `top-start`, `top-end`, `right`, `right-start`, `right-end`, `bottom`, `bottom-start`, `bottom-end`, `left`, `left-start`, `left-end` | Resolved placement after flip and shift. Written in the browser once the surface is positioned, so it is absent during SSR and before the first position.        |
| `GhostPopoverContent` | `data-overflow`: `none`, `vertical`                                                                                                                            | Set while open and positioned: vertical when the content needs more room than --ghost-popover-available-height. Scroll the popover only then.                    |
| `GhostPopoverContent` | `--ghost-popover-available-height`                                                                                                                             | Set by the component while open: room in pixels for the popover on the side it opened on. Cap a long one's max-block-size with it.                               |
| `GhostPopoverTrigger` | `data-part="trigger"`                                                                                                                                          | Trigger element marked with data-part="trigger".                                                                                                                 |
| `GhostPopoverTrigger` | `data-state="open"`                                                                                                                                            | Popover is open.                                                                                                                                                 |
| `GhostPopoverTrigger` | `data-state="closed"`                                                                                                                                          | Popover is closed.                                                                                                                                               |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-popover end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-popover begin -->

<!-- Source: packages/vue/manifests/ghost-popover.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type      | Default | Description                                        |
| ------------- | --------- | ------- | -------------------------------------------------- |
| `defaultOpen` | `boolean` | `false` | Initial open state when `open` is omitted.         |
| `open`        | `boolean` | —       | Controlled open state. Omit for uncontrolled mode. |

| Slot      | Slot props                           | Description                                                                 |
| --------- | ------------------------------------ | --------------------------------------------------------------------------- |
| `default` | `close: () => void`, `open: boolean` | Trigger and content parts plus optional custom UI reading the scoped state. |

<!-- @generated docs-api:vue/ghost-popover end -->

<!-- @generated docs-api:themes/ghost-popover begin -->

<!-- Source: packages/themes/manifests/ghost-popover.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostPopover` API, which it forwards.

<!-- @generated docs-api:themes/ghost-popover end -->

### `GhostPopover` (root)

Emits `update:open` with `(open: boolean)`. The default slot receives
`{ open: boolean, close: () => void }`.

`GhostPopover` renders no element, so `class`, `style` and other attributes on
it have nowhere to go and are dropped. Put them on `GhostPopoverTrigger` or
`GhostPopoverContent`. In development, passing them logs
[GHOST124](../warnings.md#ghost124).

### `GhostPopoverTrigger`

Sets `type="button"` (when `as="button"`), `aria-haspopup="dialog"`,
`aria-expanded`, `aria-controls`, `data-part="trigger"`, and
`data-state="open" | "closed"`. Exposes `{ element, focus, blur }`.

A `tabindex` you pass is kept on every host. Set `-1` when a widget such as a
grid or toolbar moves focus itself.

### `GhostPopoverContent`

Keeps `visibility: hidden` until `useFloating().isPositioned` resolves so
first-paint layout never flashes at `(0, 0)`. Sets `role="dialog"`,
`tabindex="-1"` (`0` while it [scrolls](#long-popovers)), `data-part="content"`,
`data-state="open"`, `data-placement`, `data-overflow`, and `aria-labelledby` (pointing to the trigger unless `aria-label` or
`aria-labelledby` is provided). Exposes `{ element, focus, blur }`.

### `GhostPopoverClose`

Closes the enclosing `GhostPopover` on click or keyboard activation and
exposes `{ element, focus, blur }`.

## Accessibility

- **Non-modal semantics:** `GhostPopoverContent` sets `role="dialog"` without
  `aria-modal="true"`, allowing `Tab` to move normally through and out of the
  popover (`useFocusScope` with `trapped: false`).
- **Tab order:** The content takes the place right after its trigger in the
  `Tab` order, whether it is portaled (the default) or inline with
  `portal=false`. `Tab` from the open trigger enters the content, `Tab` from
  its last stop continues to the control after the trigger, and `Shift+Tab`
  walks the same path back. Content with no tabbable controls is skipped,
  unless it [scrolls](#long-popovers): then it is a stop itself, before its
  controls.
  Leaving with `Tab` keeps the popover open; `Escape` still closes it from
  anywhere and returns focus to the trigger. Inside a modal `GhostDialog` the
  dialog's own wrap rule applies at its edges.
- **Focus entry & return:** Opening moves focus to the first `[data-autofocus]`
  or tabbable descendant inside `GhostPopoverContent` (or to the dialog
  container itself when none exist). Closing via `Escape`, `GhostPopoverClose`,
  or the trigger returns focus to the trigger.
- **Layer dismissal:** `useDismissableLayer` closes only the topmost open
  popover on `Escape` or outside `pointerdown`, ignoring the trigger so clicking
  an open trigger toggles cleanly instead of close-then-reopen.

## Specification

See [GhostPopover specification](/specs/popover) and
[ADR 0011](../adr/0011-overlay-primitives.md).
