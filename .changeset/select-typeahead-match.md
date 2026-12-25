---
'@ghostvue/vue': patch
---

`GhostSelect` typeahead now stays on an option while you type more of its label. Typing "be" in a list with Belgium and Benin used to jump to Benin. Repeating one letter now moves through the options that start with it, and a new letter searches on from the focused option, as in `GhostListbox` and the menus.
