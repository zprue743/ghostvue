---
'@ghostvue/vue': minor
'@ghostvue/mcp': patch
---

Add the experimental `GhostDataGrid` component and `useGhostDataGrid` composable: an editable APG data grid over your own rows. It has one `Tab` stop, arrow-key, `Home`/`End`, `Ctrl+Home`/`Ctrl+End`, and `Page Up`/`Page Down` cell navigation (with right-to-left support), and a labeled single-line editor on editable cells. `Enter`, `F2`, or a second press opens the editor; `Enter` and `Tab` propose a changed value once through `editRequest`, and `Escape` or an outside press discards it. The app accepts an edit by updating `data`, where focus follows the edited cell through reorders, or rejects it with `cellErrors`, which are shown, described, and announced.

The MCP catalog includes the GhostDataGrid manifest, usage page, and examples.
