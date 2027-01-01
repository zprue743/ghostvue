---
'@ghostvue/themes': minor
---

Text fields look like one family in every state:

- With focus, the ring of `GhostTagsInput` goes around the whole field instead of the text box inside it. A disabled one has the colors of a disabled `GhostInput`, and a disabled or read-only one no longer shows its placeholder.
- `GhostTextarea`, and with it `GhostMentionInput`, has the fill of `GhostInput`: darker in dark mode, and the same gray when it is read-only.
- An invalid `GhostDatePickerInput` or `GhostTimePickerInput` on its own has a danger border like other fields, without the pink fill and red text.
- The border of `GhostTextarea`, `GhostMentionInput`, `GhostTagsInput` and the frame of `GhostPromptComposer` gets stronger under the mouse, as on `GhostInput`.
- The triggers of `GhostSelect`, `GhostTreeSelect` and `GhostColorPicker` are never wider than their container. A long label ends with an ellipsis.
