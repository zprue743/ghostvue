---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostSelect` can show its label and leave out its options before the list first opens. `getLabel` on `GhostSelect` (and in `useGhostSelect`) names a chosen value while no mounted option has it, so the server's HTML shows a name instead of an id. `lazy` on `GhostSelectContent` creates the options when the list first opens and keeps them after that. Development warns with GHOST300 when a lazy list has to show a raw value. A disabled `GhostSelectOption` is now marked as disabled in the server's HTML too, and not only after hydration.
