# @ghostvue/vue

## 0.3.0

### Minor Changes

- 700b967: Add the experimental `GhostDataGrid` component and `useGhostDataGrid` composable: an editable APG data grid over your own rows. It has one `Tab` stop, arrow-key, `Home`/`End`, `Ctrl+Home`/`Ctrl+End`, and `Page Up`/`Page Down` cell navigation (with right-to-left support), and a labeled single-line editor on editable cells. `Enter`, `F2`, or a second press opens the editor; `Enter` and `Tab` propose a changed value once through `editRequest`, and `Escape` or an outside press discards it. The app accepts an edit by updating `data`, where focus follows the edited cell through reorders, or rejects it with `cellErrors`, which are shown, described, and announced.

  The MCP catalog includes the GhostDataGrid manifest, usage page, and examples.

- c141d8a: Add opt-in multi-column sorting to `GhostDataTable`, `useGhostDataTable`, and the `@ghostvue/themes` DataTable. Tables without `enableMultiSort` keep single-column sorting, their header button order, and their server queries unchanged.

  - `enableMultiSort` turns it on for every sortable column. `Shift`+click, `Shift+Enter`, and `Shift+Space` add a column at the lowest priority, flip it from ascending to descending in place, or remove it. Plain activation advances the primary column on its own, or starts another column on its own.
  - `isMultiSortEvent` decides which activations add a column. Pass `() => true` for touch and screen reader users and pair it with a visible control that calls the new `clearSorting()`. `maxMultiSortColCount` caps the sorted columns and ignores a new column at the cap.
  - `toggleSorting(columnId, multi?)`, `getSortIndex`, header `sortIndex` and `sortPriority`, and the `sortAnnouncement` slot binding support manual compositions. `getDataTableSortButtonProps` accepts `describedById`.
  - Only the primary header carries `aria-sort`. Sorted headers get `data-sort-priority`. `GhostDataTableTable` and `GhostDataTablePreset` describe each sorted button's rank and direction, show an `aria-hidden` rank badge, and announce user sort changes in a polite live region, localized with `sortDescriptionLabel` and `sortAnnouncementLabel`.
  - Server tables receive the ordered column ids and directions in `query.sorting`, with one `stateChange` per change.
  - The themed DataTable forwards the new props and styles the rank badge. The MCP catalog includes the new multi-sort example.

### Patch Changes

- 21272c1: The `GhostCalendar` manifest descriptions, and the themed `GhostTabs`, `GhostContextMenu`, and `GhostMenubar` manifest descriptions, now describe the components instead of repeating scaffolding notes. The text appears in each package's `manifest.json`, the docs component catalog, and the theme reference pages.
- c825013: Keep the themed DatePicker calendar within the available space beside its input, and scroll focused controls into view inside a centered dialog.
- b36bf91: `GhostScrollSpy` keeps the activated section active while a link click or `scrollTo()` scrolls to it, so sections passed on the way no longer flash as active. Tracking resumes when the scroll ends or as soon as the reader starts scrolling with the wheel, touch, keyboard, or a pointer.

## 0.2.0

### Minor Changes

- 1324857: Add experimental GhostTagsInput for entering and removing free-form strings with accessible keyboard navigation and native form submission, validation, and reset.
- 5d9acb9: Add `GhostCheckboxGroup` and `useGhostCheckboxGroup` for visible multi-value checkbox choices with a `string[]` `v-model`, native form submission and reset, and focus restoration when a focused member unmounts.
- 164a60b: Add `GhostForm` and `useGhostForm` for Standard Schema v1 form validation, typed output transformation on submit, progressive error visibility, async validation epoch safety, and native form reset suppression. Extend `GhostField` and `GhostFieldError` with optional `name` wiring and scoped error slot props while preserving standalone prop-driven behavior.
- 62044e2: Use the shared submenu parts inside ContextMenu and Menubar. Nested actions support inline and portaled menus, return focus to the invoking row or menu trigger, and follow the host's text direction. Menubar also supports moving from a child command to the next top-level menu.
- 3581e10: Add shared submenu parts to DropdownMenu, with nested keyboard and pointer navigation, inline or portaled content, and styled menu surfaces.
- 5a5aed9: Overlays can now animate out. New `GhostPresence` and `useGhostPresence` keep a closing surface mounted with `data-state="closed"` only while its own CSS transition or animation runs, then unmount it. `GhostDialog`, `GhostDrawer`, `GhostCommandPalette`, `GhostPopover`, `GhostHoverCard`, and `GhostDatePicker` use it with no new props: `update:open`, trigger `aria-expanded`, focus return, `Escape` layering, scroll lock, and background `inert` still change the moment an overlay closes, and the departing surface is `inert` with `pointer-events: none`. Reopening mid-exit reuses the same element. Without exit CSS, overlays unmount in the same frame as before.

  Content and overlay parts of these hosts now report `data-state="closed"` while exiting (previously they only ever rendered `data-state="open"`), and their exposed `element` stays set until the node unmounts.

  `@ghostvue/themes` adds exit recipes for those surfaces and the Dialog, Drawer, and CommandPalette backdrops: a fade with the entry's travel reversed over `--ghost-motion-exit-duration`, or a fade only under reduced motion. Dialog and CommandPalette backdrops also fade in. Dialog and Drawer geometry and forced-colors rules no longer require `[data-state='open']`. Themed overlays now stay in the DOM for about 120ms after closing, so tests that expect them gone immediately should wait for removal.

  New development warning `GHOST014` reports a multi-root `GhostPresence` slot that never bound `setElement`.

