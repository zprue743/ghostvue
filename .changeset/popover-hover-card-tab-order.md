---
'@ghostvue/vue': patch
---

Fix keyboard focus movement for the default `portal: true` on `GhostPopoverContent` and `GhostHoverCardContent`: portaled content now takes the place right after its trigger in the `Tab` order, as inline (`portal=false`) content already did. `Tab` from the last stop of an open popover moves to the control after the trigger instead of leaving the page, `Shift+Tab` from the first stop returns to the trigger, and the popover stays open. Links and buttons inside a default hover card are now reachable with `Tab` from the focused trigger. Menus and `GhostSelect` share the same trigger-neighbor logic and now move focus to that neighbor without `preventScroll`, so an off-screen next control is revealed. No public API changes.
