# Packed consumer fixtures

Source for `scripts/consumer-packed-smoke.mjs` (`pnpm consumer:packed`). Each
directory is copied into a scratch project outside the monorepo, given a
`package.json` that installs the packed `@ghostvue/*` tarballs with npm, and
exercised as an external consumer would. These files are not part of the
workspace build, lint, or typecheck; the consumer's own tools check them.

- `vite-app/`: Vite + Vue app using themed Field, Input, Select, Dialog, Drawer,
  and Toast from `@ghostvue/themes`. `src/FormRecipes.vue` adds the 0.2.0 form
  additions: CheckboxGroup, a Select with a bare `multiple` attribute, and the
  native fieldset and input group recipes. `src/DataRecipes.vue` adds the 0.3.0
  data additions: a headless GhostDataGrid estimate editor whose parent
  re-sorts rows on accept, and a themed DataTable with multi-sort.
  `src/ComponentRecipes.vue` adds the 0.4.0 components: a Listbox, a
  linear Stepper, radio and checkbox choice cards, a stick-to-bottom chat log,
  a code block with Copy, prose, the shared `size` option on SegmentedControl,
  ToggleGroup, TabsList and SelectTrigger, success and warning tones on
  InlineAlert and Progress, and a range GhostDatePicker inside GhostField and
  GhostForm.
  `src/App.vue` also lists each `cssVar` from the 0.4.0 `semanticTokens`
  export, so the build fails if the packed entry drops it. The
  production bundle is mounted in jsdom by `mount.mjs`, which reads each
  form's `FormData` after selecting, resetting, disabling, or clearing, drives
  the grid with the keyboard to check that focus follows the edited row, and
  Shift+clicks sort buttons to check the order and the announced ranks. For
  the 0.4.0 components it selects with the keyboard, clicks card text, grows
  and scrolls the chat log against a small scroll model (jsdom has no layout),
  copies through a stubbed Clipboard API, and submits a rejected stay. `opt-in.html` is a second page, built on its own with
  `GHOSTVUE_SMOKE_VARIANT=opt-in`, that uses the opt-in theme CSS path (one
  palette, `base.css`, and selected `recipes/*.css` with components from
  `@ghostvue/themes/components`); the smoke test compares both pages' CSS
  sizes.
- `nuxt-app/`: Nuxt app that relies only on `@ghostvue/nuxt` auto-imports.
- `eslint/`: flat config with `@ghostvue/eslint-plugin` and one valid and one
  invalid SFC.
