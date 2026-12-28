---
'@ghostvue/vue': patch
---

`GhostScrollArea` keeps a return to the bottom, from `v-model:stuck` or `scrollToBottom()`, that comes while the browser still animates a key or wheel scroll upwards. The rest of that scroll no longer moves the view away again. New input on the area still releases it at once.
