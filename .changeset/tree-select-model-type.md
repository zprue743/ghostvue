---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Narrow the `v-model` type of `GhostTreeSelect` to `string` when it has a string `default-value`, as on `GhostSelect`, so it binds to a `ref<string>` under `strictTemplates`. The new type `GhostTreeSelectModelValue` names the payload. Only types change.
