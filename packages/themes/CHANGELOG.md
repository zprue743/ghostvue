# @ghostvue/themes

## 0.3.0

### Minor Changes

- c70efcb: Themed `GhostBadge` adds `success` and `warning` tones. They take their colors from the existing `--ghost-status-success-*` and `--ghost-status-warning-*` tokens, so a status badge keeps its meaning in every theme: `accent` follows the brand color and turns purple in Vibrant or grey in Mono. In the `solid` variant the two tones swap the status text and fill colors and have no gradient. `GhostBadgeTone` gains both values. Existing tones, defaults, and `GhostButton` tones are unchanged.
- c141d8a: Add opt-in multi-column sorting to `GhostDataTable`, `useGhostDataTable`, and the `@ghostvue/themes` DataTable. Tables without `enableMultiSort` keep single-column sorting, their header button order, and their server queries unchanged.

  - `enableMultiSort` turns it on for every sortable column. `Shift`+click, `Shift+Enter`, and `Shift+Space` add a column at the lowest priority, flip it from ascending to descending in place, or remove it. Plain activation advances the primary column on its own, or starts another column on its own.
  - `isMultiSortEvent` decides which activations add a column. Pass `() => true` for touch and screen reader users and pair it with a visible control that calls the new `clearSorting()`. `maxMultiSortColCount` caps the sorted columns and ignores a new column at the cap.
  - `toggleSorting(columnId, multi?)`, `getSortIndex`, header `sortIndex` and `sortPriority`, and the `sortAnnouncement` slot binding support manual compositions. `getDataTableSortButtonProps` accepts `describedById`.
  - Only the primary header carries `aria-sort`. Sorted headers get `data-sort-priority`. `GhostDataTableTable` and `GhostDataTablePreset` describe each sorted button's rank and direction, show an `aria-hidden` rank badge, and announce user sort changes in a polite live region, localized with `sortDescriptionLabel` and `sortAnnouncementLabel`.
  - Server tables receive the ordered column ids and directions in `query.sorting`, with one `stateChange` per change.
  - The themed DataTable forwards the new props and styles the rank badge. The MCP catalog includes the new multi-sort example.

### Patch Changes

- 21272c1: The `GhostCalendar` manifest descriptions, and the themed `GhostTabs`, `GhostContextMenu`, and `GhostMenubar` manifest descriptions, now describe the components instead of repeating scaffolding notes. The text appears in each package's `manifest.json`, the docs component catalog, and the theme reference pages.
- d54f91f: Themed controls that set their own padding now follow the shared control scale, so they line up with buttons and inputs instead of standing taller. At the default density, `GhostSegmentedControl` and `GhostToggleGroup` tracks are 36px tall (was 68px), `GhostTabs` triggers 36px (was 50px), `GhostMenubar` triggers 32px (was 50px), the `GhostDatePicker` inputs and trigger 36px (was 44px), and the `GhostFileUpload` trigger and remove buttons 36px and 32px (was 44px). `GhostCalendar` days and month buttons are 32px squares (was up to 44px), which makes the date picker surface about 274px wide instead of 366px; its close button now sits in the month header row beside the previous and next buttons, with the month title at the start, and the status line takes space under the month only while it has text. `GhostScrollSpy` links are 32px tall (was 44px). All of these still grow to 44px on coarse pointers, and they follow `data-ghost-density`. To keep an earlier size, set `min-block-size` or padding on the part.
- 4e49b65: Improve outline and ghost action contrast inside themed danger alerts, including the focus ring and outline button border.
- c825013: Keep the themed DatePicker calendar within the available space beside its input, and scroll focused controls into view inside a centered dialog.
- 9db5db5: Themed table cells now centre their content on the row, so plain text lines up with the label of a button, badge, or sort control in the same row, and sortable and plain column headers share one line. In the themed data table, the sort mark sits next to its label, header labels start on the same edge as the column's cell text, and the selection and expand columns are only as wide as their control. For rows of wrapping prose, set `vertical-align: baseline` or `top` on the cells.
- Updated dependencies [21272c1]
- Updated dependencies [700b967]
- Updated dependencies [c141d8a]
- Updated dependencies [c825013]
- Updated dependencies [b36bf91]
  - @ghostvue/vue@0.3.0

## 0.2.0

### Minor Changes

