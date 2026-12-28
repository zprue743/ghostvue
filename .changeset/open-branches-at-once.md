---
'@ghostvue/vue': patch
---

Fix a tree select that could open without its chosen item in view. Branches that are already open no longer grow while the list opens, so the list scrolls to the right place. A branch that the user opens still grows.
