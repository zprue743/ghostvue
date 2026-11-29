---
'@ghostvue/mcp': patch
'@ghostvue/eslint-plugin': patch
'@ghostvue/themes': patch
---

Resolve themed compound parts such as `GhostTabsTrigger`, `GhostComboboxOption`, and `GhostAccordionTrigger` in MCP and ESLint. `get_component` with `package: "@ghostvue/themes"` now returns the `@ghostvue/vue` manifest a themed part shares instead of `NOT_FOUND`, and every lookup reports `exportPackage` and the valid `importPaths`. A themed manifest such as `GhostRadioGroup` now comes with its `inheritedManifest`, so one lookup shows both `size` and the inherited `v-model`. The ESLint rules check these parts when imported from `@ghostvue/themes` or `@ghostvue/themes/components`. Vue-only parts such as `GhostTableHeaderCell` still do not resolve from `@ghostvue/themes`. `@ghostvue/themes` adds a `GhostRadioGroupItem` manifest for the item's `size` prop.
