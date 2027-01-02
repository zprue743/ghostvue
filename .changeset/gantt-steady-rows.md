---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Scroll a long `GhostGantt` more smoothly. With a `rowWindow`, rows and lanes are now in
elements that stay in the page, so a row that comes into view no longer restyles the whole
chart. On a slow computer a chart with 6,000 rows scrolls with twice as many frames a second.
CSS that selects `[data-part='treegrid'] > [data-part='row']` or
`[data-part='bars'] > [data-part='lane']` no longer matches in such a chart: write a space
instead of `>`. The treegrid has `data-empty` while the chart has no tasks.
