---
'@ghostvue/themes': minor
---

Add `data-layout-fit` to the opt-in layout utilities. On a `data-layout="grid"` element with fewer items than columns that fit, such as a row of four KPI tiles on a wide page, it stretches the items across the row instead of leaving empty columns at the end. Items still wrap down to one column in a narrow container. The attribute is a switch: write it bare or bind a boolean. The opt-in `@ghostvue/themes/layout` types include it. Grids without the attribute do not change.
