---
'@ghostvue/themes': minor
---

Give themed form controls one width rule: intrinsic by default, fill inside `GhostField`, `block` forces full width.

- `GhostSelectTrigger` no longer sets `width: 100%`. It takes its label's width in toolbars, table cells and block containers, and still fills a `GhostField` or grid cell. A new `block` prop restores full width anywhere.
- A horizontal `GhostSlider` now fills a `GhostField`. Elsewhere it stays 12rem wide, and an `inline-size` from `class` or `style` now applies.
- `GhostNumberInput` puts `class` and `style` on a new frame around the whole control instead of the text input, so `inline-size` sizes the control. Other attributes still reach the text input. Rules that styled the text box through `class` should target `.ghost-number-input__input` beneath that class instead. Its default text box is about eight digits wide instead of the native 20 characters.
