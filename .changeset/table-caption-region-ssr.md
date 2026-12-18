---
'@ghostvue/vue': patch
---

`GhostTable` with `containHorizontal` and a `GhostTableCaption` now names its scroll region with `aria-labelledby` in server HTML and in the first client render, instead of only after mount.
