---
'@ghostvue/vue': patch
---

Live updates to `GhostBoard`, `GhostScheduler` and `GhostGantt` no longer disturb the user:

- `GhostBoard` stays where the user scrolled it when new `cards` arrive and the focused card has not moved. Every refresh used to scroll the board, and the page, back to that card.
- Focus stays on the card or agenda event when its focused **Move to…** or **Reschedule** button goes away because the record became read-only in place, or `requestMove` or `requestReschedule` was unbound. It used to fall to the page.
- `GhostGantt` announces a rejection that the app adds to a reactive `taskErrors` array in place, such as with `push()`. The message was shown on the row but never announced.
