---
'@ghostvue/vue': patch
---

`schema` is optional on `GhostForm` and `useGhostForm`. A form without one hands over its `values` as `output`, with their type, and lets the browser apply its own rules such as `required`. `novalidate` now defaults to `true` only with a schema.
