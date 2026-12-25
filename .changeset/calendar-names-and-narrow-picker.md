---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Two calendar and date picker fixes:

- Dates are named by the days the calendar shows. In a locale with a calendar of its own, such as `fa-IR` or a `-u-ca-hebrew` tag, the month heading, day names and date picker trigger used that calendar's month and day beside a Gregorian grid. They now use Gregorian names. Locales that only count years differently, such as `th-TH`, keep their own year.
- The themed date picker shows all seven days of the week on narrow touch screens. At 320px the last columns were cut off and had to be scrolled to. Days keep their 44px touch target. A themed calendar in a space narrower than a month now narrows its columns instead of overflowing.
