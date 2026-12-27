---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostDatePickerContent` and `GhostTimePickerContent` publish the room they have as
`--ghost-date-picker-available-height` and `--ghost-time-picker-available-height`, so
that your own CSS can cap them. If you copied the private
`--_ghost-date-picker-available-height` or `--_ghost-time-picker-available-height`
from a theme recipe, rename it. Update both packages together.
