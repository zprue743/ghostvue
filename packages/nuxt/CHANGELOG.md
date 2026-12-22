# @ghostvue/nuxt

## 0.7.0

### Patch Changes

- Updated dependencies [378f661]
- Updated dependencies [1eb5e6a]
- Updated dependencies [e26d68f]
- Updated dependencies [f109764]
- Updated dependencies [5a15876]
- Updated dependencies [c560cee]
- Updated dependencies [4af865f]
- Updated dependencies [c560cee]
- Updated dependencies [5558a4f]
- Updated dependencies [8641e2f]
- Updated dependencies [6a3e96d]
- Updated dependencies [ccb8382]
- Updated dependencies [bc81c87]
- Updated dependencies [5367411]
- Updated dependencies [bb22956]
- Updated dependencies [5294afd]
- Updated dependencies [a0610dd]
- Updated dependencies [45d99a5]
- Updated dependencies [2b2d1b6]
- Updated dependencies [d7ac582]
- Updated dependencies [378f661]
- Updated dependencies [c174712]
- Updated dependencies [e56fdc6]
- Updated dependencies [e56fdc6]
- Updated dependencies [e2c7fa3]
- Updated dependencies [0d97938]
- Updated dependencies [0d97938]
- Updated dependencies [70393ad]
- Updated dependencies [70393ad]
- Updated dependencies [8f87b97]
- Updated dependencies [6053844]
- Updated dependencies [24223af]
- Updated dependencies [e56fdc6]
- Updated dependencies [21bfaad]
- Updated dependencies [e56fdc6]
- Updated dependencies [ccb8382]
- Updated dependencies [378f661]
- Updated dependencies [0946ca7]
- Updated dependencies [c629471]
- Updated dependencies [0d97938]
  - @ghostvue/vue@0.7.0
  - @ghostvue/themes@0.7.0

## 0.6.0

### Patch Changes

- Updated dependencies [2476e22]
- Updated dependencies [5763e8d]
- Updated dependencies [e84df80]
- Updated dependencies [a0b046a]
- Updated dependencies [1e855d6]
- Updated dependencies [1ca191a]
- Updated dependencies [dda4fb5]
- Updated dependencies [89ebffb]
- Updated dependencies [f20a65a]
- Updated dependencies [a7f664c]
- Updated dependencies [edd8764]
- Updated dependencies [fba8602]
- Updated dependencies [ca1a45e]
- Updated dependencies [95dbf24]
- Updated dependencies [069e28c]
- Updated dependencies [8a90107]
- Updated dependencies [c10377f]
- Updated dependencies [f874e41]
- Updated dependencies [c9a05c7]
- Updated dependencies [7c87e40]
- Updated dependencies [15bff36]
- Updated dependencies [ede67b9]
- Updated dependencies [15dbe2d]
- Updated dependencies [77b30da]
- Updated dependencies [d75cc12]
  - @ghostvue/vue@0.6.0
  - @ghostvue/themes@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [8403010]
- Updated dependencies [569fe68]
- Updated dependencies [95264ed]
- Updated dependencies [addb7d7]
- Updated dependencies [3beb7a9]
- Updated dependencies [e462284]
- Updated dependencies [4807f49]
- Updated dependencies [ac7deb0]
- Updated dependencies [6b9c45e]
  - @ghostvue/vue@0.5.0
  - @ghostvue/themes@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [12bec6c]
- Updated dependencies [428d660]
- Updated dependencies [c5bf52a]
- Updated dependencies [f0bcb68]
- Updated dependencies [3034f1d]
- Updated dependencies [e2119d4]
- Updated dependencies [63e94ca]
- Updated dependencies [c369659]
- Updated dependencies [259276b]
- Updated dependencies [5208209]
- Updated dependencies [9809bad]
- Updated dependencies [097f291]
- Updated dependencies [5445638]
- Updated dependencies [088bc06]
- Updated dependencies [2ec8ca6]
- Updated dependencies [e02c074]
- Updated dependencies [0d31dec]
- Updated dependencies [8fdc0be]
- Updated dependencies [163ddf5]
- Updated dependencies [ca171d0]
- Updated dependencies [d1b6da3]
- Updated dependencies [8e6ebea]
- Updated dependencies [81ff7a5]
- Updated dependencies [b2bf5c7]
  - @ghostvue/vue@0.4.0
  - @ghostvue/themes@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [c70efcb]
