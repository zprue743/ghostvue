---
'@ghostvue/vue': patch
---

`GhostDiff`: lines copied in Firefox and Safari no longer run together, and Firefox
no longer leaves out the end of the last line when the drag ends beside it. The
`code` element of a line is now a block and ends with a `<br>`.
