# @ghostvue/mcp

## 0.8.0

### Minor Changes

- dc28ee9: `ghostvue-mcp --help` (or `-h`) explains what the program is, how to connect it to an agent host and which tools it serves, and `ghostvue-mcp --version` prints the package version. Both exit without starting the server.

  An argument the program does not know now prints a one-line error to stderr and exits 2. Before, every argument was ignored and the server started, so remove any extra entries from a host's `args`. With no arguments the server starts as before.

- dc28ee9: `ghostvue-mcp` can look things up from the command line, for scripts and for agents whose host cannot attach an MCP server. Each tool is also a command that prints the tool's JSON and exits: `ghostvue-mcp get-component GhostSelect --package @ghostvue/themes`, `list-components`, `get-examples`, `search-docs` and `get-tokens`. Options are the tool's inputs in kebab case, and `ghostvue-mcp <command> --help` lists them. Errors go to stderr with a non-zero exit code.

  Use the commands instead of reading files in the package's `dist/assets/`, whose layout is internal. With no arguments the server starts as before.

### Patch Changes

- 2903acf: Find components by the name you type. `search_docs` now leads with a component's own page when the query names it, whether you write `DataTable`, `GhostDataTable`, `data-table`, or `data table`; before, design records and specs often came first. When `get_component` doesn't know a name but a close one exists, the error names it: `button` and `Buton` both answer "Did you mean GhostButton?".
- 49d861c: The setup examples in the README and the bundled docs now pin the `@ghostvue/mcp` version they ship with. They named 0.1.0 and 0.2.0, so copying one installed manifests that did not match your GhostVue packages.
- a333e23: The published package now includes its `CHANGELOG.md`, so release and migration notes can be read offline in `node_modules/@ghostvue/<package>/CHANGELOG.md`.

## 0.7.0

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.0

### Minor Changes

- 088bc06: Component manifests gain a `summary`: one plain-language line of 12 words or fewer that says what the component is for, such as "Button for actions, with loading and disabled states." Every manifest in `@ghostvue/vue/manifest.json`, `@ghostvue/themes/manifest.json`, and the `@ghostvue/mcp` bundle now has one and uses `schemaVersion` `1.2.0`. The longer `description` is unchanged. The manifest schema (`https://ghostvue.dev/schemas/v1/manifest.schema.json`) defines `summary` as optional, so documents with `schemaVersion` `1.0.0` or `1.1.0` stay valid; tools reading older documents should fall back to `description`.

### Patch Changes

- c5d4639: Links in the bundled docs corpus that `search_docs` searches now resolve. The API reference index and component guides linked to generated per-component reference pages that the bundle does not ship; those links now name the `get_component` call (component `name` and `package`) that returns the same data. Links to other docs pages outside the bundle, such as specs not listed in the sidebar, now point at `https://ghostvue.dev`. The bundler refuses to build when a bundled docs page links, by a relative or site path, to a page the bundle does not contain.

## 0.3.0

### Patch Changes

- 700b967: Add the experimental `GhostDataGrid` component and `useGhostDataGrid` composable: an editable APG data grid over your own rows. It has one `Tab` stop, arrow-key, `Home`/`End`, `Ctrl+Home`/`Ctrl+End`, and `Page Up`/`Page Down` cell navigation (with right-to-left support), and a labeled single-line editor on editable cells. `Enter`, `F2`, or a second press opens the editor; `Enter` and `Tab` propose a changed value once through `editRequest`, and `Escape` or an outside press discards it. The app accepts an edit by updating `data`, where focus follows the edited cell through reorders, or rejects it with `cellErrors`, which are shown, described, and announced.

  The MCP catalog includes the GhostDataGrid manifest, usage page, and examples.

