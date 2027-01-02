---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
'@ghostvue/mcp': patch
---

The scheduler has a new look and moves smoothly, in every view.

- Events are soft bars with a strong edge at their start. Set `--ghost-scheduler-event-color` on an event, with a class or `data-*` attribute from `eventAttrs`, to give it a color of its own. Its text stays readable on any color, in light and dark.
- When your data changes, events and rows glide to their new place, and another view or range cross-fades. With reduced motion in the system, everything is in its place at once.
- An event of 15 minutes shows its title. An event under 7rem wide, as on a phone, shows its title over several lines and the rest in the panel that opens with the focus, so a time no longer breaks into single characters.
- A zone such as "UTC-6" stays in one piece, and text that does not fit ends with an ellipsis.
