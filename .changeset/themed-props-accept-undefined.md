---
'@ghostvue/themes': patch
---

Themed components accept an explicit `undefined` wherever their `@ghostvue/vue` counterparts do. In an app that sets `exactOptionalPropertyTypes`, `v-model` on an empty ref was a type error on the themed `GhostScrollSpy`, `GhostInput`, `GhostPagination` and `GhostTagsInput`, and so was an undefined optional prop such as `label` or `value` on `GhostProgress`, `min` or `max` on `GhostNumberInput`, `dir` on `GhostTabs`, `GhostSegmentedControl` and `GhostToggleGroup`, or `name` on `GhostAvatar`, `GhostField` and `GhostSwitch`. Types only: nothing changes at runtime.
