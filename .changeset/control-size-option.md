---
'@ghostvue/themes': minor
---

Add a `size` prop (`'sm' | 'md' | 'lg'`, default `md`) to themed `GhostSegmentedControl`, `GhostToggleGroup`, `GhostTabsList` and `GhostSelectTrigger`, so each lines up with a `GhostButton` or `GhostInput` of the same size in a toolbar. Height, label size and padding come from the shared `control.size.*` tokens in every density, `sm` and `lg` render `data-size` on the root, list or trigger, and touch screens keep a 44px target at every size. `@ghostvue/themes` exports the `GhostSegmentedControlSize`, `GhostToggleGroupSize`, `GhostTabsListSize` and `GhostSelectTriggerSize` types.

`GhostSelectTrigger` now consumes `size` instead of passing it through, so a component `as` host that declares its own `size` prop no longer receives it.

Two height fixes come with it. At device scale factor 2 in Chromium, a default segmented control or toggle group track is now 36px like the input beside it, not 37px. A `lg` `GhostInput` or tab trigger, and a default one in spacious density, no longer grows half a pixel or more past its control size: both now use the action label line height, as `GhostButton` does.
