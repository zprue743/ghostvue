---
'@ghostvue/vue': patch
---

Fix the highlight in `GhostCombobox`. It is cleared when its option becomes disabled, so Enter can submit the form again (`GhostCommandPalette` clears it too), and a parent that refuses to open the list no longer leaves an option highlighted. `GhostComboboxInput` and `GhostCommandPaletteInput` also leave Ctrl+Home, Ctrl+End and Command+Up/Down to text editing.
