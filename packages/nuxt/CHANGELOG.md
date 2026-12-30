# @ghostvue/nuxt

## 0.11.0

### Patch Changes

- Updated dependencies [327743d]
- Updated dependencies [ff9fc23]
- Updated dependencies [36e66d1]
- Updated dependencies [a034661]
- Updated dependencies [d8f4f47]
- Updated dependencies [8ff0573]
- Updated dependencies [2a8a8f8]
- Updated dependencies [d43367e]
- Updated dependencies [6b413c9]
- Updated dependencies [ce51328]
- Updated dependencies [8a5fa6d]
- Updated dependencies [9dcb8cd]
- Updated dependencies [6b413c9]
- Updated dependencies [d8f4f47]
- Updated dependencies [018f306]
- Updated dependencies [75851af]
- Updated dependencies [6b413c9]
- Updated dependencies [dc40e48]
  - @ghostvue/themes@0.11.0
  - @ghostvue/vue@0.11.0

## 0.10.0

### Patch Changes

- Updated dependencies [4a693cd]
- Updated dependencies [fef54cb]
- Updated dependencies [dcf7bda]
- Updated dependencies [0e5a88d]
- Updated dependencies [221d89b]
- Updated dependencies [ec0ddef]
- Updated dependencies [6dc5209]
- Updated dependencies [4976cfb]
- Updated dependencies [4f7b027]
- Updated dependencies [4f7b027]
- Updated dependencies [1632857]
- Updated dependencies [3948ce3]
- Updated dependencies [9481f28]
- Updated dependencies [b3750c8]
- Updated dependencies [f271700]
- Updated dependencies [9481f28]
- Updated dependencies [d58e4c1]
- Updated dependencies [15c55e2]
- Updated dependencies [c15e056]
- Updated dependencies [f8e3e12]
- Updated dependencies [4ebe107]
- Updated dependencies [c6410ee]
- Updated dependencies [c1b0041]
- Updated dependencies [221d89b]
- Updated dependencies [6dc5209]
- Updated dependencies [4435ae5]
- Updated dependencies [90020d1]
- Updated dependencies [9481f28]
- Updated dependencies [d81d5a8]
- Updated dependencies [17828ac]
- Updated dependencies [1d3e61c]
- Updated dependencies [c82c9e4]
- Updated dependencies [4ebe107]
- Updated dependencies [ce138ff]
- Updated dependencies [b2cf376]
- Updated dependencies [61347cf]
- Updated dependencies [06154ce]
- Updated dependencies [5c8f66b]
- Updated dependencies [9c888d6]
- Updated dependencies [fef54cb]
- Updated dependencies [fef54cb]
- Updated dependencies [70026cf]
- Updated dependencies [fef54cb]
- Updated dependencies [e247200]
- Updated dependencies [c1b0041]
- Updated dependencies [4210564]
- Updated dependencies [86f09aa]
- Updated dependencies [1aafb89]
- Updated dependencies [433fe63]
- Updated dependencies [76b20e9]
- Updated dependencies [e31b579]
- Updated dependencies [e31b579]
- Updated dependencies [e247200]
- Updated dependencies [b53ae5d]
- Updated dependencies [ec0ddef]
- Updated dependencies [433fe63]
- Updated dependencies [433fe63]
- Updated dependencies [d58e4c1]
- Updated dependencies [a0f78c2]
- Updated dependencies [b5ed275]
- Updated dependencies [6e8dad8]
- Updated dependencies [47368ec]
- Updated dependencies [4435ae5]
- Updated dependencies [433fe63]
- Updated dependencies [ada1062]
- Updated dependencies [2eeff54]
- Updated dependencies [c6ba45d]
- Updated dependencies [d81d5a8]
  - @ghostvue/vue@0.10.0
  - @ghostvue/themes@0.10.0

## 0.9.0

### Minor Changes

- 232aa0c: `theme: { colorMode: true }` lets the `@nuxtjs/color-mode` module write
  `data-ghost-mode`, so a visitor's stored choice applies before the first paint.
  `links: true` renders each `GhostLink` inside the application as a `NuxtLink`,
  without `:as` on every link.
- da7c3d6: `css: 'auto'` loads the palette, the shared base and only the recipes of the
  themed components your templates use, instead of every recipe. The new `theme`
  option writes the palette, color mode and density on `<html>` in the server
  response, so the page does not flash in other colors.

