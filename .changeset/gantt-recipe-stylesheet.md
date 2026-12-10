---
'@ghostvue/themes': minor
---

Add the opt-in `@ghostvue/themes/recipes/gantt.css` recipe for the headless `GhostGantt`. Imported next to a palette and the shared base, it themes a chart inside `.ghost-theme` or `.ghost-themed-scope` from its documented hooks: the grid, bars, milestones, connectors, the today line, and the selected, previewing, invalid, clipped and dangling states, with density-aware defaults for `--ghost-gantt-day-width` and `--ghost-gantt-row-height`, a narrow layout below a 40rem container width, forced-colors and reduced-motion support. It is not part of `default.css` and no import from `@ghostvue/themes` loads it, so charts that already carry consumer CSS look the same until the app imports it; every rule is in the `ghostvue-theme` layer with zero specificity, so consumer rules still win.
