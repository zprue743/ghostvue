---
'@ghostvue/vue': patch
---

`GhostScrollSpy` keeps the activated section active while a link click or `scrollTo()` scrolls to it, so sections passed on the way no longer flash as active. Tracking resumes when the scroll ends or as soon as the reader starts scrolling with the wheel, touch, keyboard, or a pointer.
