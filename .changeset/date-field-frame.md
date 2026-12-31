---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

A date or time input and its button can share one frame. Put `GhostDatePickerInput` and
`GhostDatePickerTrigger`, or `GhostTimePickerInput` and `GhostTimePickerTrigger`, in a
`GhostInputGroup`. They take the size of the group and show one focus ring, and the popup
opens at the edge of the frame. Without a group they look as before, except that a trigger
with text uses the font of the theme.

The date editors of `GhostScheduler`, `GhostGantt` and `GhostQueryBuilder` use this frame. If
you import single recipes for them, add `@ghostvue/themes/recipes/input-group.css`.
