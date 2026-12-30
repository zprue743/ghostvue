---
'@ghostvue/mcp': patch
'@ghostvue/themes': patch
---

- The compact answer of `get_component` says when a component renders no
  element, so a `class` on it goes nowhere.
- The manifest of the themed `GhostCalendar` names the `<div>` that it renders.
