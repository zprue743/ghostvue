---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostToastProvider` takes `swipe-to-dismiss`. With it on, a sideways swipe with a finger or a pen dismisses a toast, and the countdown waits while the toast is moved. It is off by default. `pauseReasons` can now contain `'swipe'`, so code that handles every reason sees a new value.
