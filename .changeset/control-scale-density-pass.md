---
'@ghostvue/themes': patch
---

Themed controls that set their own padding now follow the shared control scale, so they line up with buttons and inputs instead of standing taller. At the default density, `GhostSegmentedControl` and `GhostToggleGroup` tracks are 36px tall (was 68px), `GhostTabs` triggers 36px (was 50px), `GhostMenubar` triggers 32px (was 50px), the `GhostDatePicker` inputs and trigger 36px (was 44px), and the `GhostFileUpload` trigger and remove buttons 36px and 32px (was 44px). `GhostCalendar` days and month buttons are 32px squares (was up to 44px), which makes the date picker surface about 274px wide instead of 366px; its close button and status line now share one row above the month. `GhostScrollSpy` links are 32px tall (was 44px). All of these still grow to 44px on coarse pointers, and they follow `data-ghost-density`. To keep an earlier size, set `min-block-size` or padding on the part.
