---
'@ghostvue/vue': patch
---

The first arrow key in a closed `GhostCombobox` now opens the list and highlights an option, as documented: the first one for `ArrowDown`, the last one for `ArrowUp`. Before, that key only opened the list, and a second press was needed. A test that presses `ArrowDown` twice to reach the first option now lands on the second one.
