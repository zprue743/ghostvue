---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostDataTable` and `useGhostDataTable` add opt-in query-wide selection for server-paged, server-filtered tables. Set `enableQuerySelection` (with `manualPagination` and `manualFiltering`) and bind `v-model:selection`: once the visible page is fully selected, `selectAllMatching()` turns the selection into `{ mode: 'query', query, excludedIds, matchCount, matchCountExact }`, a frozen snapshot of the committed filters plus the rows the operator unchecked afterwards, so a bulk action can send it to the server without downloading every matching id. New bindings and template ref members: `selection`, `selectedCount`, `selectedCountKind`, `canSelectAllMatching`, `selectAllMatching`, and `selectionAnnouncement`; `rowCountExact: false` marks an estimated total. A filter change clears a query selection. `GhostDataTablePreset` and `GhostDataTableTable` render a polite selection live region (localize it with `selectionAnnouncementLabel`), and the preset's `#bulkActions` slot gets `selection`, `excludedCount`, `selectedCountKind`, `canSelectAllMatching`, and `selectAllMatching`. The themed `GhostDataTable` forwards the new props, event, and exposed members.

Existing tables are unchanged unless they opt in. With `enableQuerySelection`, `selection` is the source of truth: `selectedRowIds` becomes a read-only projection that is `[]` in `query` mode, a bound `selectedRowIds` is ignored with a development warning (`GHOST044`), and `#bulkActions` `selectedCount` counts the whole query selection.
