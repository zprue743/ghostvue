---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Added a ring shape for `GhostProgress`. Import `@ghostvue/themes/recipes/progress-ring.css` and set `data-shape="ring"`. `GhostProgress` also has a default slot for text inside such a shape, with `percent`, `value` and `max`, and sets `--ghost-progress-value` on its root for shapes you draw yourself.
