---
'@ghostvue/themes': minor
---

Themed dialogs and drawers can keep their title and buttons in view while the content scrolls. Put `data-part="body"` on the element that should scroll and `data-part="footer"` on the one that holds the buttons, both as direct children of `GhostDialogContent` or `GhostDrawerContent`. Give the body a role and a name, and `tabindex="0"` when it holds only text. In a window lower than `30rem` the surface scrolls as a whole, as before. If a direct child already has one of these attributes, it gets the new layout; your own rules still win.
