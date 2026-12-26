---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

`GhostDataTable` keeps focus on a control when its row changes place, for example when live data reorders the rows or a virtual table scrolls past the focused row. Before, focus could fall to the page.

In a virtual table with `rowHeightMode: 'measured'`, or with open detail rows, `scrollToRow` now ends on the row. Rows that turned out taller than their estimate could push it out of view, and a smooth scroll stopped soon after its start.
