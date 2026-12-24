---
'@ghostvue/vue': patch
---

List the styling hooks that the Calendar, DatePicker, ScrollSpy and CommandPalette trigger parts already render in their `@ghostvue/vue` manifests: `data-part` on every Calendar part and `data-state` on `GhostCalendarCell`, `data-part` and `data-state` on `GhostDatePickerInput` and `GhostDatePickerTrigger`, the `close`, `error-summary` and `status` parts on `GhostDatePickerContent`, `data-part` on the ScrollSpy list, item and link with `data-state="active"` on the item and link, and `data-state="closed"` on `GhostCommandPaletteTrigger`. `GhostCalendar`'s `root` part is now described as the visually hidden month announcer it is. The Calendar, Date Picker, Scroll Spy and Command Palette pages now show each hook against the part that renders it. No runtime behavior changes.
