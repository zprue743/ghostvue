---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Themed date pickers, time pickers and tags inputs line up with the other controls:

- `GhostDatePickerInput`, `GhostDatePickerTrigger`, `GhostTimePickerTrigger` and `GhostTagsInput` accept `size` (`sm`, `md` or `lg`), exported as `GhostDatePickerInputSize`, `GhostDatePickerTriggerSize`, `GhostTimePickerTriggerSize` and `GhostTagsInputSize`. Set it on both the input and the trigger of a picker.
- `GhostDatePickerInput` accepts `block` to take the width that is left in its container. It never gets narrower than a date.
- **Visual change:** a themed `GhostTagsInput` with one row of tags, or none, is now as tall as a `GhostInput`, 36px instead of 48px, and its text has the size of an input's text.
- **Type break:** `size` on the themed `GhostDatePickerInput` no longer sets the native width in characters, so `:size="20"` is a type error. The theme sets the width, so the native width had no visible effect. The same goes for a number as `size` on the themed `GhostTagsInput`, whose text input fills the rest of its row.

`data-elevation` and `data-material` now work on a themed `GhostCard`, as they do on a plain element. Before, the card's own background, border and shadow won. The noise of the `glass` and `grain` materials now follows rounded corners.

A `data-size` attribute on `GhostTagsInput` is now set on its root instead of its text input.
