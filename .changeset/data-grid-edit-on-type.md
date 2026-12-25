---
'@ghostvue/vue': minor
---

`GhostDataGrid` and `useGhostDataGrid` take `editOnType`. With it, typing on an editable cell opens the editor with that character in place of the text, and `Delete` or `Backspace` opens an empty editor. `Enter` or `Tab` still proposes the edit and `Escape` still brings the value back. It is off by default. If your app uses single letters as shortcuts on the active row, skip `defaultPrevented` events before you turn it on.
