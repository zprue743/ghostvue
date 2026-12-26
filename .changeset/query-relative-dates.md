---
'@ghostvue/vue': minor
---

Query builder date fields accept relative dates such as "this week" or "the last 7 days". Add `during` to the `operators` of a date field, and choose the periods with `periods`. The filter stores the period, and the new `resolveQueryPeriod` gives its dates for the day you call today. `matchQueryExpression` needs the new `resolvePeriod` option to match such a rule. Schemas that do not list `during` are unchanged.
