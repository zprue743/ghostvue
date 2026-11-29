---
'@ghostvue/vue': patch
---

Fix `GhostTooltipProvider` briefly showing two tooltips when the pointer moves between adjacent triggers. Opening a tooltip now hides any other open tooltip in the same provider immediately instead of waiting for its `closeDelay`.
