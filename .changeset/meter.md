---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostMeter` and `useGhostMeter` for a measurement inside a known range, such as storage used or a battery level: `<GhostMeter :value="47" :max="50" :low="35" :high="45" :optimum="0" aria-labelledby="storage" />`. `low`, `high` and `optimum` work as on the native `<meter>` and pick the color of the themed bar. `valueText` can be a function, so the announced text can say the real number and the level. A value that can't be measured shows an empty track instead of a wrong `0`. Use `GhostProgress` for tasks that finish.
