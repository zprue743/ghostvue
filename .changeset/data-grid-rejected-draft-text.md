---
'@ghostvue/vue': minor
---

`GhostDataGrid` and `useGhostDataGrid` can reopen a rejected edit from the text the user typed. `DataGridCellError` has a new optional `draftText?: string | undefined` field: while a cell's `cellErrors` entry carries it, opening that cell's editor starts from that text (read once at opening, used as given) instead of the current value, so a typo can be fixed instead of retyped. `Enter` or `Tab` on the untouched reopened text proposes it again, and replacing it with the stored value proposes once, so the application can remove the entry. Entries without `draftText` behave as before.

Upgrade note: `DataGridEditRequest` also has a `draftText` field. If your app builds entries by spreading the request, such as `{ ...request, message }`, those entries already carry `draftText`, the type check does not flag it, and after this release their editors reopen from the rejected text. To keep reopening from the current value, build entries from `rowId`, `columnId` and `message` only.
