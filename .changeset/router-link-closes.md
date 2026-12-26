---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

A menu item, `GhostDialogClose`, `GhostDrawerClose` or `GhostPopoverClose` that renders a router link, such as `<GhostDropdownMenuItem :as="RouterLink" to="/billing">`, now closes its menu or dialog when the link is followed. It navigated but stayed open. Calling `event.preventDefault()` in your own `select` or `click` listener still keeps it open.