- 1324857: Add experimental GhostTagsInput for entering and removing free-form strings with accessible keyboard navigation and native form submission, validation, and reset.
- 5d9acb9: Add `GhostCheckboxGroup` and `useGhostCheckboxGroup` for visible multi-value checkbox choices with a `string[]` `v-model`, native form submission and reset, and focus restoration when a focused member unmounts.
- 62044e2: Use the shared submenu parts inside ContextMenu and Menubar. Nested actions support inline and portaled menus, return focus to the invoking row or menu trigger, and follow the host's text direction. Menubar also supports moving from a child command to the next top-level menu.
- 3581e10: Add shared submenu parts to DropdownMenu, with nested keyboard and pointer navigation, inline or portaled content, and styled menu surfaces.
- 5a5aed9: Overlays can now animate out. New `GhostPresence` and `useGhostPresence` keep a closing surface mounted with `data-state="closed"` only while its own CSS transition or animation runs, then unmount it. `GhostDialog`, `GhostDrawer`, `GhostCommandPalette`, `GhostPopover`, `GhostHoverCard`, and `GhostDatePicker` use it with no new props: `update:open`, trigger `aria-expanded`, focus return, `Escape` layering, scroll lock, and background `inert` still change the moment an overlay closes, and the departing surface is `inert` with `pointer-events: none`. Reopening mid-exit reuses the same element. Without exit CSS, overlays unmount in the same frame as before.

  Content and overlay parts of these hosts now report `data-state="closed"` while exiting (previously they only ever rendered `data-state="open"`), and their exposed `element` stays set until the node unmounts.

  `@ghostvue/themes` adds exit recipes for those surfaces and the Dialog, Drawer, and CommandPalette backdrops: a fade with the entry's travel reversed over `--ghost-motion-exit-duration`, or a fade only under reduced motion. Dialog and CommandPalette backdrops also fade in. Dialog and Drawer geometry and forced-colors rules no longer require `[data-state='open']`. Themed overlays now stay in the DOM for about 120ms after closing, so tests that expect them gone immediately should wait for removal.

  New development warning `GHOST014` reports a multi-root `GhostPresence` slot that never bound `setElement`.

- 997f5fd: Themed `GhostScrollArea` keeps content clear of the scrollbar. The root now reserves the new `--ghost-space-inset-scrollbar` token (16px at every density) as `padding-inline-end` for `orientation="vertical"`, `padding-block-end` for `"horizontal"`, and both for `"both"`, so overlay scrollbars no longer draw over content. The space is present before content overflows, so nothing shifts when the scrollbar appears. Remove any padding you added only to clear the scrollbar; padding you set on the root replaces the reserved space.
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
- 164a60b: Add `GhostForm` and `useGhostForm` for Standard Schema v1 form validation, typed output transformation on submit, progressive error visibility, async validation epoch safety, and native form reset suppression. Extend `GhostField` and `GhostFieldError` with optional `name` wiring and scoped error slot props while preserving standalone prop-driven behavior.
- 7f47074: Add input group examples to the Input manifests and example catalog. The themed unit-suffix recipe reads a visible unit as the input's first description without submitting it. The themed clearable search pairs a decorative icon with a Clear button that never submits and returns focus to the field. A headless version uses the same markup with consumer-owned styles.
- b27391e: Add themed and headless address examples to the Field manifests and example catalog. The themed recipe shows how to label a native fieldset, associate group and field errors, and inspect submitted values. The headless recipe uses the same native grouping with consumer-owned styles.
- ad7283f: Teach both ScrollArea orientations with themed examples. `scroll-area/horizontal` is now a themed, keyboard-reachable strip of deployment environment tiles, and its manifest ownership moves from `@ghostvue/vue` to `@ghostvue/themes`. `scroll-area/themed` shows a realistic inbox. The headless `scroll-area/basic` and `scroll-area/composable` examples keep their IDs and source.
- 5cec06b: Fix themed `GhostSegmentedControl` segment sizing so the sliding indicator lines
  up with the selected label. Segments now share an equal grid track sized from
  the widest label, instead of splitting the sum of all labels evenly, which let
  long labels overflow their segment. Labels wrap within their segments when the
  control is constrained. Set `display: grid` on the root to span a container.
  Roots already overridden to a full-width `display: flex` keep equal segments
  through a `flex: 1 1 0` fallback. Vertical controls keep equal rows on the
  default grid. A vertical flex override keeps them only for single-line labels.
  The keyboard focus ring is now drawn inside
  the segment so it no longer stacks on the indicator border or spills past the
  control's edge.
- 57282cc: Keep progress updates and indeterminate sweeps at the same pace across bundled themes. Loading spinners and reduced-motion pulses share the corrected loop duration.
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
- 79dc85e: Preserve GhostDataTable styling in production builds that compile CSS nesting. The toolbar, bulk actions, sortable headers, detail rows, and footer retain their themed styles. Row expansion buttons now use theme colors and focus styling.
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
- Updated dependencies [ad7283f]
- Updated dependencies [60f5bb8]
- Updated dependencies [ebbc637]
- Updated dependencies [7755938]
- Updated dependencies [a695cfe]
- Updated dependencies [7e3604b]
- Updated dependencies [f1cf6f5]
  - @ghostvue/vue@0.2.0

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

