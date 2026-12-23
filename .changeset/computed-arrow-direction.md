---
'@ghostvue/vue': patch
---

Horizontal arrow keys now follow the computed CSS `direction` in `useRovingFocus`, `GhostTabs`, `GhostSegmentedControl`, `GhostToggleGroup`, `GhostToolbar`, `GhostListbox`, `GhostCalendarGrid`, `GhostTree` and `GhostSlider`. Focus moves in the rendered order when a page is right-to-left through CSS alone or `dir="auto"`, and in a `dir="ltr"` calendar inside a right-to-left document. An explicit `dir` prop or option still wins. `GhostTree`'s `data-dir` also updates when an ancestor's `dir` changes after mount.

One case changes for apps: where CSS `direction` disagrees with the nearest `dir` attribute, the arrow keys now follow CSS.
