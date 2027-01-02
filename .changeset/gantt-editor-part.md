---
'@ghostvue/vue': minor
---

The Edit dates dialog of `GhostGantt` is a part of its own, `GhostGanttEditor`. A chart
that you arrange from the parts can leave it out and then loads no dialog, date picker or
calendar: 28.5 instead of 60.8 kB (gzip). `GhostGantt` includes it and works as before.

`useGhostGantt()` has `editing`, `openEditor(id)` and `closeEditor()`, to show an editor of
your own. Without any editor, a development warning (GHOST316) says that the dates of
editable tasks can't be changed by keyboard.
