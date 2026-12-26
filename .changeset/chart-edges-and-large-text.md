---
'@ghostvue/core': patch
'@ghostvue/vue': patch
---

Two chart fixes for phones and large text:

- `GhostLineChart`: a first or last point without a value no longer reaches past the plot, which could make a narrow page scroll sideways.
- `GhostLineChart` and `GhostBarChart`: a short chart with a fixed domain always has two ticks. When its height leaves no room for two regular ones, an end of the domain is a tick too. It could show one tick, or none.
