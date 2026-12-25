---
'@ghostvue/vue': patch
---

Three `GhostCalendar` and `GhostDatePicker` fixes:

- Weeks start on the locale's first day in current browsers. Chromium showed Sunday first for every locale, while `Home` and `End` already used the right day.
- Holding or quickly repeating a key across a month change no longer drops key presses or scrolls the page.
- A date picker that has only `minValue` or `maxValue` opens on the month of that date instead of January 2024 with every day disabled.
