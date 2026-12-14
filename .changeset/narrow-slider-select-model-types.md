---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Narrow the `v-model` payload of `GhostSlider` and `GhostSelect` so they bind to the ref you use under `vueCompilerOptions.strictTemplates`. Runtime behavior does not change.

- `GhostSlider` (headless and themed) is generic on `range` and emits the new `GhostSliderModelValue<Range>` type: a `number` without `range`, a `readonly [number, number]` with it, and `GhostSliderValue` when `range` is bound to a `boolean`. `modelValue` and `defaultValue` still accept `GhostSliderValue`, so wide refs keep compiling.
- `GhostSelect` (headless and themed) emits `string` instead of `string | undefined` when `default-value` is a string, because a native form reset then restores that string. `GhostSelectModelValue` and `GhostSelectProps` gain an optional second type parameter for the `defaultValue` type. Without a string `default-value`, the payload stays `string | undefined`.
- **Type break:** the headless `GhostSlider` is now a generic SFC, so `InstanceType<typeof GhostSlider>` from `@ghostvue/vue` no longer resolves. Type template refs with `GhostSliderExposed`, and read props with `Parameters<typeof GhostSlider>[0]`. `InstanceType` of the themed `GhostSlider` still works.
- In `h()`, pass a type argument to get the narrowed payload, for example `h(GhostSlider<false>, …)` or `h(GhostSelect<false, string>, …)`. Without one, `h()` types the handler with the wide union.
