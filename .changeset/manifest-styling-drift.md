---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Align component manifests with the shipped markup. No runtime behavior or type changes.

- Tabs: the renderless `GhostTabs` no longer lists a `root` part; `GhostTabsList`, `GhostTabsTrigger` and `GhostTabsContent` list their `list`, `trigger` and `content` parts and the trigger and panel `active` / `inactive` states. The themed `GhostTabs` manifest documents its props, slot and these hooks, and no longer claims an exposed `element`.
- `GhostToggleGroup` and `GhostSegmentedControl` no longer list a `disabled` state the root never renders (group disabled is `aria-disabled`). The segmented control's `--ghost-segmented-*` variables are documented on the indicator part, where they are set, along with `data-indicator-visible`.
- `GhostCard` documents its spotlight hooks as `data-interactive` and `data-interactive-state` (absent without spotlight) instead of `data-state` values.
- `GhostField` lists the `required-indicator` part and drops the `control` part, which has no element. `GhostCombobox` lists the `closed`, `active` and `disabled` states and `data-highlighted`.
- The themed `GhostContextMenu` and `GhostMenubar` manifests now describe their props, slots, parts, states and accessibility instead of a placeholder, and the headless `GhostContextMenu` no longer lists a `root` part.
- The themed `GhostTabs`, `GhostRadioGroup`, `GhostSegmentedControl`, `GhostToggleGroup` and `GhostToolbar` manifests carry the same role, keyboard map and keyboard evidence as the headless components they wrap.
- `GhostToastViewport` lists the new `toast-viewport/inline-section` example.