### Patch Changes

- 64faf40: A themed app can import the table parts, `GhostDataTableViewport`, `GhostForm` with `useGhostForm`, and `GhostTooltipProvider` from `@ghostvue/themes`, next to the themed components they belong with. They are the same components as in `@ghostvue/vue`, so existing imports keep working and both can be mixed. In the themed mode of `@ghostvue/nuxt`, these names now come from `@ghostvue/themes`, and the ESLint plugin and the MCP server know the new imports.
- Updated dependencies [cf716aa]
- Updated dependencies [ebaf293]
- Updated dependencies [1acd766]
- Updated dependencies [ebaf293]
- Updated dependencies [ebaf293]
- Updated dependencies [94394b4]
- Updated dependencies [1acd766]
- Updated dependencies [b237c56]
- Updated dependencies [b237c56]
- Updated dependencies [b237c56]
- Updated dependencies [ebaf293]
- Updated dependencies [5970d35]
- Updated dependencies [8f8a7af]
- Updated dependencies [3eb1d92]
- Updated dependencies [84b3c3a]
- Updated dependencies [173eb5d]
- Updated dependencies [ea46d7a]
- Updated dependencies [173eb5d]
- Updated dependencies [173eb5d]
- Updated dependencies [173eb5d]
- Updated dependencies [f2e772f]
- Updated dependencies [b237c56]
- Updated dependencies [5382555]
- Updated dependencies [b237c56]
- Updated dependencies [b237c56]
- Updated dependencies [94394b4]
- Updated dependencies [b8d75c2]
- Updated dependencies [173eb5d]
- Updated dependencies [c379785]
- Updated dependencies [f440346]
- Updated dependencies [f440346]
- Updated dependencies [173eb5d]
- Updated dependencies [16505d0]
- Updated dependencies [f440346]
- Updated dependencies [ebaf293]
- Updated dependencies [62c04d6]
- Updated dependencies [52d8af7]
- Updated dependencies [b8d75c2]
- Updated dependencies [c8b9b2c]
- Updated dependencies [be9cbb0]
- Updated dependencies [ba9c713]
- Updated dependencies [ae6cb10]
- Updated dependencies [173eb5d]
- Updated dependencies [78482ce]
- Updated dependencies [78482ce]
- Updated dependencies [0257f5d]
- Updated dependencies [0c48796]
- Updated dependencies [ef56d32]
- Updated dependencies [e818865]
- Updated dependencies [3f9148d]
- Updated dependencies [173eb5d]
- Updated dependencies [173eb5d]
- Updated dependencies [7cbddd8]
- Updated dependencies [173eb5d]
- Updated dependencies [2a1d766]
- Updated dependencies [173eb5d]
- Updated dependencies [63ae59f]
- Updated dependencies [f244047]
- Updated dependencies [5b56be6]
- Updated dependencies [7fde6f0]
- Updated dependencies [58e32f9]
- Updated dependencies [c6f3774]
- Updated dependencies [94394b4]
- Updated dependencies [eb39272]
- Updated dependencies [ebaf293]
- Updated dependencies [ebaf293]
- Updated dependencies [4bb724e]
- Updated dependencies [7154187]
- Updated dependencies [468a598]
- Updated dependencies [173eb5d]
- Updated dependencies [51fd222]
- Updated dependencies [b40e16c]
- Updated dependencies [7790384]
- Updated dependencies [173eb5d]
- Updated dependencies [7154187]
- Updated dependencies [b237c56]
- Updated dependencies [850b412]
- Updated dependencies [bdc34c7]
- Updated dependencies [d92db7b]
- Updated dependencies [e86bcf9]
- Updated dependencies [27df64d]
- Updated dependencies [303d1b6]
- Updated dependencies [27df64d]
- Updated dependencies [27df64d]
- Updated dependencies [173eb5d]
- Updated dependencies [173eb5d]
- Updated dependencies [ebaf293]
- Updated dependencies [b237c56]
- Updated dependencies [ebaf293]
- Updated dependencies [b237c56]
- Updated dependencies [173eb5d]
- Updated dependencies [173eb5d]
- Updated dependencies [ebaf293]
- Updated dependencies [b237c56]
- Updated dependencies [173eb5d]
- Updated dependencies [3f0da77]
- Updated dependencies [ebaf293]
- Updated dependencies [173eb5d]
- Updated dependencies [b237c56]
- Updated dependencies [e0c4cd8]
- Updated dependencies [c6f3774]
- Updated dependencies [ebaf293]
- Updated dependencies [ebaf293]
- Updated dependencies [59254d5]
- Updated dependencies [5382555]
- Updated dependencies [5382555]
- Updated dependencies [5c1f18b]
- Updated dependencies [fda0f97]
- Updated dependencies [ebaf293]
- Updated dependencies [c002a0b]
- Updated dependencies [c7ac5ec]
- Updated dependencies [514f777]
- Updated dependencies [514f777]
- Updated dependencies [514f777]
- Updated dependencies [20292f6]
- Updated dependencies [e0c4cd8]
- Updated dependencies [c002a0b]
- Updated dependencies [d97fec4]
- Updated dependencies [b237c56]
- Updated dependencies [ebaf293]
- Updated dependencies [27742e0]
- Updated dependencies [b237c56]
- Updated dependencies [3eb1d92]
- Updated dependencies [d97fec4]
- Updated dependencies [7154187]
- Updated dependencies [ebaf293]
- Updated dependencies [7154187]
- Updated dependencies [c379785]
- Updated dependencies [c6f3774]
- Updated dependencies [3eb1d92]
- Updated dependencies [ebaf293]
- Updated dependencies [b02373b]
- Updated dependencies [ebaf293]
- Updated dependencies [94c68ab]
- Updated dependencies [e0611a7]
- Updated dependencies [1acd766]
- Updated dependencies [ebaf293]
- Updated dependencies [ea644e4]
- Updated dependencies [ea644e4]
- Updated dependencies [ea644e4]
- Updated dependencies [1140a35]
- Updated dependencies [ef02f4d]
- Updated dependencies [52d8af7]
- Updated dependencies [62c04d6]
- Updated dependencies [ebaf293]
- Updated dependencies [1dff37f]
- Updated dependencies [d97fec4]
- Updated dependencies [c6f3774]
- Updated dependencies [d6b827d]
- Updated dependencies [d6ab63d]
- Updated dependencies [173eb5d]
- Updated dependencies [2864a4d]
- Updated dependencies [b237c56]
- Updated dependencies [ebaf293]
- Updated dependencies [e378f1d]
- Updated dependencies [94394b4]
- Updated dependencies [e378f1d]
- Updated dependencies [a42ab86]
- Updated dependencies [6c6c9b5]
- Updated dependencies [e0611a7]
- Updated dependencies [9cb22ea]
- Updated dependencies [7e1a95d]
- Updated dependencies [173eb5d]
- Updated dependencies [b0f64a2]
- Updated dependencies [bd9416b]
- Updated dependencies [17b17a5]
- Updated dependencies [84b3c3a]
- Updated dependencies [52d8af7]
- Updated dependencies [cf4cb4d]
- Updated dependencies [20bc8ca]
- Updated dependencies [0c48796]
- Updated dependencies [039ebaf]
- Updated dependencies [a4c0281]
- Updated dependencies [8f8a7af]
- Updated dependencies [8f8a7af]
- Updated dependencies [b0f64a2]
- Updated dependencies [25cf115]
- Updated dependencies [9b2fb62]
- Updated dependencies [7f5af78]
- Updated dependencies [64faf40]
- Updated dependencies [173eb5d]
- Updated dependencies [173eb5d]
- Updated dependencies [782805f]
- Updated dependencies [ebaf293]
- Updated dependencies [ebaf293]
- Updated dependencies [782805f]
- Updated dependencies [ebaf293]
- Updated dependencies [e378f1d]
- Updated dependencies [ebaf293]
- Updated dependencies [46faaab]
- Updated dependencies [b237c56]
- Updated dependencies [173eb5d]
- Updated dependencies [b237c56]
- Updated dependencies [da79f27]
- Updated dependencies [173eb5d]
- Updated dependencies [e42f467]
- Updated dependencies [b237c56]
- Updated dependencies [52d8af7]
- Updated dependencies [bfc33b9]
- Updated dependencies [b0f64a2]
- Updated dependencies [e305401]
  - @ghostvue/vue@0.9.0
  - @ghostvue/themes@0.9.0

