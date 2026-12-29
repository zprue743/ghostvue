---
'@ghostvue/themes': patch
---

Pages restyle faster. `recipes/scheduler.css` no longer has a selector for the `style`
attribute, which made the browser match every rule again for each element whose inline
style changed, also outside the Scheduler. And elements are no longer tested one by one
for a loading `GhostButton` around them: a list of 1,000 options opens about 10% faster.
