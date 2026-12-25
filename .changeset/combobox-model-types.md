---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostCombobox` (headless and themed) emits a type that follows `multiple`: `string[]` with it, `string | undefined` without it. `v-model` now binds to a `ref<string[]>` under strict templates. `modelValue` and `defaultValue` accept what they did, so a `ref<string | string[] | undefined>` and handlers that take the wide type keep compiling. The new type is `GhostComboboxModelValue<Multiple>`.

- **Type break:** the headless `GhostCombobox` is now a generic component, so `InstanceType<typeof GhostCombobox>` from `@ghostvue/vue` no longer resolves. Type template refs with `GhostComboboxExposed`, and read props with `Parameters<typeof GhostCombobox>[0]`. `InstanceType` of the themed `GhostCombobox` still works.
- In `h()`, pass a type argument to get the narrowed payload, for example `h(GhostCombobox<true>, { multiple: true, … })`.
- A form reset no longer emits a `defaultValue` of the wrong shape, such as a string with `multiple`. That default never selected anything; a reset now emits the empty selection the form started with.
