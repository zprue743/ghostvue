---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Improve `GhostNumberInput`:

- Set `out-of-range="keep"` to keep a typed number beyond `min` or `max`, so that your form can explain it. The default still commits the nearest bound.
- Use the `decrement` and `increment` slots for your own icons in the buttons.
- Holding a button repeats the step.
- A step no longer moves a value the wrong way. With `max` at 100 and a value of 150, Increase gave 100; now it does nothing, and Decrease gives 100.
