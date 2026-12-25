---
'@ghostvue/vue': patch
---

Fix a lost edit in `GhostDataGrid` inside a dialog or another focus trap. When the cell editor was the last stop, `Tab` threw away the typed text instead of proposing it through `editRequest`; `Shift+Tab` did the same from the first stop. Both now propose the text once, as they do outside a dialog.
