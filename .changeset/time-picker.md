---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostTimePicker`, a field to type a time of day or pick it from a list. It reads times the way people write them, such as `230p` or `14:30`, in 12-hour and 24-hour locales, and asks for AM or PM instead of guessing. Bounds can run through midnight, `step` and `isTimeDisabled` limit the times, and the form entry is always `HH:mm`. `Time` and `parseTime` are now exported as values from both packages.