- Updated dependencies [21272c1]
- Updated dependencies [d54f91f]
- Updated dependencies [4e49b65]
- Updated dependencies [700b967]
- Updated dependencies [c141d8a]
- Updated dependencies [c825013]
- Updated dependencies [b36bf91]
- Updated dependencies [9db5db5]
  - @ghostvue/themes@0.3.0
  - @ghostvue/vue@0.3.0

## 0.2.0

### Patch Changes

- 5a5aed9: Overlays can now animate out. New `GhostPresence` and `useGhostPresence` keep a closing surface mounted with `data-state="closed"` only while its own CSS transition or animation runs, then unmount it. `GhostDialog`, `GhostDrawer`, `GhostCommandPalette`, `GhostPopover`, `GhostHoverCard`, and `GhostDatePicker` use it with no new props: `update:open`, trigger `aria-expanded`, focus return, `Escape` layering, scroll lock, and background `inert` still change the moment an overlay closes, and the departing surface is `inert` with `pointer-events: none`. Reopening mid-exit reuses the same element. Without exit CSS, overlays unmount in the same frame as before.

  Content and overlay parts of these hosts now report `data-state="closed"` while exiting (previously they only ever rendered `data-state="open"`), and their exposed `element` stays set until the node unmounts.

  `@ghostvue/themes` adds exit recipes for those surfaces and the Dialog, Drawer, and CommandPalette backdrops: a fade with the entry's travel reversed over `--ghost-motion-exit-duration`, or a fade only under reduced motion. Dialog and CommandPalette backdrops also fade in. Dialog and Drawer geometry and forced-colors rules no longer require `[data-state='open']`. Themed overlays now stay in the DOM for about 120ms after closing, so tests that expect them gone immediately should wait for removal.

  New development warning `GHOST014` reports a multi-root `GhostPresence` slot that never bound `setElement`.

- Updated dependencies [1324857]
- Updated dependencies [c2ff9c2]
- Updated dependencies [63c6d86]
- Updated dependencies [6456661]
- Updated dependencies [c63797d]
- Updated dependencies [5d9acb9]
- Updated dependencies [164a60b]
- Updated dependencies [7f47074]
- Updated dependencies [b27391e]
- Updated dependencies [62044e2]
- Updated dependencies [3581e10]
- Updated dependencies [5a5aed9]
- Updated dependencies [997f5fd]
- Updated dependencies [ad7283f]
- Updated dependencies [5cec06b]
- Updated dependencies [60f5bb8]
- Updated dependencies [57282cc]
- Updated dependencies [ebbc637]
- Updated dependencies [42a33c9]
- Updated dependencies [739fbf3]
- Updated dependencies [38620ff]
- Updated dependencies [7755938]
- Updated dependencies [c7a8069]
- Updated dependencies [a695cfe]
- Updated dependencies [a20c75b]
- Updated dependencies [5b278a2]
- Updated dependencies [e7e9625]
- Updated dependencies [79dc85e]
- Updated dependencies [7e3604b]
- Updated dependencies [f1cf6f5]
  - @ghostvue/vue@0.2.0
  - @ghostvue/themes@0.2.0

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

- da68ec0: Clean up published package contents. `@ghostvue/themes` no longer ships
  compiled test files. `@ghostvue/themes`, `@ghostvue/nuxt`,
  `@ghostvue/eslint-plugin`, and `@ghostvue/mcp` no longer ship `.js.map` or
  `.d.ts.map` files, which pointed at `src/` files the packages do not include.
  `@ghostvue/vue`, `@ghostvue/themes`, `@ghostvue/nuxt`, and
  `@ghostvue/eslint-plugin` now include a README.
- Updated dependencies [67fb75d]
- Updated dependencies [a6f527b]
- Updated dependencies [85e0a0d]
- Updated dependencies [3bd0364]
- Updated dependencies [60de400]
- Updated dependencies [9d5a12a]
- Updated dependencies [2897719]
- Updated dependencies [2117dff]
- Updated dependencies [da68ec0]
- Updated dependencies [28b4d28]
- Updated dependencies [93b82fa]
  - @ghostvue/vue@0.1.0
  - @ghostvue/themes@0.1.0
