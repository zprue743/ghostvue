---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Popovers and hover cards longer than the room beside their trigger can be scrolled.
`GhostPopoverContent` and `GhostHoverCardContent` set
`--ghost-popover-available-height` or `--ghost-hover-card-available-height`, and
`data-overflow`. The themed recipes cap and scroll only `data-overflow="vertical"`.
Content that scrolls, also through your own CSS, is a `Tab` stop. Color pickers and
collapsed breadcrumbs follow. Tests that compare whole markup see the new property
and attribute.
