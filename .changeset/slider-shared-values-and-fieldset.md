---
'@ghostvue/vue': patch
---

Two `GhostSlider` fixes:

- Range thumbs that share a value can be pulled apart in either direction. A press or drag above the shared value moves the high thumb and one below it moves the low thumb. Before, the low thumb took every press, so two thumbs at the same value could get stuck.
- A slider inside a disabled `<fieldset>` now looks and reads as disabled: its thumbs leave the tab order and get `aria-disabled="true"`, as with the `disabled` prop. It already ignored the pointer and keys there.
