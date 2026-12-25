---
'@ghostvue/vue': minor
---

`GhostScatterChart` places every record by two of its numbers, to show a pattern and the records that break it. With `size-label` a third number sets the area of the mark, which makes it a bubble chart.

- Left and Right follow the x axis within a group. Up and Down go to the nearest x in another group, and back to the same point.
- The readout says how many more points are at the same place, and the arrow keys and the table reach each of them.
- `activate` hands back your own record, with its type.
- The axes fit the points and need not include 0. `x-domain` and `y-domain` fix them.
- Up to 500 points in up to 8 groups.
