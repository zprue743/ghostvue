---
'@ghostvue/vue': patch
---

Type fix for render functions that pass explicit type arguments to the headless `GhostSelect` and `GhostSlider`. `h(GhostSelect<true>, …)` now requires `multiple: true`, `h(GhostSelect<false, string>, …)` requires a string `defaultValue`, and `h(GhostSlider<true>, …)` requires `range: true`. Without those props the component already emitted a different payload at runtime (strings instead of `string[]`, `undefined` after a native form reset, or a number instead of a tuple) than the handler's type promised, so this rejects code that was already wrong rather than breaking the API. Templates, which infer these type arguments from the same props, and calls without explicit type arguments are unchanged. Types only; the exported value is still the same component at runtime.
