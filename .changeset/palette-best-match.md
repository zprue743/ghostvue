---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostCommandPalette` has a new prop, `highlightFirst`: after typing, the first enabled item is highlighted, so Enter runs it without an arrow key first. It is off by default. Nothing is highlighted for an empty query or while `loading` is true, and an item that the person highlighted stays highlighted when only the items change. If you search on a server, set `loading` in your `search` handler before a delay of your own. `useGhostCommandPalette` takes the same option.
