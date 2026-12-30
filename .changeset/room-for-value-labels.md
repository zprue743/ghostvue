---
'@ghostvue/vue': patch
---

Long value labels stay inside line, bar, combo and scatter charts: a value axis beside the plot is now as wide as its longest label needs, up to half of the width, or 40% for each side of a combo chart. A size that you set, such as `--ghost-line-chart-y-axis-width`, is still used as written. Charts above each other can start at different places when only one has long labels: set the same size on both.
