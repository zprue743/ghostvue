---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Arrow keys, `Home` and `End` in `GhostAccordion` now skip items that your app hides, for example with `v-show`. Before, focus stayed on the header in front of a hidden item. `focus()` on the accordion skips hidden items too.
