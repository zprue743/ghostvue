---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Support `vueCompilerOptions.strictTemplates` for native attributes and listeners. Every headless and themed component that renders an element now admits its host element's attributes and listeners (`id`, `name`, `placeholder`, `href`, `aria-*`, `@click`, and so on) in its public prop type, so strict templates report only real mistakes such as a misspelled prop. Runtime behavior is unchanged: these are still fallthrough attributes. Providers that render only their slot, such as `GhostDialog` and `GhostTabs`, do not admit them, because Vue has no element to put them on.

- New `GhostHostAttributes` and `GhostCustomAttributes` types in `@ghostvue/vue`. Augment `GhostCustomAttributes` (camelized keys such as `dataTestid`) to accept your own attributes on every GhostVue component, or set `vueCompilerOptions.dataAttributes: ["data-*"]` to skip checking `data-*` attributes everywhere.
- `@ghostvue/themes` types its `data-gradient` and `data-material` utility attributes on plain elements and on components, and exports `GhostGradientUtility`, `GhostMaterialUtility`, and `GhostThemedComponent`.
- Attribute values are now type-checked even without `strictTemplates`, as on native elements. A widened value can need a literal type, for example `h(GhostVisuallyHidden, { 'aria-live': 'polite' } as const)`.
- `GhostCheckbox`, `GhostSlider`, and the context menu, dropdown menu, and menubar checkbox items declare their props with types instead of runtime objects. Defaults and boolean handling are unchanged, and the menu checkbox items no longer log a development prop-type warning when `as` is a component, which their type already allowed.

Known gaps under `strictTemplates`: props meant for a component passed to `as` (pass them with `v-bind="{ variant: 'soft' }"` for now), and `v-model` on `GhostSlider` or `GhostSelect` bound to a narrower ref than the emitted union.
