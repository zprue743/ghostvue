---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

One `GhostHoverCard` or `GhostTooltip` can serve many triggers. Give each `GhostHoverCardTrigger` or `GhostTooltipTrigger` in a root a `triggerValue`; the content slot receives the active trigger's `value`, and the root slot receives it as `activeValue` while open. The open card or tooltip moves between the triggers without closing: a tooltip at once, a card after `closeDelay` so the pointer can cross other cells to reach it. A strip with hundreds of linked cells now needs one root instead of one per cell. See the [hover card](https://ghostvue.dev/components/hover-card#shared) and [tooltip](https://ghostvue.dev/components/tooltip#shared) guides.

A `tabindex` on either trigger now also reaches native buttons and component hosts, which dropped it before. Several triggers in one root without a `triggerValue` log `GHOST160` in development.
