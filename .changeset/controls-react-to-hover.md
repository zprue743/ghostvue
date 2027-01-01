---
'@ghostvue/themes': minor
---

Everything that a click can use reacts to the mouse, as inputs, checkboxes, tabs and buttons already do:

- The circle of `GhostRadioGroupItem` and the thumb of `GhostSlider` get a light tint of their own color.
- The items of `GhostToggleGroup`, the segments of `GhostSegmentedControl` that are not chosen, and the triggers of `GhostAccordion` and `GhostCollapsible` get a light fill.
- Links in `.ghost-prose` get the hover color of `GhostLink`.

Disabled controls, the chosen segment and a trigger that is locked open do not react. Neither does anything after a tap on a touch screen. Nothing changes at rest.
