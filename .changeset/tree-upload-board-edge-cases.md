---
'@ghostvue/vue': patch
---

Three fixes for state that changes while a component is in use:

- `GhostTree`: when an item changes its `value`, for example from a temporary ID to the saved one, focus stays where it was and the children of a branch stay reachable with the keyboard. Update `expanded` in the same change to keep the branch open.
- `GhostFileUpload` ignores files dropped on it inside a disabled `fieldset`. Set `disabled` on the upload itself to also show the dropzone as disabled.
- `GhostBoard`: a control in a column heading, such as a button that moves the column, keeps focus when the columns are reordered. Focus used to fall to the page.
