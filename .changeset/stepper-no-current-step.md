---
'@ghostvue/vue': minor
---

`GhostStepper` and `useGhostStepper` take `null` as `modelValue`. With `navigation="none"` no step is then current, without a warning, for a job that has not started or is done.
