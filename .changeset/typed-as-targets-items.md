---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

More parts check the props of the element or component you pass to `as`, headless and themed, when `vueCompilerOptions.strictTemplates` is on. `<GhostDropdownMenuItem :as="RouterLink" to="/billing">` and `<GhostCard as="a" href="/runbook">` type-check without `v-bind`, and a missing or wrong prop of the target is a compile-time error.

New in this release: the items, checkbox items and radio items of the dropdown menu, context menu and menubar; tab triggers, toggle group items and segmented control items; select, combobox, command palette and listbox options; the select, combobox, tree select, color picker and command palette triggers; the combobox and command palette inputs; the calendar's previous and next buttons; `GhostTreeTrigger`, `GhostScrollSpyLink` and `GhostCard`.

Nothing changes at runtime. Three things can show up as new type errors:

- An attribute that the target does not have is rejected, such as `type` on an item with `as="a"`.
- The headless versions of these components are now generic. For them, replace `InstanceType<typeof GhostTabsTrigger>` with `GhostTabsTriggerExposed` for a template ref, or with `Parameters<typeof GhostTabsTrigger>[0]` for the props. From `@ghostvue/themes`, the same applies to `GhostSelectOption`, `GhostComboboxOption`, `GhostCommandPaletteInput`, `GhostCommandPaletteItem` and `GhostCommandPaletteTrigger`, whose exposed types are in `@ghostvue/vue`. The previous and next buttons of the calendar use `GhostCalendarPartExposed`. The other themed versions are not affected.
- The themed `GhostCard` no longer lists `effects`, which it always ignored. Use `interactive="spotlight"`.

A headless part used as the target of another part keeps its required props checked, for example a `GhostToggleGroupItem` without `value` inside a `GhostTooltipTrigger`.