- c141d8a: Add opt-in multi-column sorting to `GhostDataTable`, `useGhostDataTable`, and the `@ghostvue/themes` DataTable. Tables without `enableMultiSort` keep single-column sorting, their header button order, and their server queries unchanged.

  - `enableMultiSort` turns it on for every sortable column. `Shift`+click, `Shift+Enter`, and `Shift+Space` add a column at the lowest priority, flip it from ascending to descending in place, or remove it. Plain activation advances the primary column on its own, or starts another column on its own.
  - `isMultiSortEvent` decides which activations add a column. Pass `() => true` for touch and screen reader users and pair it with a visible control that calls the new `clearSorting()`. `maxMultiSortColCount` caps the sorted columns and ignores a new column at the cap.
  - `toggleSorting(columnId, multi?)`, `getSortIndex`, header `sortIndex` and `sortPriority`, and the `sortAnnouncement` slot binding support manual compositions. `getDataTableSortButtonProps` accepts `describedById`.
  - Only the primary header carries `aria-sort`. Sorted headers get `data-sort-priority`. `GhostDataTableTable` and `GhostDataTablePreset` describe each sorted button's rank and direction, show an `aria-hidden` rank badge, and announce user sort changes in a polite live region, localized with `sortDescriptionLabel` and `sortAnnouncementLabel`.
  - Server tables receive the ordered column ids and directions in `query.sorting`, with one `stateChange` per change.
  - The themed DataTable forwards the new props and styles the rank badge. The MCP catalog includes the new multi-sort example.

- 26ef246: `get_examples` now serves `data-table/toolbar-date-range`, a themed DataTable example that filters invoices by issue date from start and end date pickers in the preset's `#toolbarEnd` slot. The issue-date column supplies `filterFn`, **Apply** commits the range through `setColumnFilter`, and clearing both dates commits `undefined` to restore every row.

## 0.2.0

### Patch Changes

- c2ff9c2: Teach everyday Calendar range and locale use with themed examples. The new `calendar/availability` example books a studio range around booked days, and `calendar/office-locale` switches locale, week start, and month button names per office. Both appear in the themed manifest and the MCP themed layer filter. The headless `calendar/basic`, `calendar/range`, `calendar/controlled`, `calendar/locale`, and `calendar/unselected` examples keep their IDs and source and move under an Advanced section of the guide.
- 63c6d86: Lead the CommandPalette guide with themed command search. `command-palette/themed` now opens from an app-owned Mod+J shortcut as well as its trigger, and is titled "Search and run commands". `command-palette/async` is now a themed page search with visible loading text and an empty message that names the query, and its manifest ownership moves from `@ghostvue/vue` to `@ghostvue/themes`. The headless `command-palette/basic`, `command-palette/shortcut` (now Mod+J) and `command-palette/virtualized` examples keep their IDs and bring their own overlay and surface CSS.
- 6456661: Lead the DatePicker guide with a themed trip booking example. The existing controlled, validation, formatting, RTL, and nested-dialog example IDs now return themed source and appear in the themed manifest and MCP layer filter. The basic and range examples still show headless styling.
- c1b4640: The `field/themed` example no longer wraps its field in `.ghost-theme`. That class hosts the default palette, so the copied SFC showed default colors and density inside an app themed with `data-ghost-theme="calm"` on `<html>`. The example now follows the app's flagship, as Getting started documents.
- c63797d: Lead the FileUpload guide with the themed asset submission journey. The `file-upload/asset-submission` example now lists each rejected file in a `GhostFieldError` linked to the trigger, rejects a second file with an attached name, clears the error when the list changes, and reports the file names its form submits through `FormData`. The headless file upload examples keep their IDs and source.
- 7f47074: Add input group examples to the Input manifests and example catalog. The themed unit-suffix recipe reads a visible unit as the input's first description without submitting it. The themed clearable search pairs a decorative icon with a Clear button that never submits and returns focus to the field. A headless version uses the same markup with consumer-owned styles.
- b27391e: Add themed and headless address examples to the Field manifests and example catalog. The themed recipe shows how to label a native fieldset, associate group and field errors, and inspect submitted values. The headless recipe uses the same native grouping with consumer-owned styles.
- 5a5aed9: Overlays can now animate out. New `GhostPresence` and `useGhostPresence` keep a closing surface mounted with `data-state="closed"` only while its own CSS transition or animation runs, then unmount it. `GhostDialog`, `GhostDrawer`, `GhostCommandPalette`, `GhostPopover`, `GhostHoverCard`, and `GhostDatePicker` use it with no new props: `update:open`, trigger `aria-expanded`, focus return, `Escape` layering, scroll lock, and background `inert` still change the moment an overlay closes, and the departing surface is `inert` with `pointer-events: none`. Reopening mid-exit reuses the same element. Without exit CSS, overlays unmount in the same frame as before.

  Content and overlay parts of these hosts now report `data-state="closed"` while exiting (previously they only ever rendered `data-state="open"`), and their exposed `element` stays set until the node unmounts.

  `@ghostvue/themes` adds exit recipes for those surfaces and the Dialog, Drawer, and CommandPalette backdrops: a fade with the entry's travel reversed over `--ghost-motion-exit-duration`, or a fade only under reduced motion. Dialog and CommandPalette backdrops also fade in. Dialog and Drawer geometry and forced-colors rules no longer require `[data-state='open']`. Themed overlays now stay in the DOM for about 120ms after closing, so tests that expect them gone immediately should wait for removal.

  New development warning `GHOST014` reports a multi-root `GhostPresence` slot that never bound `setElement`.

