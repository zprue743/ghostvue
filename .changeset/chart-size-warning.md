---
'@ghostvue/vue': patch
---

The line, bar and combo charts warn once in development when they get more values than they are made for: 8 series of 260 points for lines, and 8 of 60 for bars. They still draw every value. The guides state the element count, the render time and the time of a key press at half the supported size, at it and at double.
