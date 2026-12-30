---
'@ghostvue/themes': minor
---

A themed `GhostButton`, or a `GhostLink` with `appearance="button"`, that has only `aria-disabled="true"` now looks disabled. Use it for an unavailable button that must keep focus; your click handler still has to ignore the press. Loading buttons look as before. The move buttons of `GhostTransfer` follow. Remove your own workaround, such as `data-state="disabled"` on the button or CSS that dims `[aria-disabled='true']`.
