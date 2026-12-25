---
'@ghostvue/vue': patch
---

Fix modal dialogs that made each other `inert` when they opened together. With two separate dialogs, or three nested ones, open on the first render, nothing on the page could be used. The innermost one, or the last of separate ones, now stays interactive, and closing it frees the one below.
