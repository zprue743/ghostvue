---
'@ghostvue/vue': patch
---

`GhostTree` stays reachable with Tab when the application hides its active item in place, for example with `v-show`, `hidden` or `inert`. The Tab stop moves to a visible item and returns when the hidden one is shown again. If the hidden item had focus, focus moves to the next visible item. `focusNode` no longer reports success for an item that cannot take focus.
