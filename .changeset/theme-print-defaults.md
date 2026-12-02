---
'@ghostvue/themes': minor
---

Add print defaults to the theme CSS. Under `@media print`, a theme host with no `data-ghost-mode` (and any nested theme host that inherits it) uses the light palette and `color-scheme: light`, even when the system prefers dark. An explicit `data-ghost-mode` is kept in print and is the opt-out. Shadow tokens (`--ghost-elevation-*-shadow`, `--ghost-elevation-*-highlight`, and the `--ghost-action-*` shadows) drop to a transparent zero shadow, and the themed toast viewport and overlay surfaces (dialog, drawer, and command palette with their scrims, popover, hover card, tooltip, select, combobox, date picker, and dropdown, context, and menubar menus) are hidden. Generated palette sheets and `defineTheme()` output gain the same print block.
