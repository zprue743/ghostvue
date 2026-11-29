---
'@ghostvue/themes': minor
---

Themed `GhostScrollArea` keeps content clear of the scrollbar. The root now reserves the new `--ghost-space-inset-scrollbar` token (16px at every density) as `padding-inline-end` for `orientation="vertical"`, `padding-block-end` for `"horizontal"`, and both for `"both"`, so overlay scrollbars no longer draw over content. The space is present before content overflows, so nothing shifts when the scrollbar appears. Remove any padding you added only to clear the scrollbar; padding you set on the root replaces the reserved space.
