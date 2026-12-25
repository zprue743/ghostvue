---
'@ghostvue/vue': patch
---

Stop `GhostCombobox` and `GhostCommandPalette` from choosing an option that is no longer on the page. An app that replaced its options right after they first rendered, for example from local storage in `onMounted`, kept the old ones in the list: they were counted and Enter could choose them. `GhostSelect` had the same leftover entry, without a visible effect.
