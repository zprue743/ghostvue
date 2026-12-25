---
'@ghostvue/vue': patch
---

`GhostRadioGroup` keeps its selection when its options are rebuilt in one update, for example when a list loads again with new keys or a list keyed by index is reordered. Before, an uncontrolled group lost the selected value, and a disabled option could become selectable. `unregisterItem` accepts the item's `getElement` function as an optional second argument.
