---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostScheduler` gains `startCreate`. With it, people can draw a time span on an empty part of the timeline, with a mouse, a pen or a touch hold, and the app is called once with the snapped `SchedulerInterval` to open its own form. The scheduler still creates nothing. Drawing needs a pointer, so an app that passes `startCreate` must also have a control, such as a New appointment button, that opens the same form. The span is shown while it is drawn as a new part, `draft-interval`, which the scheduler recipe draws with a dashed outline, in forced colors too. Without the new prop, markup and behavior do not change.
