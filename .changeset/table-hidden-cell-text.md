---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Visually hidden text in a table cell no longer makes the page scroll. In a themed `GhostTable` with `contain-horizontal`, a hidden "Actions" header past the visible columns widened the page on a phone. In `GhostDataTableViewport`, hidden text in the rows could make the page as tall as the whole virtual table. Both scroll regions now contain it. A headless `GhostTable` has no stylesheet, so add `position: relative` next to your `overflow-x: auto`.
