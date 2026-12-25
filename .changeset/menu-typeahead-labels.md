---
'@ghostvue/vue': patch
---

Typing to find an item in a dropdown menu, context menu or menubar now ignores content marked `aria-hidden="true"`, so an item with a check mark or icon character before its label is found. A space typed as part of a label ("show s") no longer toggles the checkbox item that has focus.
