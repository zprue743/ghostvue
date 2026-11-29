---
'@ghostvue/mcp': patch
'@ghostvue/themes': patch
'@ghostvue/vue': patch
---

Lead the Breadcrumb, Link, Kbd, and InteractiveSurface guides with themed examples. `link/documentation-footer` now links to real in-app routes beside its new-tab and same-tab external links. `link/router` now imports `GhostLink` from `@ghostvue/themes`, and its manifest ownership moves from `@ghostvue/vue` to `@ghostvue/themes`. Each `interactive-surface/feature-tiles` tile now has a focusable link as its action. The tile and card styles in `interactive-surface/feature-tiles` and `interactive-surface/basic` now apply: the themed surface forwards `class` to an inner element, so scoped styles never matched it. `breadcrumb/basic` brings its own consumer CSS for an inline trail. The headless examples keep their IDs and move under an Advanced section of each guide.
