---
'@ghostvue/vue': patch
---

Stop `GhostSelect` and `GhostCombobox` from remembering the label of every option that was ever listed. A long remote search kept them all in memory. The labels of selected options and of `defaultValue` still survive any number of searches, and the last 100 other removed labels are kept.
