---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostDrawerContent` gets the three focus props of `GhostDialogContent`. `initialFocus` returns the element to start at, `returnFocus` the element to go to on close, for example after the drawer deleted the row it was opened from, and `focusReady` holds focus back until late content is there. A drawer without them works as before.
