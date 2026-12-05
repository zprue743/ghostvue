---
'@ghostvue/vue': minor
---

`GhostQueryBuilder` ships built-in choice, yes/no, date and number value
editors, also rendered by the `value` slot's `DefaultEditor`. Choice fields
use a `GhostSelect` (with `multiple` for "is any of" and "is none of") that
offers only active options; yes/no fields use a `GhostRadioGroup` with no
selection until one is picked; number fields use `GhostNumberInput`; date
fields use `GhostDatePicker`. "Is between" shows "From" and "To" controls,
and a range with one end blocks Apply with "Enter both dates." or "Enter both
numbers." and focuses the missing end. `0` and `false` are ordinary values,
and a cleared input removes the value. Date text that a picker has not
committed blocks Apply as pending. A retained value an editor cannot show
(such as a restored unparseable date) is printed next to it as the
`value-text` part. A native reset of the enclosing form does not change the
draft. Date popups carry the `ghost-query-builder-calendar` class.
