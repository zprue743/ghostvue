---
'@ghostvue/vue': minor
---

New composable `useGhostHotkeys` for application keyboard shortcuts. Pass the same `keys` as to `GhostKbd` and a handler. One key press runs at most one handler: the one closest to focus, never one behind an open dialog. Shortcuts stay silent while someone types, while an input method composes text, and where a menu, list, tree, grid, button or open layer uses the key itself.
