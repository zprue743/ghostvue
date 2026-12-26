---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

A disabled part that renders as a router link no longer navigates. `<GhostDropdownMenuItem :as="RouterLink" to="/billing" disabled>` changed the route on click, because `RouterLink` reacts before the part does. The same is fixed for the other menu items, tab triggers, toggle group and segmented control items, select and combobox options, command palette items, the tree trigger, the calendar buttons, and the triggers and close buttons of dialogs, drawers, popovers, menus and fields. A middle click no longer opens the address of a disabled part either.

The tooltip, hover card and context menu triggers are unchanged: `disabled` turns off the overlay there, and a link still works.
