---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostScheduler` gains three optional additions. `shadedIntervals` draws labeled spans behind the events, such as closed hours, lunch or holidays (part `shaded-interval`), and lists them as text after the zone label (part `shaded-list`), visible with the agenda and visually hidden with the timeline. They are display only, so events can still be moved there. New `SchedulerMessages` members: `shadedIntervals` and `shadedInterval`. The exposed `scrollToTime(instant)` puts an instant at the top of the timeline, or its day at the top of the agenda, without scrolling the page or moving focus; an app that implements `SchedulerExposed` itself, for example in a test double, needs the new method. `defaultSelectedEvents` turns selection on without binding `selectedEvents`. A new development warning, GHOST111, reports a shaded interval that does not end after its start. Without the new props, markup does not change. The scheduler recipe draws shaded times as a hatch, in forced colors too.
