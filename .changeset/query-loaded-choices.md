---
'@ghostvue/vue': minor
---

Query builder choice fields accept choices the app loads later. Set `partialOptions: true` on a choice field and `options` may start empty: any non-empty id applies, restores and saves, and its label appears once the app adds the option. Use it with a `GhostCombobox` in the `value` slot to search a long list of people or projects. The server that runs the filter has to check the ids.
