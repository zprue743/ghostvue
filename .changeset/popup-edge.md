---
'@ghostvue/vue': minor
---

Popups stay 8px away from the edge of the screen, or of a scrolling box that would cut them off, and flip when they would come closer on their own side. This holds for menus, submenus, lists, pickers, popovers, hover cards and tooltips, with and without a theme. `true` for `flip` and `shift` now includes the 8px. `false` and an options object work as before: `:flip="{ padding: 0 }"` with `:shift="{ padding: 0 }"` brings the old position back. `useFloating` does not change.