- 85e0a0d: Add `appearance="button"` and `size` to themed `GhostLink` so navigation links
  can render with the `GhostButton` visual recipe (`variant`, `tone`, and `size`)
  while preserving real anchor semantics, `disabled` behavior, and `target="_blank"`
  safety.
- 3bd0364: Add an opt-in way to ship only the theme CSS an app uses.
  `@ghostvue/themes/components` exports the same themed components as
  `@ghostvue/themes` without importing `default.css`. Pair it with one palette
  (`calm.css`, `vibrant.css`, `mono.css`, or `tokens.css`), the new
  `@ghostvue/themes/base.css` (shared wrapper scope and semantic recipes), and the
  new per-component `@ghostvue/themes/recipes/<family>.css` files. The
  `@ghostvue/themes` entry and `default.css` load and style exactly as before.
- 60de400: Recalibrate authored design tokens and flagship theme defaults to Precision SaaS proportions:

  - Set `control.size.{sm,md,lg}.min` to `32 / 36 / 40px` (`comfortable`), `28 / 32 / 36px` (`compact`), and `36 / 40 / 44px` (`spacious`), preserving the `44px` (`2.75rem`) coarse-pointer floor.
  - Scale `control.size.{sm,md,lg}.font` deterministically across densities (`12 / 13 / 14px` compact, `13 / 14 / 15px` comfortable, `13 / 15 / 16px` spacious) and resolve UI `font.size.{xs,sm,md,lg}` to crisp `rem` values while keeping display headings (`xl`–`3xl`) fluid.
  - Add primitive spacing and height steps (`space.0_5`, `space.1_5`, `space.2_5`, `control.height.44`) and calibrate control padding, `action.label.weight` (`500`), `size.focus.width` (`2px`), and corner radii (`6px` `radius.md` / `action.radius`, `8px` `radius.lg` at `roundness: 1`).
  - Replace `default` hue-shifting solid action gradients and `elevation.2` rest shadows with single-hue fills, a hairline top bevel, and `elevation.1` rest shadows while keeping `vibrant` aurora/gradient recipes expressive; adjust `calm` `roundness` from `0.3` to `0.5`.
  - Harmonize dark-mode `surface.bg`, `surface.subtle.bg`, `surface.muted.bg`, and `elevation.1..5.bg` onto one neutral-tinted OKLCH slate/ink progression (retinted per neutral seed in `defineTheme`).

- 2117dff: Add `GhostScrollSpy` section-navigation compound parts, `useGhostScrollSpy`, and scroll measurement helpers. The docs landing rail migrates onto the new primitive without visual changes.

  ScrollSpy preserves consumer classes and link metadata, tracks each enabled section once, and updates after viewport or content resizes. Nested navigation respects scroll padding and target scroll margins.

  Tracking follows changes to the scroll container, including template refs that resolve after mount. Progress stays at zero when no targets can be measured.

  Enabled custom link components receive the resolved `href`.

  Link activation and `scrollTo()` jump immediately when reduced motion is requested, even with CSS smooth scrolling.

  Changes to `probeOffset` or `endThreshold` refresh the active section and its progress at the current scroll position.

  Consecutive scroll measurements request the same controlled selection change only once while the current value stays the same. Adding or removing a target section refreshes tracking even when the scroll container does not resize.

- 28b4d28: Add a themed single-sort GhostDataTable with native table semantics, size and surface settings, sticky headers, and accessible selection and busy states. GhostDataTablePreset also supports opt-in toolbar, bulk-action, and pagination slots while retaining existing column cell slots.

### Patch Changes

- 9d5a12a: Calibrate themed menus and options with smaller rows, refine table typography and dividers, and use a danger border and focus ring on invalid text and number fields. Add entry motion to themed overlay surfaces with an opacity-only transition for reduced motion.
- da68ec0: Clean up published package contents. `@ghostvue/themes` no longer ships
  compiled test files. `@ghostvue/themes`, `@ghostvue/nuxt`,
  `@ghostvue/eslint-plugin`, and `@ghostvue/mcp` no longer ship `.js.map` or
  `.d.ts.map` files, which pointed at `src/` files the packages do not include.
  `@ghostvue/vue`, `@ghostvue/themes`, `@ghostvue/nuxt`, and
  `@ghostvue/eslint-plugin` now include a README.
- 93b82fa: Keep the base stylesheet in production builds. The package entry
  (`dist/index.js`) is now listed in `sideEffects`, so Vite and other bundlers no
  longer tree-shake its `import './default.css'` when an app only uses themed
  components. Importing from `@ghostvue/themes` loads the base styles without a
  separate `@ghostvue/themes/default.css` import, as documented.
- Updated dependencies [67fb75d]
- Updated dependencies [a6f527b]
- Updated dependencies [2897719]
- Updated dependencies [2117dff]
- Updated dependencies [da68ec0]
- Updated dependencies [28b4d28]
  - @ghostvue/vue@0.1.0
