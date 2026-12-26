---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `enableRangeSelection` to `GhostDataTablePreset`. `Shift`+click or `Shift+Space` on a row checkbox then gives every displayed row since the last toggled one the same state, in one update, and a polite live region says how many rows changed. Localize that text with the new `messages` prop, or for the whole application with `messages.dataTablePreset` on `GhostConfigProvider`.

`toggleRowSelected` on `useGhostDataTable`, the root slot and the template ref, and `toggleSelected` on a slot row, take `{ range: true }` for the same result in your own composition.
