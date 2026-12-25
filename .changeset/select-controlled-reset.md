---
'@ghostvue/vue': patch
---

Fix a single `GhostSelect` that kept its previous selection after a controlled `v-model` became `undefined`, for example after a native form reset without a `default-value`. The trigger now shows the placeholder, the named field submits an empty string, and `required` validation fails, matching the parent. A parent that declines the reset keeps its value, and an explicit `default-value` is still restored. Multiple selects are unchanged.
