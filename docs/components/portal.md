# GhostPortal

`GhostPortal` renders its slot somewhere else in the document, by default at
the end of `<body>`, so floating panels, notices, and dialogs escape an
ancestor's `overflow`, `transform`, and stacking context. It is a thin,
SSR-safe wrapper around Vue's `<Teleport>`: it renders no element, ships no
CSS, and has no themed version, so import it from `@ghostvue/vue`. The
built-in overlays already use it through their `portal` and `portalTo` props,
so most apps never import it directly.

## Activity tray

<GhostExample id="portal/activity-tray" />

Each **Copy link** button renders its notice through a `GhostPortal` declared
inside the list item, and the notice appears in the activity tray beside the
list. Check **Keep notices inline** to set `disabled`: the same notice, with
the same component state, moves back into the list item.

## Choose a target

`to` takes a CSS selector, an element, or `null`:

- **Default (`'body'`).** The content is appended to `<body>`, unless a
  [config provider](./config-provider.md#portal-target) sets another target.
  This is what the overlay components do, and `body` always resolves.
- **A selector.** The element must be in the document when the portal
  renders. When the target is rendered later in the same template, as the
  tray is in the example, set `defer` so the lookup waits until the current
  render has been mounted.
- **An element.** Pass a template ref. While the ref is still `null` the
  content stays inline, and it moves as soon as the element arrives, so no
  `defer` is needed.

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { GhostPortal } from '@ghostvue/vue'

const tray = useTemplateRef<HTMLElement>('tray')
</script>

<template>
  <GhostPortal :to="tray">
    <p>Saved.</p>
  </GhostPortal>
  <div ref="tray" role="region" aria-label="Activity"></div>
</template>
```

Changing `to` moves the content to the new target. Several portals with the
same target append in the order they move into it, and a portal nested in
another one always comes after it. Turning `disabled` off again moves the
content to the end of the target.

### A target that is not found

A selector that matches nothing when the portal renders, or that matches an
element rendered later in the same tree without `defer`, keeps the content
inline. In development the portal logs
[`GHOST123`](../warnings.md#ghost123) with the selector. Fix the selector,
render the target first, set `defer`, or pass the element. The selector that
failed is not retried on its own, even if a matching element appears later;
changing `to` looks the new selector up again.

## Render inline with `disabled`

`disabled` renders the slot where the portal is declared instead of in the
target. It is reactive: toggling it moves the same DOM nodes back and forth,
so component state and form values are kept. Browsers drop focus from an
element that moves, so do not toggle it while the content has focus. Use it
for a panel that should stay in flow on small screens, or for overlays that
must stay inside a container, such as a dialog that hosts its own popovers.

## Server rendering and hydration

The server never teleports. During server rendering and hydration the content
renders inline at the declaring position, so server HTML has it there and
`GhostPortal` never touches `document` or needs `ssrContext.teleports`. After
the client mounts, the content moves to the target in the next update. Design
for that move: do not rely on the content being inside the target in server
HTML, and keep styles that must apply in both places on the content itself
rather than on a target ancestor.

## Accessibility

`GhostPortal` adds no role, no ARIA attributes, and handles no keys. Moving
content changes document order, and that is what assistive technology and the
`Tab` order follow: teleported content is read and reached at the target's
position (by default the end of `<body>`), not where it is declared.

The overlay components handle this for you. When you use `GhostPortal`
directly, you own the rest:

- **Focus.** It does not move focus into the content, trap it, or return it to
  the trigger. Move focus yourself when the content needs it, or use an overlay
  component.
- **Relationships.** Add `aria-controls`, `aria-describedby`, or
  `aria-labelledby` between a trigger and the content when the pattern calls
  for them. ID references keep working after the move because the content
  stays in the same document.
- **Reading order.** Put content that is not focused in a target that makes
  sense where it is read, such as the named activity region in the example.
  To announce it, the target must be a live region that is already mounted
  before the content arrives.

## Styling

There are no styling hooks: no class, `data-part`, or `data-state`. Attributes
passed to `GhostPortal` are not rendered, because it has no element. Put
`class`, `id`, and ARIA attributes on the slotted content. A `<style scoped>`
block in the declaring component still applies to the content after it moves,
because the content keeps that component's scope attribute.

## API

Inside a [config provider](./config-provider.md), an unset `to` follows the provider's
`portalTo`.

See the [generated component references](/reference/) for the full contract
and executable examples.

<!-- @generated docs-api:vue/ghost-portal begin -->

<!-- Source: packages/vue/manifests/ghost-portal.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                | Default | Description                                                                                                                                                                       |
| ---------- | ------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defer`    | `boolean`           | `false` | Defer target lookup until after the current mount or update cycle so targets rendered later in the tree resolve.                                                                  |
| `disabled` | `boolean`           | `false` | Render slot content inline instead of teleporting.                                                                                                                                |
| `to`       | `GhostPortalTarget` | —       | Target CSS selector, DOM element, or null (disables teleportation) to teleport children into after mount. When not set, the nearest `GhostConfigProvider` decides, then `'body'`. |

| Slot      | Slot props | Description                                                                                                      |
| --------- | ---------- | ---------------------------------------------------------------------------------------------------------------- |
| `default` | —          | Overlay content to teleport to the target container once mounted (or render inline when disabled or during SSR). |

<!-- @generated docs-api:vue/ghost-portal end -->

The default slot is the only slot. There are no events, models, or exposed
members.

## Specification

See [GhostPortal specification](/specs/portal).
