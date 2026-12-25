---
'@ghostvue/vue': patch
---

Tabs keep responding after their triggers remount (for example, when a `key` on the tab list changes) or when an index-keyed tab closes. Before, such a tab ignored clicks and lost the link to its panel. `GhostCommandPalette` items in an index-keyed list, and the Tab stop of a remounted `GhostSegmentedControl`, had the same problem and are fixed too.
