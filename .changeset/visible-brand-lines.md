---
'@ghostvue/themes': patch
---

`defineTheme` makes `border.primary` and the borders of the status colors at least 3:1. With a light color such as `#ffd400` they were hard to see in light mode. Colors that were visible stay exact, and a `border.primary` in `overrides` is used as written.
