---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostTree` can show checkbox rows. Set `checkable` with `selection-mode="multiple"`, and `indeterminate` on a `GhostTreeItem` that is partly checked. Items then have `aria-checked` with `true`, `false` or `mixed` in place of `aria-selected`, and triggers get `data-checked` for the box, which the theme draws. The application decides what a check on a parent covers; the `tree/checkboxes` example has a `cascade` to copy.
