---
'@ghostvue/vue': minor
---

`GhostLineChart`, `GhostBarChart`, `GhostComboChart` and `GhostScatterChart` take
`getValueHref`, which gives a value an address. In the values table the value is then a
link, so it can be opened in a new tab or copied, and it works before the scripts have
loaded. It uses the `resolveLink` of `GhostConfigProvider`. A link emits no `activate`,
and is a Tab stop while the table is open. The plot does not change, so go to the same
address in `activate`.