- 60f5bb8: Add `multiple` selection support to `GhostSelect`, `useGhostSelect`, and the `@ghostvue/themes` `GhostSelect` wrapper while preserving single-select scalar compatibility.

  - `GhostSelect` becomes generic over `Multiple extends boolean = false` so scalar templates infer `string | undefined` and `multiple` templates infer `readonly string[]` inputs with `string[]` updates.
  - Multiple mode keeps selection order, never mutates or aliases consumer arrays, emits fresh duplicate-free `string[]` values, and submits one hidden form input per selected value (or an unnamed reset anchor when empty) with order-independent `required` validation.
  - `GhostSelectValue` adds `{ values, labels }` scoped default slot props and `messages.listSeparator` (default `', '`).
  - `GhostSelectContext` becomes a union discriminated by `multiple`, with `replaceSelection` and a readonly `selectedValue` ref on the multiple branch.
  - The MCP catalog includes the new Select examples and exposed template-ref members for generic components.

### Patch Changes

- c2ff9c2: Teach everyday Calendar range and locale use with themed examples. The new `calendar/availability` example books a studio range around booked days, and `calendar/office-locale` switches locale, week start, and month button names per office. Both appear in the themed manifest and the MCP themed layer filter. The headless `calendar/basic`, `calendar/range`, `calendar/controlled`, `calendar/locale`, and `calendar/unselected` examples keep their IDs and source and move under an Advanced section of the guide.
- 63c6d86: Lead the CommandPalette guide with themed command search. `command-palette/themed` now opens from an app-owned Mod+J shortcut as well as its trigger, and is titled "Search and run commands". `command-palette/async` is now a themed page search with visible loading text and an empty message that names the query, and its manifest ownership moves from `@ghostvue/vue` to `@ghostvue/themes`. The headless `command-palette/basic`, `command-palette/shortcut` (now Mod+J) and `command-palette/virtualized` examples keep their IDs and bring their own overlay and surface CSS.
- 6456661: Lead the DatePicker guide with a themed trip booking example. The existing controlled, validation, formatting, RTL, and nested-dialog example IDs now return themed source and appear in the themed manifest and MCP layer filter. The basic and range examples still show headless styling.
- c63797d: Lead the FileUpload guide with the themed asset submission journey. The `file-upload/asset-submission` example now lists each rejected file in a `GhostFieldError` linked to the trigger, rejects a second file with an attached name, clears the error when the list changes, and reports the file names its form submits through `FormData`. The headless file upload examples keep their IDs and source.
- 7f47074: Add input group examples to the Input manifests and example catalog. The themed unit-suffix recipe reads a visible unit as the input's first description without submitting it. The themed clearable search pairs a decorative icon with a Clear button that never submits and returns focus to the field. A headless version uses the same markup with consumer-owned styles.
- b27391e: Add themed and headless address examples to the Field manifests and example catalog. The themed recipe shows how to label a native fieldset, associate group and field errors, and inspect submitted values. The headless recipe uses the same native grouping with consumer-owned styles.
- ad7283f: Teach both ScrollArea orientations with themed examples. `scroll-area/horizontal` is now a themed, keyboard-reachable strip of deployment environment tiles, and its manifest ownership moves from `@ghostvue/vue` to `@ghostvue/themes`. `scroll-area/themed` shows a realistic inbox. The headless `scroll-area/basic` and `scroll-area/composable` examples keep their IDs and source.
- ebbc637: Teach Table row headers and horizontal overflow, and Pagination paging, with themed examples. `table/row-headers` is now a themed service health table whose row headers name each record. `table/contain-horizontal` is a themed deployments table that scrolls inside a caption-named region. `pagination/themed` pages through a themed invoice table, and `pagination/controlled` and `pagination/ellipsis` are themed audit log and catalog pagers. Manifest ownership of `table/row-headers`, `table/contain-horizontal`, `pagination/controlled`, and `pagination/ellipsis` moves from `@ghostvue/vue` to `@ghostvue/themes`. The headless `table/basic`, `table/composable`, and `pagination/basic` examples keep their IDs and source.
- 7755938: Update the Field, Input, and Textarea guides to teach form states with themed examples. The existing `field/checkbox` example now uses the themed checkbox and is returned under the themed layer in the component manifests and MCP catalog.
- a695cfe: Lead the Breadcrumb, Link, Kbd, and InteractiveSurface guides with themed examples. `link/documentation-footer` now links to real in-app routes beside its new-tab and same-tab external links. `link/router` now imports `GhostLink` from `@ghostvue/themes`, and its manifest ownership moves from `@ghostvue/vue` to `@ghostvue/themes`. Each `interactive-surface/feature-tiles` tile now has a focusable link as its action. The tile and card styles in `interactive-surface/feature-tiles` and `interactive-surface/basic` now apply: the themed surface forwards `class` to an inner element, so scoped styles never matched it. `breadcrumb/basic` brings its own consumer CSS for an inline trail. The headless examples keep their IDs and move under an Advanced section of each guide.
- 7e3604b: Lead the Toast guide with the themed save-and-retry example. The `toast/themed` example is now titled "Save and retry", and its source names the success, persistent error, and retry steps; each retry updates the same toast in place and counts the attempt. The headless toast examples keep their IDs and source.
- f1cf6f5: Fix `GhostTooltipProvider` briefly showing two tooltips when the pointer moves between adjacent triggers. Opening a tooltip now hides any other open tooltip in the same provider immediately instead of waiting for its `closeDelay`.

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

