---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

A parent can clear `GhostRadioGroup` by setting its model to `undefined`. No radio is
checked then, the form submits nothing and GHOST001 is not reported. Before, the last
radio stayed checked. This is a visible change for an app that sets `undefined` and
relied on that.
