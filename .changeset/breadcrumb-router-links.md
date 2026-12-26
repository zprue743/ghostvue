---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostBreadcrumbLink` goes through the `resolveLink` of `GhostConfigProvider`, like `GhostLink`. It applies to a link with a plain `href` and no own `as`, also inside `GhostBreadcrumbEllipsis`; `as="a"` keeps one link native. An ancestor is never marked as the current page unless you set `aria-current` on it. Following a link in the ellipsis list now closes the list and returns focus to the ellipsis.
