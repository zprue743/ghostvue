---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostToggleGroup` and `GhostSegmentedControl` now render `data-orientation="horizontal"` or `data-orientation="vertical"` on the root, always present, and no longer render `aria-orientation`. ARIA does not allow `aria-orientation` on `role="group"`, so a vertical group failed axe (`aria-allowed-attr`, critical). Roles, names, pressed state, and arrow keys are unchanged. The themed recipes now select the vertical layout, the horizontal segment minimum, and both indicator axes on `data-orientation`, and both components have a registered vertical example.

Migration (breaking for these `experimental` components): CSS that selected `[aria-orientation='vertical']` on a `ghost-toggle-group` or `ghost-segmented-control` root should select `[data-orientation='vertical']`, and `:not([aria-orientation='vertical'])` becomes `[data-orientation='horizontal']`. Upgrade `@ghostvue/vue` and `@ghostvue/themes` together: an older themed stylesheet does not lay out a vertical group rendered by the newer headless component.
