---
'@ghostvue/vue': patch
---

Keep focus on the same option in `GhostListbox` when a list update shows it in another row, as with options keyed by index or options that all get a new `key`. Such an update also no longer logs a false GHOST031 warning about duplicate values.
