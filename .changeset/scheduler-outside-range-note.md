---
'@ghostvue/vue': minor
---

`GhostScheduler`'s Reschedule editor now shows a note when the draft starts outside the visible `range`, for example "Starts Wednesday, June 9 at 10:15 PM, outside the times shown." The note is announced once, politely, when a field commit makes it appear. It never blocks: Save sends the same request as before, and `requestReschedule` decides.

The text comes from a new `SchedulerMessages` member, `draftOutsideRange(proposed, format)`. The `messages` prop still accepts a partial object, and a partial object without the member shows the English default until you add a translation. An object typed as a complete `SchedulerMessages` gets a type error until it adds the member. Style the note through `data-scheduler-part="draft-outside-range"`.

A mouse press on Save or Cancel straight from a field is also no longer lost when leaving the field makes a note appear above the buttons.