- 2117dff: Add `GhostScrollSpy` section-navigation compound parts, `useGhostScrollSpy`, and scroll measurement helpers. The docs landing rail migrates onto the new primitive without visual changes.

  ScrollSpy preserves consumer classes and link metadata, tracks each enabled section once, and updates after viewport or content resizes. Nested navigation respects scroll padding and target scroll margins.

  Tracking follows changes to the scroll container, including template refs that resolve after mount. Progress stays at zero when no targets can be measured.

  Enabled custom link components receive the resolved `href`.

  Link activation and `scrollTo()` jump immediately when reduced motion is requested, even with CSS smooth scrolling.

  Changes to `probeOffset` or `endThreshold` refresh the active section and its progress at the current scroll position.

  Consecutive scroll measurements request the same controlled selection change only once while the current value stays the same. Adding or removing a target section refreshes tracking even when the scroll container does not resize.

- 28b4d28: Add a themed single-sort GhostDataTable with native table semantics, size and surface settings, sticky headers, and accessible selection and busy states. GhostDataTablePreset also supports opt-in toolbar, bulk-action, and pagination slots while retaining existing column cell slots.

### Patch Changes

- 67fb75d: Replace placeholder prop and slot descriptions in the `./manifest.json` component manifests for GhostAvatar, GhostCombobox, GhostDataTable, GhostFieldLabel, GhostLink, GhostNumberInput, GhostPagination, GhostRadioGroup, GhostRadioGroupItem, GhostSelect, and GhostSlider with the descriptions their docs pages already used. The docs pages now generate their API tables from these manifests.
- 2897719: Declare third-party runtime dependencies with caret ranges instead of exact versions, so apps can dedupe them and take patch releases: `@floating-ui/dom` `^1.8.0` and `@internationalized/date` `^3.12.4` in `@ghostvue/vue`; `@modelcontextprotocol/sdk` `^1.32.2`, `ajv` `^8.20.0` and `zod` `^4.6.7` in `@ghostvue/mcp`. `@ghostvue/vue` also declares `unplugin-vue-components` `^32.0.0` as an optional peer for `@ghostvue/vue/resolver`; it is not installed unless you add it.
- da68ec0: Clean up published package contents. `@ghostvue/themes` no longer ships
  compiled test files. `@ghostvue/themes`, `@ghostvue/nuxt`,
  `@ghostvue/eslint-plugin`, and `@ghostvue/mcp` no longer ship `.js.map` or
  `.d.ts.map` files, which pointed at `src/` files the packages do not include.
  `@ghostvue/vue`, `@ghostvue/themes`, `@ghostvue/nuxt`, and
  `@ghostvue/eslint-plugin` now include a README.
