---
'@ghostvue/themes': patch
---

In forced colors (contrast themes), the selected segment of a themed
`GhostSegmentedControl` and a pressed themed `GhostButton` (`aria-pressed`) are
filled with the system highlight color. Before, only the text color told the segment
apart, and a pressed button looked like the others. A disabled selected segment is filled with the disabled gray.

A loading `GhostButton` no longer shows its label under the spinner there.
