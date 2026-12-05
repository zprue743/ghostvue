---
'@ghostvue/vue': minor
---

Add `GhostQueryBuilder`, an experimental headless editor for saved, grouped
filters, with `useGhostQueryBuilder`, `defineQueryFields`,
`validateQueryExpression` and their types. It renders nested AND/OR groups
with NOT, adds and removes conditions with focus recovery, names every group,
condition and control, links issues to their controls, announces results in a
polite status region, and ships the text value editor plus the `value` slot
for app-supplied editors. Choice, yes/no, date and number editors follow in a
later release.
