---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Long trees mount faster and select without a delay. While a `GhostTree` with many items mounts, it no longer checks every item again for each new one: a tree with 1,000 items takes less than half the script time. The `GhostTreeSelect` theme no longer makes the browser style a whole `GhostTree` again when one of its rows changes, and the style for loading buttons no longer costs time on every other element of the page.
