---
'@ghostvue/vue': patch
---

Fix two `GhostToolbar` keyboard and naming defects.

- A fallthrough `aria-label` now names the toolbar when the `label` prop is unset; it used to be dropped, leaving the toolbar unnamed. `label` still wins when both are set, and `useGhostToolbar`'s `rootProps` leaves `aria-label` out instead of binding `undefined`.
- Arrow, Home, and End now move focus off a native checkbox item (for example a `GhostCheckbox`) and other button-like inputs (`button`, `submit`, `reset`, `image`, `color`, `file`). `useRovingFocus` used to leave those keys to every `<input>`, so arrows could reach a checkbox but not leave it. Text-entry, number, date and time, range, and radio inputs, `<textarea>`, `<select>`, and `contenteditable` keep the keys. This applies to every composite built on `useRovingFocus`.
