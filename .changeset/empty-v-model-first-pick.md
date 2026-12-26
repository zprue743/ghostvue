---
'@ghostvue/vue': patch
---

A `v-model` that starts `undefined` no longer logs `GHOST001` in development
when the user makes the first choice. This covers every component that can start
without a value, such as Select, Listbox, Tabs, RadioGroup and CheckboxGroup.
The warning still appears when your code sets a first value the component did not
report, or sets a value back to `undefined` where the component does not support
that. The `allowControlledAdoption` option of `useControllableState` has no
effect anymore and is deprecated.
