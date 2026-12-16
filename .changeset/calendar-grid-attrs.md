---
'@ghostvue/vue': patch
---

Fix `GhostCalendarGrid` dropping consumer attributes. A `class`, `style`, `id`, `data-*`, or `aria-describedby` set on the grid now reaches the `role="grid"` element, and the consumer class is merged with `ghost-calendar-grid`. The grid role, part hooks, and the heading label stay component-owned.
