---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

New `GhostConfigProvider`: set the locale, the writing direction and the portal target once for a part of the application. `provideGhostConfig` does the same from a script, also for a whole application, and `useGhostConfig` reads the merged values.

- `locale` reaches Calendar, Date picker, Number input, Gantt, Scheduler and both charts.
- `portalTo` reaches every overlay, headless and themed, and the toast viewport.
- `dir` is used for server markup and for overlays that teleport out of a right-to-left region. Arrow keys still follow the direction on screen.

A component's own prop always wins, and nothing changes without a provider. The `locale` and `portalTo` props now default to `undefined` and apply `'en-US'` and `'body'` last, so code that reads those defaults from a component's props object sees `undefined`.
