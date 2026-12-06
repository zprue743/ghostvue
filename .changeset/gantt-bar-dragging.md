---
'@ghostvue/vue': minor
---

`GhostGantt` bars can now be dragged. On an editable task, dragging a bar's body moves it and dragging its start or finish edge (`data-part="start-edge"` / `"finish-edge"`) resizes it, with the mouse, a pen, or touch (press and hold for 500 ms; an earlier swipe still scrolls). Drags snap to whole calendar days, stay inside `range`, preview the dates on the bar (`data-state="previewing"`), in the row's Dates text, and on its connectors, and scroll the chart near its edges. Release emits the same `editRequest` the Edit dates dialog produces for the same dates. `Escape` and interruptions cancel without emitting; a date change, removal, collapse, or read-only change by the app cancels and announces it.
