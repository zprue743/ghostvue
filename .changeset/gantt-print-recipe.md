---
'@ghostvue/themes': minor
---

The opt-in `@ghostvue/themes/recipes/gantt.css` recipe now styles `GhostGantt` for print. Under `@media print` the treegrid no longer scrolls or clips (`overflow: clip`, as wide as its rows) and prints every display row, the header row and Task column are no longer sticky, the Edit dates button and the start and finish edges are hidden, bar, milestone and cell fills print without background graphics (`print-color-adjust: exact`), a hover tint or focus ring left from the screen does not print, and rows shrink to two text lines when the app sets no `--ghost-gantt-row-height`.

Two new custom properties, `--ghost-gantt-window-start` and `--ghost-gantt-window-rows`, active only in print, let one chart print a window of its display rows under its own header, so a print preview with one chart per page repeats task names and date headings on every page. The recipe reads them and never declares them.

Apps that import the recipe print differently: consumer rules still win, so a block-size cap on the treegrid or root now needs `@media screen` to print every row, and with an explicit `data-ghost-mode="dark"` every cell prints its dark background because fills always print.
