---
'@ghostvue/vue': patch
---

A controlled `GhostSlider` now emits `update:modelValue` once for one track click instead of twice. During a drag it asks for each new value once, also when the parent declines the update.
