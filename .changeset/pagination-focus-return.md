---
'@ghostvue/vue': patch
---

`GhostPagination` keeps keyboard focus in two more cases. When `disabled` is set while a page loads, the control that had focus gets it back once the pagination is enabled again. When `pageCount` shrinks and the focused page button goes away, focus moves to the current page instead of the top of the document. Focus that has moved elsewhere in the meantime is left alone.
