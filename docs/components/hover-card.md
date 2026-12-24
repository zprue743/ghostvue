# GhostHoverCard

`GhostHoverCard` shows a rich preview on pointer hover or keyboard focus of a
trigger, with open and close delays so users can move onto interactive content.
Import `GhostHoverCard`, `GhostHoverCardTrigger`, and `GhostHoverCardContent`
from `@ghostvue/vue` for headless use, or from `@ghostvue/themes` for the default
elevation surface.

<GhostExample id="hover-card/themed" />

Hover over or focus the **@ghostvue/themes** button to preview the package.
The delay lets the pointer move from the trigger into the card, and the card
stays open while focus is inside. Press `Escape` to dismiss it. Put essential
information on the page so it remains available without opening the preview.

## Touch screens {#touch}

A hover card is for a mouse and a keyboard, and has no tap behavior of its own.
A tap on a link trigger follows the link. The tap also focuses the link, so if
the trigger is still on screen after `openDelay`, the card opens. That happens
when the next page is slow to load, and when a client-side route keeps the
trigger. A tap on a button trigger opens the card only where the browser focuses
a tapped button. Give people on a touch screen another way to the same content:

- Keep what they need to use the page on the page itself.
- Put the rest in a [`GhostPopover`](./popover.md), which opens on a tap, a
  click, `Enter` or `Space`.

<GhostExample id="hover-card/touch" />

Each name is a link with a hover card, the review status stays on the page, and
**Details** opens the same details in a popover. The button is there on every
screen, so nothing has to detect touch, and it also works on a laptop with a
touch screen. To show it only where there is a touch screen, hide it by default
and reveal it inside `@media (any-pointer: coarse)`.

## Advanced: headless composition

### Basic use

<GhostExample id="hover-card/basic" />

Use the headless parts when your application supplies the preview surface and
focus styling. The same delay, positioning, and dismissal behavior applies.

### Styling hooks

<!-- @generated docs-api:styling/ghost-hover-card begin -->

<!-- Source: styling in packages/vue/manifests/ghost-hover-card.manifest.json, packages/vue/manifests/ghost-hover-card-content.manifest.json, packages/vue/manifests/ghost-hover-card-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component               | Hook                  | Description                                                                                                                                                      |
| ----------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostHoverCardContent` | `data-state="open"`   | Applied on data-state while mounted and open.                                                                                                                    |
| `GhostHoverCardContent` | `data-state="closed"` | Applied on data-state while the surface plays its exit motion after logical close; the surface is also inert with inline pointer-events: none until it unmounts. |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-hover-card end -->

## API

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-hover-card begin -->

<!-- Source: packages/vue/manifests/ghost-hover-card.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop            | Type      | Default | Description                                                                  |
| --------------- | --------- | ------- | ---------------------------------------------------------------------------- |
| `closeDelay`    | `number`  | `300`   | Milliseconds before hiding after hover/focus leaves the trigger and content. |
| `closeOnEscape` | `boolean` | `true`  | When `true`, `Escape` dismisses the open card via `useDismissableLayer`.     |
| `defaultOpen`   | `boolean` | `false` | Initial open state when `open` is omitted.                                   |
| `open`          | `boolean` | —       | Controlled open state. Omit for uncontrolled mode.                           |
| `openDelay`     | `number`  | `700`   | Milliseconds before showing after hover or focus begins.                     |

| Slot      | Slot props                           | Description                                                                 |
| --------- | ------------------------------------ | --------------------------------------------------------------------------- |
| `default` | `close: () => void`, `open: boolean` | Trigger and content parts plus optional custom UI reading the scoped state. |

<!-- @generated docs-api:vue/ghost-hover-card end -->

<!-- @generated docs-api:themes/ghost-hover-card begin -->

<!-- Source: packages/themes/manifests/ghost-hover-card.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostHoverCard` API, which it forwards.

<!-- @generated docs-api:themes/ghost-hover-card end -->

### `GhostHoverCard` (root)

Supports `openDelay`, `closeDelay`, and `closeOnEscape`. Emits `update:open` with
`(open: boolean)`. The default slot receives `{ open: boolean, close: () => void }`.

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

### `GhostHoverCardContent`

Keeps `visibility: hidden` until `useFloating().isPositioned` resolves. Sets
`role="dialog"`, `tabindex="-1"`, `data-part="content"`, `data-hoverable`,
`data-state="open"`, and `data-placement`. Interactive descendants are allowed.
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
  `openDelay` elapses moves on without entering the card.

## Specification

See [GhostHoverCard specification](/specs/hover-card) and
[ADR 0011](../adr/0011-overlay-primitives.md).
