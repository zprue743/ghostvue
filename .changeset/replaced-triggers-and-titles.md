---
'@ghostvue/vue': patch
---

Keep the accessible name when a trigger or title is replaced while its panel is open, for example by a new `key` or a `v-if` and `v-else` pair. `GhostPopoverContent`, `GhostHoverCardContent`, `GhostCollapsibleContent` and `GhostAccordionContent` stay labeled by the new trigger. `GhostDialogContent` and `GhostDrawerContent` stay linked to the new title and description. Closing a popover, dialog or drawer with Escape or its close button also returns focus to the new trigger instead of dropping it to the page.
