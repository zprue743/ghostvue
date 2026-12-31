---
'@ghostvue/vue': minor
---

**Breaking for some TypeScript apps:** `onValueChange` of `useGhostCalendar` now reports a cleared date or range as `null`, not `undefined`, so an app that stores the report stays in control of the calendar. `calendar.modelValue.value` can be set to `null`, and still reads `undefined` when empty. A calendar for several dates still reports `[]`. Add `null` to the type of your handler and of the value it stores. `GhostCalendar` and the date pickers do not change.
