---
'@ghostvue/themes': patch
---

Keep subtle text readable under Spotlight. On a surface or card with Spotlight, `--ghost-text-subtle` now has the color of `--ghost-text-muted`, also at rest. Over the glow it went down to 4.2:1 in the default theme and 3.9:1 in `vibrant` before. To keep the old color, set `--ghost-text-subtle: inherit` on the surface and check its contrast.
