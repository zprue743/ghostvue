---
'@ghostvue/vue': patch
---

List the styling hooks that the ContextMenu and HoverCard parts already render in their `@ghostvue/vue` manifests: `data-part` and `data-state="open"` on `GhostContextMenuContent`, `data-part` on `GhostContextMenuLabel`, `GhostContextMenuRadioGroup` and `GhostContextMenuSeparator`, `data-part` and `data-state` on `GhostHoverCardTrigger`, and the `content` part on `GhostHoverCardContent`. The Context Menu and Hover Card pages now show each hook against the part that renders it. No runtime behavior changes.
