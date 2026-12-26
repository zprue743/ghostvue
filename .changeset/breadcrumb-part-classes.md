---
'@ghostvue/vue': patch
---

Keep both classes when you pass a `class` to a breadcrumb part. `GhostBreadcrumb`, its list, items, separators and current page lost their own `ghost-breadcrumb-*` class and with it their theme styles, and `GhostBreadcrumbLink` ignored yours.
