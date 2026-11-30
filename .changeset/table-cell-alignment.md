---
'@ghostvue/themes': patch
---

Themed table cells now centre their content on the row, so plain text lines up with the label of a button, badge, or sort control in the same row, and sortable and plain column headers share one line. In the themed data table, the sort mark sits next to its label, header labels start on the same edge as the column's cell text, and the selection and expand columns are only as wide as their control. For rows of wrapping prose, set `vertical-align: baseline` or `top` on the cells.
