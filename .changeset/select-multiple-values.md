---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
'@ghostvue/mcp': patch
---

Add `multiple` to `GhostSelect`. With the bare `multiple` attribute the model becomes a `string[]` kept in selection order: `Enter`, `Space`, or a click toggles an option and the list stays open, the trigger joins option labels (`messages.listSeparator`, default `', '`), and `GhostSelectValue`'s default slot receives `{ values, labels }`. With `name`, the select submits one form entry per selected value and nothing when empty, and native reset (including through the root `form` prop) restores a copy of `defaultValue`. Every change emits a new array; a controlled array is never mutated. Single-select behavior and markup are unchanged.

Type changes: `GhostSelect` (headless and themed) is generic over `Multiple`, inferred from the template, so existing single-value templates keep `string | undefined`. Render functions using `h(GhostSelect, …)` cannot infer it and see an `update:modelValue` payload of `string | string[] | undefined`. `GhostSelectContext` is now a union discriminated by `multiple`; narrow on `ctx.multiple === false` before assigning `selectedValue`. New exports: `GhostSelectValueInput`, `GhostSelectModelValue`, the single and multiple context types, and `UseGhostSelectReturn`. Changing `multiple` after mount logs `GHOST019` in development. New examples: `select/multiple-labels` and `select/multiple-form`.
