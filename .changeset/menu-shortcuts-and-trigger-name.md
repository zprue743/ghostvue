---
'@ghostvue/vue': patch
---

Fix two gaps in the menu components. `GhostDropdownMenu`, `GhostContextMenu`, `GhostMenubar` and `GhostSubmenu` now leave arrow, Home and End keys pressed with Alt, Control or Command to the browser, so shortcuts such as Alt+Left (back) and Control+Home (top of page) work while a menu item or a menubar trigger has focus. An open dropdown or menubar menu also keeps its accessible name when its trigger is re-created, for example by a changed `key`.
