---
'@ghostvue/themes': minor
---

Where several options can be chosen, a chosen option in a themed `GhostSelect`, `GhostListbox` or `GhostCombobox` now shows a check at its end edge instead of a bar at its start edge. The lists of `GhostTransfer` and of a themed `GhostQueryBuilder` do too. Every option in these lists keeps the space, so labels do not move, also not from bolder text. If you draw your own mark, put it in a direct child of the option with `data-part="item-indicator"`: the default check and its space are then gone. Lists with a single choice keep the bar. Group names in the three lists are smaller, at 12px, and medium weight.
