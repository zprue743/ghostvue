---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostTree`, `GhostCalendar` and `GhostDatePicker` emit a `v-model` type that follows the mode. `<GhostTree v-model="paths" selection-mode="multiple">` now binds to a `ref<string[]>`, and a range calendar to `{ start, end }`. The new types `GhostTreeModelValue`, `GhostCalendarModelValue` and `GhostDatePickerModelValue` name what is emitted. A ref with the wide type still works. A ref that does not fit the mode, or that cannot hold the `null` a cleared date picker emits, is now a type error.

The three headless components are generic, so `InstanceType<typeof GhostTree>` no longer resolves for them. Type a template ref with `GhostTreeExposed` or `GhostCalendarExposed` instead. The date picker exposes no members. The themed components keep `InstanceType`.
