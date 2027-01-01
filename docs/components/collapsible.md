# GhostCollapsible

`GhostCollapsible` is an in-flow disclosure primitive: a trigger expands or
collapses associated content following the
[WAI-ARIA APG Disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).
Import `GhostCollapsible`, `GhostCollapsibleTrigger`, and
`GhostCollapsibleContent` from `@ghostvue/themes` for default trigger and panel
styling, as every example on the ordinary path below does. For unstyled use
from `@ghostvue/vue`, see
[Advanced: headless composition](#advanced-headless-composition).

## Release verification log

<GhostExample id="collapsible/release-notes" />

A controlled `v-model:open` disclosure toggles a verification checklist inside a
`GhostCard`. The slot props expose `{ open }` so the trigger label reflects the
current state, and the rows adapt to the preview width with
a container query.

The open panel comes right after its trigger, so the two share one frame. With a
grid or flex gap around them, wrap both in one element, or use the
[plain variant](#plain-variant).

## Replace the chevron {#disclosure-mark}

A themed trigger has a chevron at its end. It points down while the panel is
closed and turns when it opens, without motion if the reader asked for less. It
has no text, so the trigger keeps its name.

For a mark of your own, put it directly inside the trigger with
`data-part="expand-indicator"`. That removes the chevron:

```vue
<GhostCollapsibleTrigger>
  Delivery details
  <MyPlusMinus data-part="expand-indicator" aria-hidden="true" />
</GhostCollapsibleTrigger>
```

A trigger that is another themed control, such as `:as="GhostButton"`, has no
chevron. It keeps its own fill, border and text color.

## Show details in place {#in-flow-details}

<GhostExample id="collapsible/shipment-history" />

Press **Show scan history** to reveal the carrier scans. The table opens in the
page flow and pushes the delivery window below it down, rather than floating
over it. The trigger keeps focus, `aria-expanded` follows the state, and the
label switches between **Show** and **Hide** through the `open` slot prop.

Collapsing animates the panel's height first. The panel receives the native
`hidden` attribute only when that motion finishes, or at once under
`prefers-reduced-motion: reduce`. A test that checks the closed state should
wait for `hidden` rather than assert it right after the click; in Playwright,
`await expect(panel).toBeHidden()` retries until the transition ends. Set
`disableAnimation` on `GhostCollapsibleContent` when the panel must hide
immediately.

## Inside a card or code block {#plain-variant}

<GhostExample id="collapsible/build-output" />

The build card already draws a border and padding, so the panel sets
`variant="plain"` on `GhostCollapsibleContent`. A plain panel has no border,
corner radius, background, or inset padding of its own, and its content lines
up with the rest of the card. Opening and closing animate the same way as the
default `framed` panel, `hidden` is still applied after the close motion, and
focus rings on controls at the panel's edge stay visible where the browser
supports `overflow-clip-margin`. Keep the default `variant="framed"` when the
panel sits on the page by itself.

## Motion and reduced motion {#themed-use}

<GhostExample id="collapsible/themed" />

Importing from `@ghostvue/themes` loads `default.css`, styling
`.ghost-collapsible-trigger` and `.ghost-collapsible-content` with surface
tokens. Optional height transitions respect `prefers-reduced-motion`; set
`disableAnimation` on content to skip them entirely.

## Lay out the trigger and panel together {#shared-layout}

`GhostCollapsible` renders no element, so a `class` or `style` on it is dropped.
To space or align the trigger and the panel as one block, put an element of your
own inside it and style that. Use a `plain` panel when there is a gap, because an
open framed panel is drawn as the lower half of its trigger:

```vue
<template>
  <GhostCollapsible>
    <div class="details">
      <GhostCollapsibleTrigger>Show details</GhostCollapsibleTrigger>
      <GhostCollapsibleContent variant="plain">
        Ships from the north depot.
      </GhostCollapsibleContent>
    </div>
  </GhostCollapsible>
</template>

<style scoped>
.details {
  display: grid;
  justify-items: start;
  gap: var(--ghost-space-gap-sm);
}
</style>
```

## Accessibility

- Disclosure semantics: no `aria-haspopup`, no focus move on toggle.
- A control inside the panel, such as "Show less", can close it: focus then moves
  to the trigger instead of being lost. Focus elsewhere is never moved.
- Collapsed content is hidden with the native `hidden` attribute.
- Root and trigger `disabled` prevent activation.

## Advanced: headless composition {#advanced-headless-composition}

Use this section when your team brings its own design system. Import the same
parts from `@ghostvue/vue`; they keep the disclosure behavior and ARIA wiring
and render no visual treatment.

### Basic use

<GhostExample id="collapsible/basic" />

`GhostCollapsible` owns `open` via `useControllableState` and assigns
deterministic trigger/content ids via `useGhostId`. The content panel stays
mounted and uses the native `hidden` attribute when collapsed. The example's
short style block is a starting point to copy: it turns the trigger's marker and
frames the panel through the `[data-state="open"]` hook, and dims a disabled
trigger.

### Your own markup with `useGhostCollapsible` {#use-ghost-collapsible}

`useGhostCollapsible` from `@ghostvue/vue` holds the open state and gives you
two ids that match on the server and in the browser. You set the ARIA attributes:

```vue
<script setup lang="ts">
import { useGhostCollapsible } from '@ghostvue/vue'

const { isOpen, toggle, triggerId, contentId } = useGhostCollapsible()
</script>

<template>
  <button
    :id="triggerId"
    type="button"
    :aria-expanded="isOpen"
    :aria-controls="contentId"
    @click="toggle"
  >
    Advanced settings
  </button>
  <div :id="contentId" :hidden="!isOpen">Request timeout: 30 seconds</div>
</template>
```

It also returns `open` and `close`. To control the state, pass `open` and
`onOpenChange`; `defaultOpen` sets only how it starts.

### Styling hooks

<!-- @generated docs-api:styling/ghost-collapsible begin -->

<!-- Source: styling in packages/vue/manifests/ghost-collapsible.manifest.json, packages/vue/manifests/ghost-collapsible-content.manifest.json, packages/vue/manifests/ghost-collapsible-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                 | Hook                        | Description                                                                                                                                                                                                      |
| ------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostCollapsibleContent` | `data-part="content"`       | The disclosure panel.                                                                                                                                                                                            |
| `GhostCollapsibleContent` | `data-part="content-inner"` | Animation shell wrapping the slot, rendered only when the content carries data-themed on a block or component host so the theme can transition grid rows. A headless panel without data-themed never renders it. |
| `GhostCollapsibleContent` | `data-state="open"`         | Panel is expanded.                                                                                                                                                                                               |
| `GhostCollapsibleContent` | `data-state="closed"`       | Panel is collapsed.                                                                                                                                                                                              |
| `GhostCollapsibleContent` | `data-animation`: `off`     | On content when disableAnimation is true, so theme height transitions are skipped. Absent otherwise.                                                                                                             |
| `GhostCollapsibleTrigger` | `data-part="trigger"`       | The disclosure control (a native button unless as changes the host). Carries aria-expanded.                                                                                                                      |
| `GhostCollapsibleTrigger` | `data-state="open"`         | data-state while the panel is expanded.                                                                                                                                                                          |
| `GhostCollapsibleTrigger` | `data-state="closed"`       | data-state while the panel is collapsed.                                                                                                                                                                         |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-collapsible end -->

## API

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-collapsible begin -->

<!-- Source: packages/vue/manifests/ghost-collapsible.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type      | Default | Description                                        |
| ------------- | --------- | ------- | -------------------------------------------------- |
| `defaultOpen` | `boolean` | `false` | Initial open state when `open` is omitted.         |
| `disabled`    | `boolean` | `false` | Disables toggling on the trigger when `true`.      |
| `open`        | `boolean` | —       | Controlled open state. Omit for uncontrolled mode. |

| Slot      | Slot props                            | Description                                                             |
| --------- | ------------------------------------- | ----------------------------------------------------------------------- |
| `default` | `open: boolean`, `toggle: () => void` | Trigger and content parts plus optional custom UI reading scoped state. |

<!-- @generated docs-api:vue/ghost-collapsible end -->

<!-- @generated docs-api:themes/ghost-collapsible begin -->

<!-- Source: packages/themes/manifests/ghost-collapsible.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostCollapsible` API, which it forwards.

<!-- @generated docs-api:themes/ghost-collapsible end -->

### `GhostCollapsible` (root)

Emits `update:open` with `(open: boolean)`. The default slot receives
`{ open: boolean, toggle: () => void }`.

`GhostCollapsible` renders no element, so `class`, `style` and other attributes
on it have nowhere to go and are dropped. Put them on `GhostCollapsibleTrigger`
or `GhostCollapsibleContent`, or wrap `GhostCollapsible` in your own element for
layout. In development, passing them logs [GHOST124](../warnings.md#ghost124).

### `GhostCollapsibleTrigger`

Sets `type="button"` (when `as="button"`), `aria-expanded`, `aria-controls`,
`data-part="trigger"`, and `data-state="open" | "closed"`. Exposes
`{ element, focus, blur }`.

A `tabindex` you pass is kept on every host. Set `-1` when a widget such as a
grid or toolbar moves focus itself.

### `GhostCollapsibleContent`

Keeps the panel in the DOM with `hidden` when collapsed. Sets `data-part="content"`,
`data-state`, and `aria-labelledby` (pointing to the trigger unless
`aria-label` or `aria-labelledby` is provided). Exposes `{ element, focus, blur }`.

Set `lazy` to create the slot content when the panel is first opened and keep it
after that, for example in a long list of rows with heavy details. Leave it off
for text that search engines should read, such as an FAQ: closed content is then
missing from the server's HTML. To destroy content on close, put `v-if="open"` on
it with the root's slot prop.

The themed panel adds `variant`. `plain` renders `data-variant="plain"`;
the default `framed` renders no `data-variant`.

<!-- @generated docs-api:themes/ghost-collapsible-content begin -->

<!-- Source: packages/themes/manifests/ghost-collapsible-content.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostCollapsibleContent` API, which it forwards:

| Prop      | Type                  | Default    | Description                                                                                                                                                                                                                                                      |
| --------- | --------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant` | `'framed' \| 'plain'` | `"framed"` | Panel frame. `framed` draws the border, radius, and inset padding. `plain` draws none of them and no background, for a panel inside a surface that already frames it. Height motion and `hidden` timing are the same for both. The default omits `data-variant`. |

<!-- @generated docs-api:themes/ghost-collapsible-content end -->

## Specification

See [GhostCollapsible specification](/specs/collapsible).
