---
'@ghostvue/themes': minor
---

Spinners, loading buttons and progress without a value now turn at 700ms for every motion intensity above 0, instead of turning faster when an app lowers `--ghost-motion-intensity`. They still stop at 0. The band of an `active` progress bar moves evenly. A theme made with `defineTheme` needs its CSS generated again.
