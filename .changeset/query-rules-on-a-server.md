---
'@ghostvue/core': minor
'@ghostvue/vue': minor
---

New package `@ghostvue/core`: the rules behind GhostVue components as plain functions, without Vue. Each part has its own import: `query`, `table`, `board`, `scheduler`, `gantt`, `diff` and `chart`. With `@ghostvue/core/query`, an API route can check a `GhostQueryBuilder` filter with `validateQueryExpression` and filter records with `matchQueryExpression`, and give the same answer as the screen. `@ghostvue/vue` now depends on this package and still exports everything it did.
