---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `emptyDescription` and `emptyActions` layout slots to `GhostDataTablePreset`. List them in `layoutSlots` to put a description and actions, such as a **Clear filters** button, in the empty-state row. The title still comes from `emptyTitle` at `emptyHeadingLevel`, so the row keeps one heading. Without the opt-in, the empty row is unchanged and a column with either id keeps its cell slot. The themed preset forwards both slots.
