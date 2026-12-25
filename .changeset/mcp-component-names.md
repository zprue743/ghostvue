---
'@ghostvue/mcp': patch
---

Find components by the name you type. `search_docs` now leads with a component's own page when the query names it, whether you write `DataTable`, `GhostDataTable`, `data-table`, or `data table`; before, design records and specs often came first. When `get_component` doesn't know a name but a close one exists, the error names it: `button` and `Buton` both answer "Did you mean GhostButton?".
