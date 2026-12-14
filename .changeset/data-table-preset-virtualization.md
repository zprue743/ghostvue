---
'@ghostvue/vue': minor
---

`GhostDataTablePreset` takes a `virtualization` prop (`{ rowHeight, rowHeightMode?, overscan?, initialRowCount?, label?, rowHasTabbable?, tabSearchLimit?, viewportAttrs? }`) that wraps only its table in a `GhostDataTableViewport`, so search, toolbar, and footer stay outside the scroll region. Its template ref now exposes `scrollToRow`, `scrollToOffset`, `getScrollOffset`, and `invalidateTabbableCache` for restoring a scroll position; without `virtualization` they do nothing and never scroll the page.

New `useGhostDataTableVirtualizer(table, options)` brings the same row virtualization to layouts built on `useGhostDataTable` without the `GhostDataTable` root. It returns `viewportProps`, `setViewportElement`, `focusCatcherProps`, `virtualItems`, `virtualRange`, row and header position props, and the scroll members. Development builds warn (GHOST070) when a preset scroll member is called without `virtualization`, and (GHOST071) when a standalone layout leaves out the focus catcher or does not render it last.
