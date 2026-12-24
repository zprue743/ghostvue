---
'@ghostvue/vue': patch
---

List the styling hooks that the Combobox parts already render in their `@ghostvue/vue` manifests: `data-part` and `data-state` on `GhostComboboxInput`, `GhostComboboxContent` (with its inner `listbox` part) and `GhostComboboxOption` (plus the `data-highlighted` attribute), `data-part` on `GhostComboboxEmpty`, `GhostComboboxGroup` and `GhostComboboxLabel`, and the visually hidden `announcer` live region on `GhostCombobox`. The Combobox page now shows each hook against the part that renders it. No runtime behavior changes.
