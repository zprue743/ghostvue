# @ghostvue/eslint-plugin

## 0.11.0

No changes in this release.

## 0.10.0

### Minor Changes

- 4a693cd: Show which values a prop accepts when its type has a name. Component manifests (schema 1.4.0) list them in a new `values` field, for example `end`, `start`, `top` and `bottom` for `GhostDrawerSide`. MCP `get_component` answers show them in place of the type name, and the full answer has both. The ESLint rule `no-invalid-literals` now also checks props such as the `placement` of an overlay, so it can report a wrong value that it skipped before.

## 0.9.0

### Minor Changes

- fc706aa: The rules now offer corrections. A misspelled prop, slot, event, `v-model` or value gets the closest declared name, in the message and as an editor suggestion. A themed prop on a component from `@ghostvue/vue` gets a suggestion that imports the component from `@ghostvue/themes`. `eslint --fix` corrects `loading="false"` to `:loading="false"` and `@keyDown` to `@keydown`; both change what the app does, so look through the result.
- 5d1b7f7: Four new rules in `configs.recommended`. `ghostvue/no-unknown-events` reports a listener for an event that the component does not emit, such as `@open-change` on `GhostDialog`. `ghostvue/no-invalid-literals` reports a value that the prop does not accept, such as `variant="primary"` or `disabled="false"`. `ghostvue/require-accessible-name` reports an icon-only button without a name and components such as `GhostMeter` without a label. `ghostvue/no-deprecated` warns about deprecated components and props; there are none in this release. Existing apps can get new reports after the update.
- 25cf115: `ghostvue/no-unknown-props` now checks native attributes against the element that a component renders, so `checked` or `color` on `GhostButton` is reported. A component with a bound `as`, or whose element depends on its props, is still checked loosely. A prop that only the themed component has gets a message that names `@ghostvue/themes`.

### Patch Changes

- fda0f97: Links in lint messages open the page on [ghostvue.dev](https://ghostvue.dev/tooling/eslint-plugin) instead of a file on GitHub. The themed `GhostSelectTrigger` and `GhostComboboxTrigger` show the pointer cursor, like the date picker trigger. A disabled trigger keeps `not-allowed`.
- 64faf40: A themed app can import the table parts, `GhostDataTableViewport`, `GhostForm` with `useGhostForm`, and `GhostTooltipProvider` from `@ghostvue/themes`, next to the themed components they belong with. They are the same components as in `@ghostvue/vue`, so existing imports keep working and both can be mixed. In the themed mode of `@ghostvue/nuxt`, these names now come from `@ghostvue/themes`, and the ESLint plugin and the MCP server know the new imports.

## 0.8.0

### Patch Changes

- 2903acf: Stop `ghostvue/no-unknown-props` from reporting `xml:lang`, a native attribute, on GhostVue components.
- a333e23: The published package now includes its `CHANGELOG.md`, so release and migration notes can be read offline in `node_modules/@ghostvue/<package>/CHANGELOG.md`.

## 0.7.0

### Patch Changes

- d48cfef: Diagnostics for `GhostSubmenu`, its trigger and content, and `GhostTooltipProvider` now link to their own component pages.
- e56fdc6: Diagnostics for `GhostPortal` now link to its own component page instead of the component index.

## 0.6.0

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.0

No changes in this release.

## 0.2.0

### Patch Changes

- 739fbf3: Resolve themed compound parts such as `GhostTabsTrigger`, `GhostComboboxOption`, and `GhostAccordionTrigger` in MCP and ESLint. `get_component` with `package: "@ghostvue/themes"` now returns the `@ghostvue/vue` manifest a themed part shares instead of `NOT_FOUND`, and every lookup reports `exportPackage` and the valid `importPaths`. A themed manifest such as `GhostRadioGroup` now comes with its `inheritedManifest`, so one lookup shows both `size` and the inherited `v-model`. The ESLint rules check these parts when imported from `@ghostvue/themes` or `@ghostvue/themes/components`. Vue-only parts such as `GhostTableHeaderCell` still do not resolve from `@ghostvue/themes`. `@ghostvue/themes` adds a `GhostRadioGroupItem` manifest for the item's `size` prop.

## 0.1.0

### Minor Changes

- a6f527b: Initial public release of GhostVue: a Vue 3, headless-first component library
  with an optional theme layer, a Nuxt module, an ESLint plugin, and an MCP
  server for coding agents. The component packages need Vue `^3.5.0`;
  `@ghostvue/mcp` needs Node `>=22`. The five packages share one version and
  move together. `@ghostvue/themes` and `@ghostvue/nuxt` declare `@ghostvue/vue`
  (and Nuxt also `@ghostvue/themes`) as caret-ranged peer dependencies, so install
  `@ghostvue/vue` alongside them and keep a single copy in your app.

  - `@ghostvue/vue`: unstyled, accessible `Ghost*` components and `useGhost*`
    composables, including Button, Field, Input, Textarea, Number Input,
    Checkbox, Switch, Radio Group, Select, Combobox, Slider, Date Picker,
    Calendar, File Upload, Dialog, Drawer, Popover, Hover Card, Tooltip, Toast,
    Dropdown Menu, Context Menu, Menubar, Command Palette, Tabs, Accordion,
    Collapsible, Tree, Table, Data Table, Pagination, Breadcrumb, Toolbar, Toggle
    Group, Segmented Control, and layout and feedback primitives. Ships a
    `@ghostvue/vue/resolver` for `unplugin-vue-components` and a
    `@ghostvue/vue/manifest.json` collection of machine-readable component
    contracts.
  - `@ghostvue/themes`: themed wrappers for most of the components above, design tokens
    (`tokens.css`, `tokens.json`), the `default`, `calm`, `vibrant`, and `mono`
    themes in the `ghostvue-theme` cascade layer, and Node-only `defineTheme`
    (`@ghostvue/themes/define`) for custom themes.
  - `@ghostvue/nuxt`: Nuxt `^4.6.0` module that auto-imports headless components
    and composables by default, with opt-in themed wrappers and theme CSS.
  - `@ghostvue/eslint-plugin`: `no-unknown-props`, `no-unknown-slots`, and
    `no-undeclared-v-model` rules that check `Ghost*` template usage against the
    component manifests, enabled together by `configs.recommended`.
  - `@ghostvue/mcp`: read-only, offline Model Context Protocol stdio server
    (`ghostvue-mcp`) with `list_components`, `get_component`, `get_examples`,
    `search_docs`, and `get_tokens`. Responses carry a `manifestSchemaId` stamp
    that names the hosted schema
    `https://ghostvue.dev/schemas/v1/manifest.schema.json`.

### Patch Changes

- 3bd0364: Check components imported from `@ghostvue/themes/components` against the
  themed component contracts, the same as imports from `@ghostvue/themes`.
  Previously the rules skipped them.
- da68ec0: Clean up published package contents. `@ghostvue/themes` no longer ships
  compiled test files. `@ghostvue/themes`, `@ghostvue/nuxt`,
  `@ghostvue/eslint-plugin`, and `@ghostvue/mcp` no longer ship `.js.map` or
  `.d.ts.map` files, which pointed at `src/` files the packages do not include.
  `@ghostvue/vue`, `@ghostvue/themes`, `@ghostvue/nuxt`, and
  `@ghostvue/eslint-plugin` now include a README.
