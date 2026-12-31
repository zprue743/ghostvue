---
'@ghostvue/vue': minor
---

**Breaking for some TypeScript apps:** `onValueChange` of `useGhostCalendar` now reports a cleared date or range as `null`, not `undefined`, so an app that stores the report stays in control of the calendar. For a single date or a range, `calendar.modelValue.value` can be set to `null`, and still reads `undefined` when empty. A calendar for several dates still reports `[]`. Add `null` to the type of your handler and of the value it stores, and compare with `null` where you compared the report with `undefined`: TypeScript does not flag that comparison. `GhostCalendar` and the date pickers do not change.
