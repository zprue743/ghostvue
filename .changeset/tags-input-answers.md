---
'@ghostvue/vue': patch
'@ghostvue/mcp': patch
---

Three fixes in `GhostTagsInput`:

- Tags that load after the field show up. `const labels = ref<string[]>()` with an array set later left the field empty for good.
- When your update handler changes an entry, for example to lowercase or to five tags at most, the field clears the entry and announces the tag you kept. Before, the typed text stayed next to the new tag and nothing was announced.
- Pasting a list with one tag per line adds one tag for each line, also without `delimiters`. Before, the lines became one entry.
