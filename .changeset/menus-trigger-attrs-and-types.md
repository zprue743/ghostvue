---
'@ghostvue/vue': patch
---

Fix `GhostDropdownMenuTrigger` dropping a consumer `tabindex` or `role` on a native `<button>` or component host. A consumer value now wins on every host; without one, button and component hosts still get no added role or tab stop. `UseGhostContextMenuReturn` now types the `openAtPointer`, `pointerPosition`, and `virtualReference` members that `useGhostContextMenu` already returns.
