---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostConfigProvider` takes `messages`, so an application states its translated strings once for every chart, board, code block, combobox, command palette, copy button, date-time picker, diff, file upload, form error summary, gantt, password input, query builder, scheduler, select, slider, tags input and time picker. Strings merge one by one over nested providers, and a component's own `messages` still win.
