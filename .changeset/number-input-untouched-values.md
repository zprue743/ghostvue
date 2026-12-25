---
'@ghostvue/vue': patch
---

`GhostNumberInput` and `useGhostNumberInput` no longer change a value nobody edited. Tabbing through a field, or pressing Enter in it, used to parse the displayed text back into the model, so `0.126` shown as `13%` became `0.13` (even with `readonly`), and a value the app set during focus was overwritten by the old one.

Without typed text, focus, blur and Enter now emit nothing, a focused field shows the app's update, and arrow keys and buttons step from the exact value instead of its rounded display. A value outside `min` and `max` is no longer clamped on blur alone; edits and steps still clamp it. Unfinished typing is discarded if the field turns `readonly` or `disabled` before blur.
