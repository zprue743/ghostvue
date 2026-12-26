---
'@ghostvue/vue': minor
---

`GhostBulletChart` shows one amount against a target, whole or in parts. It is a bullet chart with one segment and a stacked meter with several.

- One bar with a mark for the target and up to three shaded ranges behind it. A table below has every number and the difference in words, such as "13 remaining" or "3 over".
- A missing part is "No data" and marks the total incomplete. It is never drawn or counted as 0.
- Pass a capacity as `target`. `max` only ends the scale, and the same `max` makes several charts comparable.
- `details="hidden"` keeps the table for assistive technology when your app shows the numbers itself.