- ad7283f: Teach both ScrollArea orientations with themed examples. `scroll-area/horizontal` is now a themed, keyboard-reachable strip of deployment environment tiles, and its manifest ownership moves from `@ghostvue/vue` to `@ghostvue/themes`. `scroll-area/themed` shows a realistic inbox. The headless `scroll-area/basic` and `scroll-area/composable` examples keep their IDs and source.
- 60f5bb8: Add `multiple` selection support to `GhostSelect`, `useGhostSelect`, and the `@ghostvue/themes` `GhostSelect` wrapper while preserving single-select scalar compatibility.

  - `GhostSelect` becomes generic over `Multiple extends boolean = false` so scalar templates infer `string | undefined` and `multiple` templates infer `readonly string[]` inputs with `string[]` updates.
  - Multiple mode keeps selection order, never mutates or aliases consumer arrays, emits fresh duplicate-free `string[]` values, and submits one hidden form input per selected value (or an unnamed reset anchor when empty) with order-independent `required` validation.
  - `GhostSelectValue` adds `{ values, labels }` scoped default slot props and `messages.listSeparator` (default `', '`).
  - `GhostSelectContext` becomes a union discriminated by `multiple`, with `replaceSelection` and a readonly `selectedValue` ref on the multiple branch.
  - The MCP catalog includes the new Select examples and exposed template-ref members for generic components.

