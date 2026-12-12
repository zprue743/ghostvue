---
'@ghostvue/vue': patch
---

`GhostGantt` now cancels a move or resize at release, emitting no request and announcing that the task changed, when the application changed the task's schedule in its own `pointerup` handler. Before, the release could emit a request built from the dates captured at the press.
