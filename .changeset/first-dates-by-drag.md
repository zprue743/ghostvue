---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

In `GhostGantt`, people can drag in the empty row of an editable task without dates to
give it its first ones, in the `day` and `week` scales. On touch screens they hold a
finger on a day first. This is new without a prop: your `editRequest` handler gets the same request, with
the intent `schedule` and a span, that **Edit dates** already sends. The Gantt recipe
shows a crosshair over such a row.
