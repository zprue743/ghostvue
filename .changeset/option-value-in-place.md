---
'@ghostvue/vue': patch
---

`GhostComboboxOption` and `GhostSelectOption` now follow a `value` that changes in place, as happens in a `v-for` keyed by index or a recycled virtual row. Before, the combobox could highlight nothing and select the option that used to be in that row, and the select's typeahead, disabled state and label used the old value.
