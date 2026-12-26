---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostBreadcrumb`, `GhostDatePicker`, `GhostNavigationShell`, `GhostNumberInput`, `GhostPagination` and `GhostStepper` take `messages` for their built-in names and texts, and `GhostConfigProvider` has a key for each of them. Their single-string props, such as `next-label`, still work and win over the same message. A date picker error that is already on screen now follows a new language.
