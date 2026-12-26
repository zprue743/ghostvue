---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Toasts now fade out when they are dismissed, back toward the edge they came from. The dismissal is still complete at once: `toasts`, `onDismiss`, focus and the next waiting toast do not wait for the fade. A themed toast stays in the document for about 120 ms after that, so a test that expects it to be gone right away must wait. Toasts have a new `data-state` of `open` or `closed`. A headless toast fades out if your CSS gives `[data-state='closed']` a transition or an animation. With reduced motion a toast is removed at once, as before.
