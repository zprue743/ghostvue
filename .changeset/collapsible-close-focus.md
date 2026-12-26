---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Closing a `GhostCollapsible` or `GhostAccordion` panel while focus is inside it, for example with a "Show less" button in the panel, now moves focus to the panel's trigger. Before, the browser dropped it to the page and a keyboard user started again from the top. Focus outside the panel is never moved. `GhostReasoning` and `GhostToolCall` do the same when your app closes them from code.
