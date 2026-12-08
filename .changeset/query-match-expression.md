---
'@ghostvue/vue': minor
---

Add `matchQueryExpression(expression, record, options?)`, the query builder's reference matcher for filtering records in the browser: `records.filter((record) => matchQueryExpression(builder.applied.value, record))`. `null` and an empty root match every record. A missing value, or a present value of the wrong type for the operator (an array, a date-time string, an impossible date), matches no value comparison, including `isNot`, `isNoneOf`, `notEquals` and `notContains`. `getValue` reads nested or converted values (default: the record's own property), and `compareText` customizes `equals`, `contains` and `startsWith` (default: case-insensitive); the negative text operators stay their complement. New types: `GhostQueryMatchOptions` and `GhostQueryPositiveTextOperator`. The function is tree-shakable, imports nothing from Vue and adds about 1 kB gzip to apps that import it.
