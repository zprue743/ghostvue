---
'@ghostvue/vue': patch
---

Fix the Tab stop of `GhostTabs`, `GhostToggleGroup`, and `GhostSegmentedControl` after a DOM change. When focus had left the list or group, adding or removing an item, or a `disabled`, `aria-disabled`, `hidden`, `inert`, `aria-hidden`, or `style` change inside it, moved the stop back to the last focused item instead of the selected one. `useRovingFocus` now keeps its remembered stop only while focus is inside the container or while that stop still holds `tabindex="0"`, so the reset to the selection holds and a `GhostToolbar` still returns to its last focused item.
