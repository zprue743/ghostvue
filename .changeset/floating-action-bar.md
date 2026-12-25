---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostFloatingActionBar`, a bar of actions for a selection that stays in view while a card grid, file list or board scrolls: `<GhostFloatingActionBar :open="selected.length > 0" label="File actions">`. It announces itself without moving focus, never covers the item that has focus, and returns focus to your list when the selection ends, also after a confirmation dialog or a menu action. For a table, keep using the `#bulkActions` slot of `GhostDataTablePreset`.
