---
'@ghostvue/vue': patch
---

`GhostLineChart` now handles data that refreshes while someone is using it:

- Focus on a button in the values table is no longer lost when the refresh moves or removes that button. It stays on the same value, or moves to the button that takes its place, or to the value in the plot when there is no button.
- The readout under a resting mouse stays open when the data refreshes.
- A value of `-0`, such as a negated count of 0, now reads "0" instead of "-0".
