---
'@ghostvue/vue': patch
---

Fix dialogs and drawers that opened behind another one. The dialog that opens last is now on top wherever it is declared, so a confirmation declared before the dialog that opens it no longer opens behind that dialog. This covers every component built on the dialog parts: `GhostDialog`, `GhostDrawer`, `GhostCommandPalette`, `GhostDatePicker` and `GhostNavigationShell`.
