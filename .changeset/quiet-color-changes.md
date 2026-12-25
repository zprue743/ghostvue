---
'@ghostvue/themes': patch
---

Honor reduced motion in the themed breadcrumb, code block, input, link, radio group, tabs and toggle group. Their color, border and focus ring changes still faded for a moment when the reader had asked for less motion. They now change at once, and the fades are unchanged for everyone else.
