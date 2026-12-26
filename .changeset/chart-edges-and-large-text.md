---
'@ghostvue/core': patch
'@ghostvue/vue': patch
---

Two chart fixes for phones and large text:

- `GhostLineChart`: a first or last point without a value no longer reaches past the plot, which could make a narrow page scroll sideways.
- `GhostLineChart` and `GhostBarChart`: a short chart with a fixed domain shows the domain's two ends when there is no room for two regular ticks. It could show one tick, or none.