## 0.8.0

### Patch Changes

- 1ae3433: Fix the themed setup in the README. It now puts the theme on the `<html>` element, so dialogs, menus, tooltips and toasts are styled, and loads the base stylesheet on every page.
- a333e23: The published package now includes its `CHANGELOG.md`, so release and migration notes can be read offline in `node_modules/@ghostvue/<package>/CHANGELOG.md`.
- Updated dependencies [1180c2b]
- Updated dependencies [3babad0]
- Updated dependencies [c37776f]
- Updated dependencies [1e08276]
- Updated dependencies [a102b36]
- Updated dependencies [6509b46]
- Updated dependencies [e6ce8d6]
- Updated dependencies [c862d4c]
- Updated dependencies [29871bd]
- Updated dependencies [a17ba85]
- Updated dependencies [fc96b73]
- Updated dependencies [1c19ecd]
- Updated dependencies [ff2227c]
- Updated dependencies [dcaddc4]
- Updated dependencies [2e8942d]
- Updated dependencies [1c19ecd]
- Updated dependencies [f6500c1]
- Updated dependencies [dc63e23]
- Updated dependencies [69bb72a]
- Updated dependencies [195c841]
- Updated dependencies [195c841]
- Updated dependencies [e52bb62]
- Updated dependencies [de42db3]
- Updated dependencies [be901a9]
- Updated dependencies [ada9a32]
- Updated dependencies [a244b8c]
- Updated dependencies [0d1cf14]
- Updated dependencies [6509b46]
- Updated dependencies [43fc876]
- Updated dependencies [fec6884]
- Updated dependencies [8768c57]
- Updated dependencies [f6f24e7]
- Updated dependencies [2274adf]
- Updated dependencies [6e7316a]
- Updated dependencies [0968d13]
- Updated dependencies [c5189de]
- Updated dependencies [e50f3b6]
- Updated dependencies [a4734b6]
- Updated dependencies [5771244]
- Updated dependencies [25d02f0]
- Updated dependencies [5771244]
- Updated dependencies [9107e13]
- Updated dependencies [60c830d]
- Updated dependencies [238fe02]
- Updated dependencies [1a7b5b8]
- Updated dependencies [1c19ecd]
- Updated dependencies [65de4eb]
- Updated dependencies [7e8424b]
- Updated dependencies [6509b46]
- Updated dependencies [f85626a]
- Updated dependencies [31475a9]
- Updated dependencies [f6500c1]
- Updated dependencies [fec6884]
- Updated dependencies [6f50957]
- Updated dependencies [46fa229]
- Updated dependencies [cd4fc94]
- Updated dependencies [cefe678]
- Updated dependencies [cefe678]
- Updated dependencies [6010a76]
- Updated dependencies [2e8942d]
- Updated dependencies [651b28c]
- Updated dependencies [f6500c1]
- Updated dependencies [5771244]
- Updated dependencies [c8948d5]
- Updated dependencies [76e1452]
- Updated dependencies [90a3456]
- Updated dependencies [f6f24e7]
- Updated dependencies [5b3b1e0]
- Updated dependencies [1180c2b]
- Updated dependencies [25851e8]
- Updated dependencies [b8abcde]
- Updated dependencies [df9a400]
- Updated dependencies [e988ff2]
- Updated dependencies [4f22ffa]
- Updated dependencies [50277a6]
- Updated dependencies [92b1cc8]
- Updated dependencies [9a69ec3]
- Updated dependencies [1c19ecd]
- Updated dependencies [d068db7]
- Updated dependencies [579cafe]
- Updated dependencies [d6881bf]
- Updated dependencies [2e8942d]
- Updated dependencies [682b51e]
- Updated dependencies [a333e23]
- Updated dependencies [f6f24e7]
- Updated dependencies [eea086e]
- Updated dependencies [17f0dde]
- Updated dependencies [0a0691b]
- Updated dependencies [cefe678]
- Updated dependencies [999666c]
- Updated dependencies [2274adf]
- Updated dependencies [8034054]
- Updated dependencies [0c4b17e]
- Updated dependencies [cefe678]
- Updated dependencies [47208f3]
- Updated dependencies [400cdc1]
- Updated dependencies [9f44040]
- Updated dependencies [651b28c]
- Updated dependencies [9f44040]
- Updated dependencies [6509b46]
- Updated dependencies [47533c5]
- Updated dependencies [5f67425]
  - @ghostvue/vue@0.8.0
  - @ghostvue/themes@0.8.0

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
