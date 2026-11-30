---
'@ghostvue/mcp': patch
---

`get_examples` now serves `data-table/toolbar-date-range`, a themed DataTable example that filters invoices by issue date from start and end date pickers in the preset's `#toolbarEnd` slot. The issue-date column supplies `filterFn`, **Apply** commits the range through `setColumnFilter`, and clearing both dates commits `undefined` to restore every row.
