---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Long dropdown menus, context menus, menubar menus, submenus and combobox lists now stay inside the window and scroll.

- The themed recipes cap a menu or list to the room on the side it opened on. A menu that already fits looks the same.
- The arrow keys, `Home`, `End` and typeahead scroll the menu or list to the item they move to. The page does not scroll.
- Menu and submenu contents set `--ghost-menu-available-height` and `data-overflow` (`none` or `vertical`) while open, and `GhostComboboxContent` sets `--ghost-combobox-available-height`, so your own CSS can do the same without a theme.
- A submenu inside a menu that scrolls is positioned `fixed`, so its parent does not cut it off. If your own CSS puts `transform`, `filter`, `backdrop-filter` or `contain` on such a menu, set `portal` on `GhostSubmenuContent`.
