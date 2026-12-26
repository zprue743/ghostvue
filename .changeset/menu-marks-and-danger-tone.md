---
'@ghostvue/themes': minor
---

Themed menus look different: in `GhostDropdownMenu`, `GhostContextMenu`, `GhostMenubar` and their submenus, a checked checkbox item now shows a check, a checked radio item a dot, and a submenu trigger a chevron. Labels of checkbox and radio items move in by one icon, checked or not. If your app draws its own mark, put it in a direct child with `data-part="item-indicator"`, or `data-part="expand-indicator"` on a submenu trigger, and the default one goes away. To remove a mark, set `content: none` on the item's `::before` or the submenu trigger's `::after`. If your app already paints that pseudo-element, remove its rule. Headless menus do not change.

`GhostDropdownMenuItem`, `GhostContextMenuItem` and `GhostMenubarItem` take `tone="danger"` for an item that deletes or cannot be undone. Its text keeps enough contrast while the item is hovered.
