---
'@ghostvue/themes': minor
---

Add a `variant` prop to themed `GhostCollapsibleContent` and `GhostTabsContent`. The default `framed` keeps today's panel. `plain` removes the panel's border, corner radius, background, and padding, so a disclosure or tab panel can sit inside a `GhostCard`, a code block, or another surface that already draws a frame. Plain panels keep their focus behavior: a tab panel stays a tab stop with the same focus ring, and a collapsible panel lets focus rings on controls at its edge paint past it where the browser supports `overflow-clip-margin`. Collapsible open and close motion is unchanged. `@ghostvue/themes` exports the `GhostCollapsibleContentVariant` and `GhostTabsContentVariant` types.
