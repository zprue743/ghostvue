---
'@ghostvue/vue': patch
---

`GhostSlider` no longer changes its value inside a disabled `fieldset`. Set `disabled` on the slider itself to also mark its thumbs as disabled and remove them from the tab order.
