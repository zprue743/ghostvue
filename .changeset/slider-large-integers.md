---
'@ghostvue/vue': patch
---

`GhostSlider` keeps every step when its values are large, such as millisecond timestamps. It used to round to 12 significant digits, so an arrow key press on a slider from `1700000000000` with a step of 1 did nothing. Values now round to the number of decimals in `min` and `step`, and fractional steps stay free of floating-point noise.
