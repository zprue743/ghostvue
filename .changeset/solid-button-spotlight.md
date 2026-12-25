---
'@ghostvue/themes': patch
---

`interactive="spotlight"` is now visible on a solid `GhostButton`. The glow used to have the same color as the primary button, so nothing showed. Each solid tone now has its own glow color in every palette and in light and dark mode: `--ghost-action-primary-spotlight`, `--ghost-action-neutral-spotlight` and `--ghost-action-danger-spotlight`. The label keeps at least 4.5:1 contrast. `defineTheme` picks these colors for your palette, so generate your theme's CSS again to get them. Cards, `GhostInteractiveSurface` and the other button variants look the same.

A color you set with `--ghost-interactive-spotlight-color` is still used everywhere, unchanged. The stylesheets no longer declare that variable, so if your own CSS reads it, add a fallback: `var(--ghost-interactive-spotlight-color, var(--ghost-action-primary-bg))`.
