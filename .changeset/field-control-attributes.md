---
'@ghostvue/vue': patch
---

Fix how form controls take `GhostFieldControl` slot props and native attributes.

- `GhostComboboxInput` no longer renders native `required`. Inside a required `GhostField`, a `multiple` combobox blocked form submission even with values selected. The input keeps `aria-required`. If a required field was the only thing that blocked an empty combobox, set `required` and `name` on `GhostCombobox`, whose hidden input owns native validation.
- `GhostFieldDescription` is visible in server markup. A description placed before the control is also in the control's server `aria-describedby`.
- `GhostSlider` puts `aria-describedby`, `aria-invalid`, and `aria-required` on its thumbs instead of the root, and no longer renders `invalid` or `required` attributes.
- `GhostSlider` merges a string `style` instead of dropping it.
- `GhostSwitch` no longer renders `invalid` or `required` attributes. `required` becomes `aria-required="true"`.
- `GhostNumberInput` lets your `inputmode` replace the default `decimal`.
