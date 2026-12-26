# GhostTooltipProvider

`GhostTooltipProvider` groups nearby `GhostTooltip`s so they share one open
delay, and moving from one trigger to the next shows the next tip at once. It
renders no element and has no styles. It is the same component in
`@ghostvue/themes` and `@ghostvue/vue`, so import it with your tooltips.

## Scan a toolbar {#scan-a-toolbar}

<GhostExample id="tooltip-provider/skip-delay" />

Hover **Undo** and wait for its tip. Then move to **Redo**: its tip opens at
once and the first one hides. Leave the toolbar for longer than 300 ms and the
next tip waits the full 700 ms again.

## Shared delays {#shared-delays}

- **`delayDuration`** (700 ms) is the open delay for every `GhostTooltip` in the
  group that does not set its own. A `delay-duration` on a tooltip overrides it
  for that tooltip. Without a provider, a tooltip also waits 700 ms.
- **`skipDelayDuration`** (300 ms) is how long after a tip closes the next one
  still opens with no delay. While a tip is open, moving the pointer to another
  trigger always skips the delay.

The provider does not set `closeDelay`. Each tooltip keeps its own, so a
pointer can still cross from a trigger to its tip.

```vue
<GhostTooltipProvider :delay-duration="400" :skip-delay-duration="200">
  <EditorToolbar />
</GhostTooltipProvider>
```

## One tip at a time {#one-tip}

When a tooltip in the group opens, by pointer, focus, or a controlled `open`,
every other open tooltip in the group hides immediately, without waiting for its
`closeDelay`, and emits `update:open` with `false`. A controlled tooltip whose
parent ignores that event stays open.

## Where to mount it {#where-to-mount}

Wrap the tooltips people scan together, such as a toolbar, an icon rail, or a
row of actions. The provider can be any ancestor of the `GhostTooltip` roots.

- **One group:** put the provider around that toolbar.
- **The whole app:** put one provider near the root to set a common
  `delayDuration`. Every tooltip below it then belongs to one group, so only
  one tip shows at a time across the app.
- **Nested providers:** a tooltip uses the nearest provider above it. An inner
  provider starts a separate group with its own delays, and does not inherit
  the outer ones.

Tooltips outside any provider work as before, each with its own timing.

## API

<!-- @generated docs-api:vue/ghost-tooltip-provider begin -->

<!-- Source: packages/vue/manifests/ghost-tooltip-provider.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                | Type     | Default | Description                                                                                                       |
| ------------------- | -------- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| `delayDuration`     | `number` | `700`   | Default open delay for descendant {@link GhostTooltip } roots that omit their own `delayDuration`.                |
| `skipDelayDuration` | `number` | `300`   | Milliseconds after a descendant tooltip closes during which the next pointer-driven show may skip the open delay. |

| Slot      | Slot props | Description                                |
| --------- | ---------- | ------------------------------------------ |
| `default` | —          | Tooltips that share the skip-delay window. |

<!-- @generated docs-api:vue/ghost-tooltip-provider end -->

The provider emits no events and exposes no methods.

## Accessibility

The provider adds no markup, roles, or keys. Names, descriptions, and `Escape`
belong to [GhostTooltip](/components/tooltip#accessibility).

Keyboard focus never skips the delay: a tooltip opened by `Tab` waits its
resolved open delay, even right after another tip closed. It still hides the
other open tip when it appears.

## Specification

See [GhostTooltipProvider specification](/specs/tooltip-provider).
