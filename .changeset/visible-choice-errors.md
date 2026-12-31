---
'@ghostvue/themes': minor
---

An invalid checkbox, checkbox group, radio group and switch now look invalid: a thicker edge in the danger color. A checked box is hollow, and a switch that is on has a light line inside the edge, so the error shows without color too. In forced colors the thicker edge shows it. Disabled controls don't show one. It works in `GhostField`, with `invalid` on a group, and with `aria-invalid="true"` on a checkbox or a switch.
