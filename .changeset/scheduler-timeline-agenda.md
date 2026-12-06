---
'@ghostvue/vue': minor
---

Add the experimental headless `GhostScheduler` for timed appointments the app owns. Events are `ZonedDateTime` instants shown in one labeled `timeZone`, in a `timeline` (a `grid` on an elapsed-time axis, so a clock-change day is 23 or 25 hours tall and a repeated hour appears twice with its offsets) or a compact `agenda` of headed days. Overlapping events sit in lanes and each row says what it overlaps. Editable events offer a Reschedule action in both views: a modal editor with Date and Start time fields that asks which occurrence a repeated typed time means and explains a time that does not occur. Save calls `requestReschedule` once with the original and proposed intervals in the display zone, keeping the elapsed duration, and the app answers accepted or rejected with a reason. Selection is controlled with `v-model:selectedEvents`. Dragging events is not part of this release. New development warnings GHOST097–GHOST106.
