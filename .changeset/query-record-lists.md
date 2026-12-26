---
'@ghostvue/vue': minor
---

Query builder conditions can test a list on a record, such as the labels of an issue. Add `includesAny`, `includesAll` or `includesNone` to the `operators` of a choice field, and the builder offers "includes any of", "includes all of" and "includes none of" with a multiple select. `matchQueryExpression` compares them with an array of strings. Schemas that do not list these operators are unchanged.
