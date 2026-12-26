---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostToggleGroup`, `GhostSegmentedControl` and `GhostAccordion` (headless and themed) emit a type that follows their props, so `v-model` binds to an ordinary ref under strict templates.

- `GhostToggleGroup`: one value or `undefined` for `single`, an array for `multiple`. `GhostAccordion`: `string | undefined` or `string[]`. `GhostSegmentedControl`: `undefined` only with `deselectable`.
- A toggle group or segmented control bound to a union such as `'list' | 'grid'` emits that union.
- Wide refs and handlers keep compiling. The new types are `GhostToggleGroupModelValue`, `GhostSegmentedControlModelValue` and `GhostAccordionModelValue`.
- **Type break:** the headless components are now generic, so `InstanceType<typeof GhostToggleGroup>` from `@ghostvue/vue` no longer resolves, and the same goes for the other two. Type template refs with `GhostToggleGroupExposed`, `GhostSegmentedControlExposed` and `GhostAccordionExposed`. `InstanceType` of the themed components still works.
