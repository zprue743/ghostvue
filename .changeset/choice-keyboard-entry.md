---
'@ghostvue/vue': patch
---

Fix two keyboard paths. In a `GhostSelect` whose options were all replaced while it was open, the first arrow key now lands on the first option instead of skipping it. `GhostComboboxInput` and `GhostCommandPaletteInput` leave Shift+Home and Shift+End to the browser, so typed text can be selected.
