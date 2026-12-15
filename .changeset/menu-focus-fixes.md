---
'@ghostvue/vue': patch
---

Fix focus handling in `GhostDropdownMenu`, `GhostContextMenu`, and `GhostMenubar`.

- `Tab` and `Shift+Tab` from a dropdown or context menu move to the stop after or before the trigger. They used to continue from the end of the page, where the menu is portaled.
- Pressing a non-focusable area outside a menu returns focus to the trigger instead of losing it to the page body.
- A `select` handler that moves focus to another control keeps it there.
- A primary press on a context menu's own trigger closes the menu, and a second right-click keeps keyboard focus in the menu. After a long press, the next right-click opens the menu again.
- In a menubar with one enabled trigger, `ArrowLeft` and `ArrowRight` no longer move focus out of the open menu. When several menus start open, only the first stays open.
- Dropdown and menubar menus take their accessible name from their trigger unless you pass `aria-label` or `aria-labelledby`. Context menus still need an `aria-label`.
