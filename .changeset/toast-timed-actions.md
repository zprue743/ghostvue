---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

A toast with an action can now dismiss itself: pass `duration` with the action, for example 10 seconds for an Undo. Without one it still stays on screen, and it never takes a time from `GhostToastProvider` or `useGhostToast()`. If you already pass a `duration` with an action, that toast stayed until now and logged `GHOST007`; it now times out. Error toasts still stay until dismissed.