- ebbc637: Teach Table row headers and horizontal overflow, and Pagination paging, with themed examples. `table/row-headers` is now a themed service health table whose row headers name each record. `table/contain-horizontal` is a themed deployments table that scrolls inside a caption-named region. `pagination/themed` pages through a themed invoice table, and `pagination/controlled` and `pagination/ellipsis` are themed audit log and catalog pagers. Manifest ownership of `table/row-headers`, `table/contain-horizontal`, `pagination/controlled`, and `pagination/ellipsis` moves from `@ghostvue/vue` to `@ghostvue/themes`. The headless `table/basic`, `table/composable`, and `pagination/basic` examples keep their IDs and source.
- 42a33c9: `avatar/team-roster` now shows each avatar fallback case: a photo that loads, a photo that fails and keeps its initials, a member with no photo, and a release bot with an icon in the `fallback` slot. `card/project-summary` gives its action card a real **View logs** link and a **Deploy** button that reports the queued deploy in a mounted status line, beside the whole-card runbook link. The headless Avatar, Badge, Card and Separator examples keep their IDs and source.
- 739fbf3: Resolve themed compound parts such as `GhostTabsTrigger`, `GhostComboboxOption`, and `GhostAccordionTrigger` in MCP and ESLint. `get_component` with `package: "@ghostvue/themes"` now returns the `@ghostvue/vue` manifest a themed part shares instead of `NOT_FOUND`, and every lookup reports `exportPackage` and the valid `importPaths`. A themed manifest such as `GhostRadioGroup` now comes with its `inheritedManifest`, so one lookup shows both `size` and the inherited `v-model`. The ESLint rules check these parts when imported from `@ghostvue/themes` or `@ghostvue/themes/components`. Vue-only parts such as `GhostTableHeaderCell` still do not resolve from `@ghostvue/themes`. `@ghostvue/themes` adds a `GhostRadioGroupItem` manifest for the item's `size` prop.
- 38620ff: Add themed `button/refresh-status`, `accordion/billing-faq` and `collapsible/shipment-history` examples. They show a refresh that keeps focus while `loading` sets `aria-busy` and after a failed attempt clears it, single collapsible expansion with a decorative plus/minus indicator that follows `aria-expanded`, and an in-flow table disclosure that receives native `hidden` once its close motion finishes. Existing example IDs and their source are unchanged.
- 7755938: Update the Field, Input, and Textarea guides to teach form states with themed examples. The existing `field/checkbox` example now uses the themed checkbox and is returned under the themed layer in the component manifests and MCP catalog.
- c7a8069: Lead the DropdownMenu guide with the themed `dropdown-menu/record-actions` example again and move the headless menu and tooltip samples on the DropdownMenu, ContextMenu, Menubar, and Tooltip guides under "Advanced: headless composition". `context-menu/themed` ("File actions") now adds a copy of the file to the list when **Duplicate** runs, `menubar/themed` ("Editor commands") renames the open document from **New draft** and **Duplicate**, and `tooltip/themed` ("Dashboard action tips") explains its keyboard access and provider timing. Example IDs and layers are unchanged.
- a695cfe: Lead the Breadcrumb, Link, Kbd, and InteractiveSurface guides with themed examples. `link/documentation-footer` now links to real in-app routes beside its new-tab and same-tab external links. `link/router` now imports `GhostLink` from `@ghostvue/themes`, and its manifest ownership moves from `@ghostvue/vue` to `@ghostvue/themes`. Each `interactive-surface/feature-tiles` tile now has a focusable link as its action. The tile and card styles in `interactive-surface/feature-tiles` and `interactive-surface/basic` now apply: the themed surface forwards `class` to an inner element, so scoped styles never matched it. `breadcrumb/basic` brings its own consumer CSS for an inline trail. The headless examples keep their IDs and move under an Advanced section of each guide.
- a20c75b: Add themed form examples for Select and Combobox. `select/alert-routing-form` submits named selects with default values, a required owner checked by native validation, and Reset. `combobox/review-request-form` pairs a required single-value reviewer with a multiple labels combobox that submits one entry per selected value. The headless Select and Combobox examples keep their IDs and source.
- 5b278a2: Add the themed `inline-alert/feed-status` example: one mounted `announce="status"` alert whose title and message change in place from checking, to partially unavailable, to up to date while saved readings stay visible. `empty-state/search-results` now announces its result count in a mounted status line and returns focus to the filter after clearing it. `spinner/sync-status` and `skeleton/profile-loading` keep one status line mounted that announces both the pending and the finished state (the sync spinner is now decorative). `inline-alert/billing-notices` no longer uses `announce="alert"` for a notice present on first paint and moves focus to the replacing button after Dismiss or Restore. Headless example IDs and their source are unchanged.
- e7e9625: Add themed `number-input/workshop-booking`, `slider/price-filter` and `progress/report-export` examples that show reaching a numeric bound, filtering by a range in a unit, and switching a progress bar between indeterminate and determinate with row-count value text. `number-input/themed` now shows a retry delay in seconds, `slider/vertical` announces its gain as a percent, and `slider/audio-mixer` no longer passes `value-text` to its range slider, where it was ignored; the passband label carries the unit instead, and its sliders span the card. The `number-input/order-limits` and `number-input/workshop-booking` fields shrink to a phone-width card instead of pushing the increment button past it. Headless example IDs and their source are unchanged.
- 7e3604b: Lead the Toast guide with the themed save-and-retry example. The `toast/themed` example is now titled "Save and retry", and its source names the success, persistent error, and retry steps; each retry updates the same toast in place and counts the attempt. The headless toast examples keep their IDs and source.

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

- 2897719: Declare third-party runtime dependencies with caret ranges instead of exact versions, so apps can dedupe them and take patch releases: `@floating-ui/dom` `^1.8.0` and `@internationalized/date` `^3.12.4` in `@ghostvue/vue`; `@modelcontextprotocol/sdk` `^1.32.2`, `ajv` `^8.20.0` and `zod` `^4.6.7` in `@ghostvue/mcp`. `@ghostvue/vue` also declares `unplugin-vue-components` `^32.0.0` as an optional peer for `@ghostvue/vue/resolver`; it is not installed unless you add it.
- da68ec0: Clean up published package contents. `@ghostvue/themes` no longer ships
  compiled test files. `@ghostvue/themes`, `@ghostvue/nuxt`,
  `@ghostvue/eslint-plugin`, and `@ghostvue/mcp` no longer ship `.js.map` or
  `.d.ts.map` files, which pointed at `src/` files the packages do not include.
  `@ghostvue/vue`, `@ghostvue/themes`, `@ghostvue/nuxt`, and
  `@ghostvue/eslint-plugin` now include a README.
