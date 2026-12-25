# @ghostvue/themes

## 0.8.0

### Minor Changes

- 3babad0: 5 more components move from `experimental` to `beta`: their manifests (and the published `manifest.json` collections and docs badges) now declare `status: "beta"`. Beta means the API and spec are approved, documented and checked in CI, and a breaking change now needs a Changeset with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No runtime behavior or type changes.

  Promoted (`@ghostvue/vue`): `GhostFileUpload`, `GhostGantt`, `GhostLineChart`, `GhostQueryBuilder` and `GhostScrollSpy`. The themed `GhostScrollSpy` in `@ghostvue/themes` is promoted with its root.

  Their compound parts (such as `GhostScrollSpyLink`) and the other themed wrappers keep `experimental` in their own manifests until they meet the bar themselves. `GhostBoard` and `GhostScheduler` stay `experimental` for now.

- 29871bd: The themes now define four chart series colors: `chart.series.0` to `chart.series.3`, published as `--ghost-chart-series-0` to `--ghost-chart-series-3`. They are the same in every palette and change with the color mode. Each has at least 4.5:1 contrast against `surface.bg` in the flagship palettes, so a label can share its series' color, and at least 3:1 against the next series. In forced colors they become `CanvasText`. Set the custom properties on any scope to use your own colors.
- 195c841: The opt-in `recipes/data-grid.css` aligns `GhostDataGrid` columns and keeps a long cell error inside its column.

  - `data-align="start"` and `data-align="end"` on a column's cells set logical `text-align` on the header and the values. The error sentence stays start-aligned.
  - A cell error no longer widens its column. It wraps in the width the column already has, and an unbroken URL or ID breaks inside the cell, so adding or removing an error does not move the columns.

  Two visible changes when you upgrade: rows with a cell error can get taller, because the sentence wraps, and the editor now takes its cell's text alignment, so in a column you already end-align with your own CSS the text you edit moves to the end edge.

- 43fc876: `defineTheme` can use a brand's exact colors. `overrides` sets named surface, raised surface, text and border tokens to `{ light, dark }` colors before the contrast check, so an unreadable pair throws a `DefineThemeError` that names it. The fixed `chart.series` colors are not checked on a surface you override. `ink: 'tinted'` moves body text, focus and inverse-surface colors onto `neutralTint` instead of the fixed slate. The CLI accepts both as `--ink` and `--overrides <file.json>`. Without them, generated CSS is byte-identical.
- 2274adf: `GhostFileUploadDropzone` accepts `clickToOpen` (default `true`). Set it to `false` to accept drops without opening the file picker on a click, for example when the zone wraps a whole page: links and controls inside keep working, and `GhostFileUploadTrigger` still opens the picker. The zone then carries `data-drop-only`, and the themed zone shows no pointer cursor or hover fill.
- 0968d13: Add `--ghost-gantt-task-width` to the opt-in Gantt recipe. Set it to a CSS length on the chart or any ancestor to widen the Task column when long titles wrap; the today line and dependency lines follow it. A narrow chart (under 40rem) uses the same value, capped at half the chart's width, so the timeline stays in view on a phone. Unset, the column keeps its current widths: `10rem`, or `8rem` in a narrow chart.
- e50f3b6: Add `GhostDiff`, a before and after diff view. Pass two texts and it renders a table of lines with added and removed lines marked, a few unchanged lines around each change, and a marker where lines are skipped. It compares the texts without a runtime dependency, reports lines that differ only in their line ending, and takes highlighted markup through the `line` slot. File names and counts keep their reading order on right-to-left pages. `wrap` suits prose, and `contextLines` sets how much of the file stays visible. The themed version ships its recipe in `default.css` and as `recipes/diff.css`.
- a4734b6: Add `GhostIcon`, which draws an icon that your app supplies. Pass SVG path data (`<GhostIcon path="M5 12.5 10 17.5 19 7" />`) or put a component from your icon library in the slot. The icon paints in the surrounding text color and is hidden from screen readers until you give it an `aria-label` or `aria-labelledby`, which exposes it as an image. The themed version matches the size of the text, button, badge or link it sits in. GhostVue still ships no icons of its own.
- 238fe02: Add `data-layout-fit` to the opt-in layout utilities. On a `data-layout="grid"` element with fewer items than columns that fit, such as a row of four KPI tiles on a wide page, it stretches the items across the row instead of leaving empty columns at the end. Items still wrap down to one column in a narrow container. The attribute is a switch: write it bare or bind a boolean. The opt-in `@ghostvue/themes/layout` types include it. Grids without the attribute do not change.
- 7e8424b: Long dropdown menus, context menus, menubar menus, submenus and combobox lists now stay inside the window and scroll.

  - The themed recipes cap a menu or list to the room on the side it opened on. A menu that already fits looks the same.
  - The arrow keys, `Home`, `End` and typeahead scroll the menu or list to the item they move to. The page does not scroll.
  - Menu and submenu contents set `--ghost-menu-available-height` and `data-overflow` (`none` or `vertical`) while open, and `GhostComboboxContent` sets `--ghost-combobox-available-height`, so your own CSS can do the same without a theme.
  - A submenu inside a menu that scrolls is positioned `fixed`, so its parent does not cut it off. If your own CSS puts `transform`, `filter`, `backdrop-filter` or `contain` on such a menu, set `portal` on `GhostSubmenuContent`.

- 6f50957: Add `GhostNavigationShell`, the frame around an application: a side rail of links on a wide screen, and a menu button that opens the same links in a drawer on a narrow one. The navigation is written once, in `GhostNavigationShellPanel`; `GhostNavigationShellTrigger` is the menu button and `GhostNavigationShellContent` the page beside the rail.

  - The switch is at `md` (48rem) by default, `lg` (64rem), or a length such as `900px`, set with `breakpoint`. In a server-rendered app, the themed stylesheet shows the right layout before the shell mounts for `md` and `lg`.
  - Following a link in the drawer, or going back or forward, closes it. This needs no router setup. Turn it off with `:close-on-navigate="false"`.
  - Resizing past the breakpoint closes the drawer, frees the page behind it, and moves focus to the rail or the menu button when the focused element goes away.

  The components are `experimental`. See the [navigation shell guide](https://ghostvue.dev/components/navigation-shell).

- c8948d5: Themed `GhostProgress` accepts `active` (default `false`). Set it while work continues on a bar that has a value, and a soft band crosses the fill between updates, or pulses in place under reduced motion. The root carries `data-active` while it moves; the bar stops by itself at `max`, and the value, width, and ARIA attributes do not change.
- e988ff2: Add the opt-in `@ghostvue/themes/recipes/scheduler.css` recipe for the headless `GhostScheduler`. Imported after a palette and the shared base (and after `default.css` or the field recipe), it themes a scheduler inside `.ghost-theme` or `.ghost-themed-scope` from its documented hooks: the timeline becomes a bordered scroll region with hour labels in a gutter, hour lines, lanes for overlapping events and token-colored event blocks; the agenda gets day headings, a rule beside each event and its buttons at the inline end; and the Reschedule dialog lays out its fields with the date input and calendar button on one row, a danger tone on a rejection and an info tone on the overlap note. Every state has a cue that does not rely on color alone (focus ring, thicker selected border, dashed pending border, danger rejection text, raised drag preview, square dashed clipped edges, italic repeated hours), short events show their details as an attached panel while focused, dragged, pending or rejected, and the clock-change, day-start, now and selected-interval markers each look different. It declares a density-dependent `--ghost-scheduler-hour-size` (48px at comfortable) on the root so drags and page keys work with no consumer CSS, and reads the new `--ghost-scheduler-gutter` input (default `6.5rem`) without declaring it. Forced colors draw blocks and markers with system-color borders, print drops the scroll limit so every hour and day prints with fills and without buttons, and logical properties mirror under `dir="rtl"`. It is not part of `default.css` and no import from `@ghostvue/themes` loads it, so schedulers that already carry consumer CSS look the same until the app imports it; every rule is in the `ghostvue-theme` layer with zero specificity, so consumer rules still win, except that an hour size set on an ancestor above the scheduler root no longer applies once the recipe is imported.
- 579cafe: A long `GhostSelect` list now stays inside the window and opens with the selected option in view.

  - `GhostSelectContent` sets `--ghost-select-available-height` and `--ghost-select-trigger-width` while it is open, so your own CSS can cap the list to the room beside the trigger and match the trigger's width.
  - The list scrolls to the option that has focus when it opens, on the arrow keys, Home, End and typeahead, and when the window shrinks. The page does not scroll.
  - The themed list uses both properties: it is capped to the room on the side it opened on and is at least as wide as the trigger. The built-in selects of `GhostBoard` and `GhostQueryBuilder` get the same.
  - The themed `GhostSelectContent` now defaults to `placement="bottom-start"`, so the list lines up with the trigger's start edge.

  Migration: set `placement="bottom"` on the themed `GhostSelectContent` to center the list on its trigger again.

- d6881bf: Themed `GhostSelectTrigger` now shows a default chevron at its inline end, so a trigger holding only a value no longer looks like a text box. It is painted in CSS on the trigger's `::after` in `currentColor` at `--ghost-action-icon-size`, scales with `size` and density, sits on the left in RTL, adds no text to the accessible name, and stays visible in forced colors. The built-in selects of `GhostBoard` and `GhostQueryBuilder` show it too under `.ghost-theme` or `.ghost-themed-scope`. Headless select triggers stay unmarked.

  Migration: a themed select that already puts its own chevron in the trigger now shows two marks. Mark your artwork `data-part="expand-indicator"` (a direct child of the trigger) to turn the default off, or set `content: none` on the trigger's `::after`.

- 682b51e: One `GhostHoverCard` or `GhostTooltip` can serve many triggers. Give each `GhostHoverCardTrigger` or `GhostTooltipTrigger` in a root a `triggerValue`; the content slot receives the active trigger's `value`, and the root slot receives it as `activeValue` while open. The open card or tooltip moves between the triggers without closing: a tooltip at once, a card after `closeDelay` so the pointer can cross other cells to reach it. A strip with hundreds of linked cells now needs one root instead of one per cell. See the [hover card](https://ghostvue.dev/components/hover-card#shared) and [tooltip](https://ghostvue.dev/components/tooltip#shared) guides.

  A `tabindex` on either trigger now also reaches native buttons and component hosts, which dropped it before. Several triggers in one root without a `triggerValue` log `GHOST160` in development.

- 999666c: `startThemeTransition(element, null)` now removes `data-ghost-mode`, so a Light, Dark and System switch can crossfade all three choices. The element returns to the mode of its nearest ancestor that sets one, or to the system preference when none does. Calls with `'light'` or `'dark'` are unchanged.
- 9f44040: Add `success` and `warning` tones to the themed `GhostToast`. They paint the toast from the `--ghost-status-*` tokens, so it matches a `GhostInlineAlert` or `GhostBadge` with the same tone. Choose them in the viewport's `toast` slot. Tone is visual only: `type`, `action`, and `duration` still decide how long a toast stays, and `urgency` still decides how it is announced. The default tone does not change.

### Patch Changes

- a17ba85: Type a component `as` target on the dialog, drawer and popover close parts, as the triggers already do. `GhostDialogClose`, `GhostDrawerClose` and `GhostPopoverClose`, headless and themed, now check the target's props under `strictTemplates`, so `<GhostDialogClose :as="GhostButton" variant="ghost" size="sm">` type-checks and a value outside `GhostButton`'s unions is an error. The close part's own `disabled` prop still wins over the target's. No runtime behavior changes.

  Compatibility: an element target now admits only that element's attributes, so an attribute that belongs to a button but not to the chosen element (`<GhostDialogClose as="div" type="button">`) becomes a type error, and `href` is now accepted with `as="a"`.

- 60c830d: Themed `GhostKbd` keys now draw their edge with `--ghost-border-strong`, so each key reads as a cap on the page canvas in every shipped palette and mode. The fill and shadow still come from elevation 0.
- cd4fc94: Fix neutral soft surfaces turning pink-brown in dark mode. The themed Badge, InlineAlert, soft Button and Avatar fills and borders now keep the palette's blue-grey instead of painting a red-shifted tint on the default and vibrant palettes. Every `color-mix()` in the theme sheets now mixes in OKLab rather than OKLCH: Chromium treats a near-grey tone and surface as having no hue in OKLCH and puts their chroma at hue 0. Toned dark-mode soft fills (danger, success, warning) and toast tints now blend with the surface's own cast, and the hover fill of a checked danger checkbox in light mode no longer passes through magenta. Light-mode soft fills are unchanged.
- 76e1452: Themed `GhostProgress` draws its track from `--ghost-border-muted` instead of `--ghost-border-default`, so the fill keeps at least 3:1 against the track in every tone in the bundled themes. In dark mode, `accent` and `danger` fills were at about 2.1 to 2.4:1. The track is a little fainter against the page.
- 90a3456: `recipes/query-builder.css` keeps a date condition's calendar button on the same row as its date input, in the one-date and `between` editors, with each label above its input. The button no longer drops to its own row and stretches across the Value cell.
- 5b3b1e0: Quiet the built-in per-row buttons in the opt-in board, Gantt, query builder and scheduler recipes. Board **Move to…**, Gantt **Edit dates**, query builder **Add condition**, **Add group** and **Remove**, and scheduler **Reschedule** and **Select** now render as neutral outline buttons (transparent fill, neutral border and text, the look of a themed `GhostButton` with `variant="outline"` and `tone="neutral"`) instead of solid neutral buttons, so a page full of rows no longer outweighs its primary action. Dialog Save and the board's Confirm stay solid. The recipes set this only through the button recipe's `--ghost-button-*` input properties at zero specificity, so hover, focus, disabled and forced-colors states are unchanged and a consumer rule on those properties still wins. Markup and component APIs are unchanged.
- a333e23: The published package now includes its `CHANGELOG.md`, so release and migration notes can be read offline in `node_modules/@ghostvue/<package>/CHANGELOG.md`.
- 2274adf: The `GhostStepper` manifest summaries now say that steps can be clickable or status-only, so the existing `navigation="none"` mode is easier to find in the catalog and through the MCP server. No behavior changes.
- 8034054: The off track of the themed `GhostSwitch` now uses `--ghost-border-strong` instead of `--ghost-border-default`. In light mode the old track was under 2:1 against the page and the thumb; it is now at least 4:1 in every shipped palette and mode, and an enabled off switch is easier to tell from a disabled one.
- 47208f3: Themed components accept an explicit `undefined` wherever their `@ghostvue/vue` counterparts do. In an app that sets `exactOptionalPropertyTypes`, `v-model` on an empty ref was a type error on the themed `GhostScrollSpy`, `GhostInput`, `GhostPagination` and `GhostTagsInput`, and so was an undefined optional prop such as `label` or `value` on `GhostProgress`, `min` or `max` on `GhostNumberInput`, `dir` on `GhostTabs`, `GhostSegmentedControl` and `GhostToggleGroup`, or `name` on `GhostAvatar`, `GhostField` and `GhostSwitch`. Types only: nothing changes at runtime.
- 400cdc1: `@ghostvue/themes/components` now loads in plain Node. Relative imports in the published `dist` JavaScript name their `.js` file, so a server that keeps `@ghostvue/themes` external (for example a headless-mode Nuxt app that imports a few themed components by hand) no longer fails with `ERR_MODULE_NOT_FOUND` and needs no `build.transpile` entry for this entry point. The main `@ghostvue/themes` entry still imports `default.css` and still needs a bundler or `build.transpile` during server rendering; the Nuxt guide now says so. Export names are unchanged.
- 9f44040: Keep an inline themed `GhostToastViewport` (`:portal="false"`) inside its container. The stack took its width from the window, so in a narrow padded container, such as a card on a phone, the toasts ran past the edge and their close buttons could be cut off.
- 5f67425: Show which row the pointer is on in light mode. Items in the themed dropdown menu, context menu, menubar and submenu, options in the listbox and rows in the tree turned from white to white on hover. They now get a light tint of the text color, as Tabs do, in light and dark mode. Disabled menu items and tree rows no longer react to the pointer. A theme can set the strength with `--ghost-state-layer-hover`.
- Updated dependencies [1180c2b]
- Updated dependencies [3babad0]
- Updated dependencies [c37776f]
- Updated dependencies [1e08276]
- Updated dependencies [a102b36]
- Updated dependencies [6509b46]
- Updated dependencies [e6ce8d6]
- Updated dependencies [c862d4c]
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
- Updated dependencies [e52bb62]
- Updated dependencies [de42db3]
- Updated dependencies [be901a9]
- Updated dependencies [ada9a32]
- Updated dependencies [a244b8c]
- Updated dependencies [0d1cf14]
- Updated dependencies [6509b46]
- Updated dependencies [fec6884]
- Updated dependencies [8768c57]
- Updated dependencies [f6f24e7]
- Updated dependencies [2274adf]
- Updated dependencies [6e7316a]
- Updated dependencies [c5189de]
- Updated dependencies [e50f3b6]
- Updated dependencies [a4734b6]
- Updated dependencies [5771244]
- Updated dependencies [25d02f0]
- Updated dependencies [5771244]
- Updated dependencies [9107e13]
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
- Updated dependencies [cefe678]
- Updated dependencies [cefe678]
- Updated dependencies [6010a76]
- Updated dependencies [2e8942d]
- Updated dependencies [651b28c]
- Updated dependencies [f6500c1]
- Updated dependencies [5771244]
- Updated dependencies [f6f24e7]
- Updated dependencies [1180c2b]
- Updated dependencies [25851e8]
- Updated dependencies [b8abcde]
- Updated dependencies [df9a400]
- Updated dependencies [4f22ffa]
- Updated dependencies [50277a6]
- Updated dependencies [92b1cc8]
- Updated dependencies [9a69ec3]
- Updated dependencies [1c19ecd]
- Updated dependencies [d068db7]
- Updated dependencies [579cafe]
- Updated dependencies [2e8942d]
- Updated dependencies [682b51e]
- Updated dependencies [a333e23]
- Updated dependencies [f6f24e7]
- Updated dependencies [eea086e]
- Updated dependencies [17f0dde]
- Updated dependencies [0a0691b]
- Updated dependencies [cefe678]
- Updated dependencies [2274adf]
- Updated dependencies [0c4b17e]
- Updated dependencies [cefe678]
- Updated dependencies [651b28c]
- Updated dependencies [6509b46]
- Updated dependencies [47533c5]
  - @ghostvue/vue@0.8.0

## 0.7.0

### Minor Changes

- 5a15876: 44 components move from `experimental` to `beta`: their manifests (and the published `manifest.json` collections and docs badges) now declare `status: "beta"`. Beta means the API and spec are approved, documented and checked in CI, and a breaking change now needs a Changeset with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No runtime behavior or type changes.

  Promoted (`@ghostvue/vue`): `GhostAccordion`, `GhostAvatar`, `GhostBadge`, `GhostButton`, `GhostCard`, `GhostChatMessage`, `GhostCheckbox`, `GhostCheckboxGroup`, `GhostCollapsible`, `GhostContextMenu`, `GhostDataGrid`, `GhostDataTable`, `GhostDialog`, `GhostDrawer`, `GhostDropdownMenu`, `GhostEmptyState`, `GhostField`, `GhostInlineAlert`, `GhostInput`, `GhostInteractiveSurface`, `GhostKbd`, `GhostLink`, `GhostMenubar`, `GhostNumberInput`, `GhostPagination`, `GhostPresence`, `GhostProgress`, `GhostRadioGroup`, `GhostScrollArea`, `GhostSegmentedControl`, `GhostSelect`, `GhostSeparator`, `GhostSkeleton`, `GhostSlider`, `GhostSpinner`, `GhostSwitch`, `GhostTable`, `GhostTabs`, `GhostTagsInput`, `GhostTextarea`, `GhostToggleGroup`, `GhostToolbar`, `GhostTooltip` and `GhostVisuallyHidden`; also the themed `GhostTagsInput` in `@ghostvue/themes`.

  Compound parts (such as `GhostDialogContent`) and the other themed wrappers keep `experimental` in their own manifests until they record their own evidence. Everything else stays `experimental`.

- c560cee: `@ghostvue/themes/recipes/board.css` now styles the `GhostBoard` pointer drag hooks. The dragged card follows the pointer with `translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y)` and rises above the column headings, and the board shows a grabbing cursor and selects no text while a drag is active. The target column (`data-drop-target`) gets an inset outline, and a line above the `data-drop-before` card or below the last card (`data-drop-end`) marks the insertion point; an empty target column turns its placeholder frame solid. The indicators take no layout space, so they never move a card. Both `data-drop-notice` tones color the column's indicators and show the dragged card's notice as an info or warning alert. Indicators keep their shapes under forced colors, use logical properties for `dir="rtl"`, follow the density, and nothing animates. Every rule stays in the `ghostvue-theme` layer with zero specificity, so a single class selector of yours overrides it.
- 6a3e96d: Add the opt-in `@ghostvue/themes/recipes/data-grid.css` recipe for the headless `GhostDataGrid`. Imported after a palette, the shared base and the table recipe (`default.css` includes it), it themes a grid inside `.ghost-theme` or `.ghost-themed-scope` from its documented hooks: the focused cell, the editing cell and a focused empty grid get the token focus ring drawn inside the box, the editor fills the cell without a border, padding or background so a single-line row keeps its height and the columns do not move, an invalid cell gets a danger border on its inline-start edge without shifting its content and shows its error on its own line, editable cells show a text cursor, and the empty state is muted and centered. Cells are at least 24 CSS pixels tall at every density, logical properties mirror under `dir="rtl"`, and forced colors use `Highlight` for focus and `CanvasText` for the invalid border. It is not part of `default.css` and no import from `@ghostvue/themes` loads it, so grids that already carry consumer CSS look the same until the app imports it; every rule is in the `ghostvue-theme` layer with zero specificity, so consumer rules still win.
- 0d97938: `GhostToggleGroup` and `GhostSegmentedControl` now render `data-orientation="horizontal"` or `data-orientation="vertical"` on the root, always present, and no longer render `aria-orientation`. ARIA does not allow `aria-orientation` on `role="group"`, so a vertical group failed axe (`aria-allowed-attr`, critical). Roles, names, pressed state, and arrow keys are unchanged. The themed recipes now select the vertical layout, the horizontal segment minimum, and both indicator axes on `data-orientation`, and both components have a registered vertical example.

  Migration (breaking for these `experimental` components): CSS that selected `[aria-orientation='vertical']` on a `ghost-toggle-group` or `ghost-segmented-control` root should select `[data-orientation='vertical']`, and `:not([aria-orientation='vertical'])` becomes `[data-orientation='horizontal']`. Upgrade `@ghostvue/vue` and `@ghostvue/themes` together: an older themed stylesheet does not lay out a vertical group rendered by the newer headless component.

- 8f87b97: Add an opt-in `beforeFirst` prop to `GhostScrollSpy` (and the `useGhostScrollSpy` option of the same name) for pages with a hero above the first section. With `before-first="none"`, no link has `aria-current="location"` or `data-state="active"` while the reading line is above the first section: at load, in server-rendered markup when neither `modelValue` nor `defaultValue` is set, and after scrolling back up. `activeId` is `undefined` there, `v-model` receives `undefined`, and `--ghost-scroll-spy-section-progress` stays `0` until the first section becomes active. The default, `'first'`, keeps today's behavior. `resolveScrollSpyActiveIndex` and `resolveScrollSpySegmentProgress` take the same value as an optional trailing argument; with `'none'` the active index is `-1` above the first target. The themed `GhostScrollSpy` forwards the prop, and the new `GhostScrollSpyBeforeFirst` type is exported from `@ghostvue/vue`.
- 21bfaad: Headless `GhostSlider` can now be sized and hidden from ordinary CSS. The root no longer sets `display`, `inline-size` or `block-size` inline (it keeps only `position: relative`, and adds `contain: layout` so the root is its own formatting context), so an `inline-size`, `block-size` or `display` from a consumer class or media query applies without `!important`. The default size now comes from empty, `aria-hidden` boxes inside the root: 12rem by 2.5rem (2.5rem by 12rem when vertical), capped at the root's size. Default-slot content still starts at the top of the root and shares that box.

  **Migration (headless only).** With no consumer CSS, the root is now a `block` box: in block flow a horizontal slider is as wide as its container instead of 12rem, and a vertical slider spans its container's width with the rail centered. It is still 12rem long in a flex row. To keep the previous box, give the root `display: inline-block` or an explicit `inline-size`. CSS you already set on the root without `!important` now takes effect.

  The themed `GhostSlider` in `@ghostvue/themes` renders as before: the recipe now sets `display: inline-block` at zero specificity instead of relying on the headless inline style, so a consumer class can also change or hide it.

- ccb8382: Themed `GhostAccordionTrigger` and the themed data table expand button now show a default chevron. Both are painted in CSS on the control's `::after` in `currentColor` at `--ghost-action-icon-size`, add no text to the accessible name, stay visible in forced colors, and turn only when reduced motion is not requested.

  - The accordion chevron points down when closed and up when open, following `data-state`. Headless accordions stay unmarked.
  - The data table chevron replaces the preset's `▸` / `▾` glyph. It points to the inline end while collapsed and down while expanded, following `aria-expanded`. A manually composed table under a themed `GhostDataTable` gets it on any button marked `data-part="expand-button"`.

  Migration: a themed accordion or data table that already puts its own chevron in the trigger or expand button now shows two marks. Mark your artwork `data-part="expand-indicator"` (a direct child of the control) to turn the default off, use the preset's new `#expandIndicator` slot, or set `content: none` on the control's `::after`.

### Patch Changes

- a0610dd: Align component manifests with the shipped markup. No runtime behavior or type changes.

  - Tabs: the renderless `GhostTabs` no longer lists a `root` part; `GhostTabsList`, `GhostTabsTrigger` and `GhostTabsContent` list their `list`, `trigger` and `content` parts and the trigger and panel `active` / `inactive` states. The themed `GhostTabs` manifest documents its props, slot and these hooks, and no longer claims an exposed `element`.
  - `GhostToggleGroup` and `GhostSegmentedControl` no longer list a `disabled` state the root never renders (group disabled is `aria-disabled`). The segmented control's `--ghost-segmented-*` variables are documented on the indicator part, where they are set, along with `data-indicator-visible`.
  - `GhostCard` documents its spotlight hooks as `data-interactive` and `data-interactive-state` (absent without spotlight) instead of `data-state` values.
  - `GhostField` lists the `required-indicator` part and drops the `control` part, which has no element. `GhostCombobox` lists the `closed`, `active` and `disabled` states and `data-highlighted`.
  - The themed `GhostContextMenu` and `GhostMenubar` manifests now describe their props, slots, parts, states and accessibility instead of a placeholder, and the headless `GhostContextMenu` no longer lists a `root` part.
  - The themed `GhostTabs`, `GhostRadioGroup`, `GhostSegmentedControl`, `GhostToggleGroup` and `GhostToolbar` manifests carry the same role, keyboard map and keyboard evidence as the headless components they wrap.
  - `GhostToastViewport` lists the new `toast-viewport/inline-section` example.

- e56fdc6: The themed `GhostProgress` indeterminate sweep now runs from inline-start to inline-end under `dir="rtl"`, instead of starting mid-track and running off the track.
- e2c7fa3: `GhostCollapsible`, `GhostCombobox`, `GhostCommandPalette`, `GhostContextMenu`, `GhostDatePicker`, `GhostDialog`, `GhostDrawer`, `GhostDropdownMenu`, `GhostHoverCard`, `GhostPopover`, `GhostSelect`, `GhostToastProvider` and `GhostTooltip` render no element, so a `class`, `style` or other attribute passed to them is dropped. In development each now logs one [GHOST124](https://github.com/zprue743/ghostvue/blob/master/docs/warnings.md#ghost124) warning per instance that names the dropped attributes and the parts to put them on, or says to wrap the root in an element, like `GhostTabs` does with GHOST122. Before, most of these roots logged Vue's generic extraneous-attributes warning, and `GhostSelect` and `GhostCombobox` dropped the attributes silently. The same applies to the themed roots, which forward attributes to the headless ones. Production behavior is unchanged.
- e56fdc6: Themed `GhostSeparator` no longer wraps its root in a `span.ghost-themed-scope`, so `as="li"` renders valid list markup. The recipe attaches through `data-themed` on the separator root, which is now the component's `$el`.
- 378f661: Forward what the themed manifests already describe. The themed `GhostAccordion` and `GhostAccordionContent` now forward `element`, `focus()` and `blur()` from the headless parts, as the themed trigger does. The themed `GhostCalendarHeader`, `GhostCalendarHeading`, `GhostCalendarPrevButton`, `GhostCalendarNextButton` and `GhostCalendarCell` forward `element`, `focus()` and `blur()` like the themed grid, and a ref on the themed `GhostCalendar` root now exposes `element` as its `.ghost-themed-scope` container. The themed `GhostPagination` now passes the `page` and `ellipsis` slots, with their slot props, to the headless component instead of always rendering the defaults.
- 0946ca7: Themed component manifests in `@ghostvue/themes` (and its published `manifest.json` collection) now carry a `spec` link to the approved headless spec they wrap, and the `@ghostvue/vue` `GhostSegmentedControlIndicator` manifest links the segmented control spec. No component `status`, runtime behavior or type changes.
- c629471: Type fix for render functions that pass explicit type arguments to the themed `GhostSelect` and `GhostSlider`. `h(GhostSelect<true>, …)` now requires `multiple: true`, `h(GhostSelect<false, string>, …)` requires a string `defaultValue`, and `h(GhostSlider<true>, …)` requires `range: true`. Without those props the component already emitted a different payload at runtime (strings instead of `string[]`, `undefined` after a native form reset, or a number instead of a tuple) than the handler's type promised, so this rejects code that was already wrong rather than breaking the API. Templates, which infer these type arguments from the same props, and calls without explicit type arguments are unchanged. Types only; no runtime change.
- Updated dependencies [378f661]
- Updated dependencies [1eb5e6a]
- Updated dependencies [e26d68f]
- Updated dependencies [f109764]
- Updated dependencies [5a15876]
- Updated dependencies [c560cee]
- Updated dependencies [4af865f]
- Updated dependencies [5558a4f]
- Updated dependencies [8641e2f]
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
- Updated dependencies [e2c7fa3]
- Updated dependencies [0d97938]
- Updated dependencies [0d97938]
- Updated dependencies [70393ad]
- Updated dependencies [70393ad]
- Updated dependencies [8f87b97]
- Updated dependencies [6053844]
- Updated dependencies [24223af]
- Updated dependencies [21bfaad]
- Updated dependencies [e56fdc6]
- Updated dependencies [0946ca7]
- Updated dependencies [0d97938]
  - @ghostvue/vue@0.7.0

## 0.6.0

### Minor Changes

- 5763e8d: Add the opt-in `@ghostvue/themes/recipes/board.css` recipe for the headless `GhostBoard`. Imported next to a palette and the shared base, it themes a board inside `.ghost-theme` or `.ghost-themed-scope` from its documented hooks: a horizontally scrolling column layout with a token gap and a minimum column width apps can set through `--ghost-board-column-min-width`, sticky column headings, and the card frame with distinct pending, failed and fixed (not movable) states, with density-aware spacing, logical properties for `dir="rtl"` and forced-colors support. In the Move to… dialog it makes Cancel an outline button and gives the move error and `info` notices their tone. It is not part of `default.css` and no import from `@ghostvue/themes` loads it, so boards that already carry consumer CSS look the same until the app imports it; every rule is in the `ghostvue-theme` layer with zero specificity, so consumer rules still win. The recipe does not animate moves.

  The button and inline alert recipes now read input properties that let another stylesheet restyle one control's default look without depending on import order: `--ghost-button-background`, `--ghost-button-border-color`, `--ghost-button-foreground`, `--ghost-button-fill` and `--ghost-button-shadow` for the solid button, and `--ghost-inline-alert-background`, `--ghost-inline-alert-border-color` and `--ghost-inline-alert-foreground` for the soft alert. Unset, they change nothing.

- dda4fb5: `defineTheme()` accepts a `monoFamily` input (and the `define-theme` CLI a `--mono-family` flag) so a generated theme can set its own code face. It sets only `--ghost-type-family-mono`, which prose inline code, bare `pre`, `kbd`, and `GhostCodeBlock` read, under `[data-ghost-theme='name']`. It is validated like `fontFamily` and does not load fonts. `fontFamily` still does not change the code face, and omitting `monoFamily` generates the same CSS as before. The input is unrelated to the `mono` flagship palette.
- a7f664c: The opt-in `@ghostvue/themes/recipes/gantt.css` recipe now styles `GhostGantt` for print. Under `@media print` the treegrid no longer scrolls or clips (`overflow: clip`, as wide as its rows) and prints every display row, the header row and Task column are no longer sticky, the Edit dates button and the start and finish edges are hidden, bar, milestone and cell fills print without background graphics (`print-color-adjust: exact`), a hover tint or focus ring left from the screen does not print, and rows shrink to two text lines when the app sets no `--ghost-gantt-row-height`.

  Two new custom properties, `--ghost-gantt-window-start` and `--ghost-gantt-window-rows`, active only in print, let one chart print a window of its display rows under its own header, so a print preview with one chart per page repeats task names and date headings on every page. The recipe reads them and never declares them.

  Apps that import the recipe print differently: consumer rules still win, so a block-size cap on the treegrid or root now needs `@media screen` to print every row, and with an explicit `data-ghost-mode="dark"` every cell prints its dark background because fills always print.

- edd8764: Add the opt-in `@ghostvue/themes/recipes/gantt.css` recipe for the headless `GhostGantt`. Imported next to a palette and the shared base, it themes a chart inside `.ghost-theme` or `.ghost-themed-scope` from its documented hooks: the grid, bars, milestones, connectors, the today line, and the selected, previewing, invalid, clipped and dangling states, with density-aware defaults for `--ghost-gantt-day-width` and `--ghost-gantt-row-height`, a narrow layout below a 40rem container width, forced-colors and reduced-motion support. It is not part of `default.css` and no import from `@ghostvue/themes` loads it, so charts that already carry consumer CSS look the same until the app imports it; every rule is in the `ghostvue-theme` layer with zero specificity, so consumer rules still win.
- ca1a45e: Add the opt-in `@ghostvue/themes/recipes/layout.css` layout utilities: `data-layout="stack"`, `data-layout="inline"` and `data-layout="grid"` for a vertical stack, a wrapping row and a responsive auto-fill grid on any element. `data-layout-gap="sm | md | lg"` sets the gap from the existing `space.stack.*` tokens (`md` when absent), so palettes and `data-ghost-density`, including a nested density, apply with no new tokens. `--ghost-layout-min` sets the grid track minimum (default `16rem`) on the grid itself; children of a layout reset it, so nested grids keep their own default. The stylesheet matches only these values, is not part of `default.css` or `base.css`, and no import from `@ghostvue/themes` loads it, so an app's own `data-layout` attribute is untouched until it imports the file; every rule is in the `ghostvue-theme` layer with zero specificity, so consumer rules still win. Apps that use `strictTemplates` can reference the new types-only `@ghostvue/themes/layout` entry to type `data-layout`, `data-layout-gap` and `--ghost-layout-min`, with completion and errors for unknown values; apps that do not reference it see no new types.
- 069e28c: Narrow the `v-model` payload of `GhostSlider` and `GhostSelect` so they bind to the ref you use under `vueCompilerOptions.strictTemplates`. Runtime behavior does not change.

  - `GhostSlider` (headless and themed) is generic on `range` and emits the new `GhostSliderModelValue<Range>` type: a `number` without `range`, a `readonly [number, number]` with it, and `GhostSliderValue` when `range` is bound to a `boolean`. `modelValue` and `defaultValue` still accept `GhostSliderValue`, so wide refs keep compiling.
  - `GhostSelect` (headless and themed) emits `string` instead of `string | undefined` when `default-value` is a string, because a native form reset then restores that string. `GhostSelectModelValue` and `GhostSelectProps` gain an optional second type parameter for the `defaultValue` type. Without a string `default-value`, the payload stays `string | undefined`.
  - **Type break:** the headless `GhostSlider` is now a generic SFC, so `InstanceType<typeof GhostSlider>` from `@ghostvue/vue` no longer resolves. Type template refs with `GhostSliderExposed`, and read props with `Parameters<typeof GhostSlider>[0]`. `InstanceType` of the themed `GhostSlider` still works.
  - In `h()`, pass a type argument to get the narrowed payload, for example `h(GhostSlider<false>, …)` or `h(GhostSelect<false, string>, …)`. Without one, `h()` types the handler with the wide union.

- c10377f: Add the opt-in `@ghostvue/themes/recipes/query-builder.css` recipe for the headless `GhostQueryBuilder`. Imported next to a palette and the shared base, it themes a builder inside `.ghost-theme` or `.ghost-themed-scope` from the root's `ghost-query-builder` class and its documented hooks: groups with their header, conditions and actions laid out in rows, framed and indented nested groups, and condition rows whose Field, Operator and Value wrap at narrow widths, with density-aware spacing, logical properties for `dir="rtl"` and forced-colors support. Negated groups, conditions and groups with issues, retired fields, OR groups, and disabled and read-only builders are each marked by shape as well as color, without dimming text. It is not part of `default.css` and no import from `@ghostvue/themes` loads it, so builders that already carry consumer CSS look the same until the app imports it; every rule is in the `ghostvue-theme` layer with zero specificity, so consumer rules still win. Buttons, selects and value editors keep their own recipes.
- ede67b9: Add an opt-in shared palette sheet for apps that load several palettes.
  `@ghostvue/themes/palettes/shared.css` holds the tokens every palette shares,
  and `@ghostvue/themes/palettes/<name>.css` (`default`, `calm`, `vibrant`,
  `mono`) holds the rest of each palette, which roughly halves palette CSS
  transfer for four or more palettes. `defineTheme` returns the same split as
  `paletteCss` (CLI `--palette-only`), stamped with the shared sheet's content
  hash; `sharedSheetHash`, `checkPaletteSheet`, and the CLI's `--check` detect
  a sheet generated for another shared sheet. `base.css` now starts with the
  `ghostvue-theme.shared, ghostvue-theme.palette` layer order statement. Full
  palette sheets and `defineTheme().css` are unchanged.
- d75cc12: The overlay, menu and disclosure triggers type their `as` target, headless and themed: `GhostDialogTrigger`, `GhostDrawerTrigger`, `GhostPopoverTrigger`, `GhostTooltipTrigger`, `GhostHoverCardTrigger`, `GhostDropdownMenuTrigger`, `GhostContextMenuTrigger`, `GhostMenubarTrigger`, `GhostCollapsibleTrigger` and `GhostAccordionTrigger`. `as` is now a type parameter (`TTarget`), as on `GhostLink`, so with `vueCompilerOptions.strictTemplates` a trigger composed onto a component checks that component's props: `<GhostDialogTrigger :as="GhostButton" variant="soft" size="sm">` types `variant` and `size`, and a missing or mistyped required prop of the target is a compile-time error. A trigger's own props (`disabled`, and `longPressDelay` and `focusTarget` on the context menu trigger) keep their types. Attributes of the default element that the target does not declare (`aria-label`, `@click`) are still accepted. An element target admits that element's attributes, so `as="div"` no longer accepts button-only attributes such as `type` or `form`. Default usage is unchanged, and runtime defaults and behavior are the same.

  The themed `GhostContextMenuTrigger` declares `longPressDelay` (default `500`, as on the unstyled trigger) and forwards it, so the prop stays in its public type. The manifests of the converted headless triggers list the `as` prop type as `Ghost…TriggerElement | TTarget`.

### Patch Changes

- 77b30da: `GhostTabs` renders no element, so a `class`, `style` or other attribute passed to it is dropped. In development it now logs one [GHOST122](https://github.com/zprue743/ghostvue/blob/master/docs/warnings.md#ghost122) warning per instance that names the dropped attributes and says to put them on `GhostTabsList` or a wrapper element, instead of Vue's generic extraneous-attributes warning. The same applies to the themed `GhostTabs`. Production behavior is unchanged.
- Updated dependencies [2476e22]
- Updated dependencies [e84df80]
- Updated dependencies [a0b046a]
- Updated dependencies [1e855d6]
- Updated dependencies [1ca191a]
- Updated dependencies [89ebffb]
- Updated dependencies [f20a65a]
- Updated dependencies [fba8602]
- Updated dependencies [95dbf24]
- Updated dependencies [069e28c]
- Updated dependencies [8a90107]
- Updated dependencies [f874e41]
- Updated dependencies [c9a05c7]
- Updated dependencies [7c87e40]
- Updated dependencies [15bff36]
- Updated dependencies [15dbe2d]
- Updated dependencies [77b30da]
- Updated dependencies [d75cc12]
  - @ghostvue/vue@0.6.0

## 0.5.0

### Minor Changes

- 569fe68: `GhostDataTable` and `useGhostDataTable` accept `enablePagination` (default `true`). When `false`, a local table shows every filtered and sorted row as one page: `getRowModel()` returns the pre-pagination rows, `pageCount` is `1`, and the `pagination` v-model is ignored. Server tables (`manualPagination`) ignore the option. The themed `GhostDataTable` forwards it.
- 95264ed: `GhostDataTable` and `useGhostDataTable` add opt-in query-wide selection for server-paged, server-filtered tables. Set `enableQuerySelection` (with `manualPagination` and `manualFiltering`) and bind `v-model:selection`: once the visible page is fully selected, `selectAllMatching()` turns the selection into `{ mode: 'query', query, excludedIds, matchCount, matchCountExact }`, a frozen snapshot of the committed filters plus the rows the operator unchecked afterwards, so a bulk action can send it to the server without downloading every matching id. New bindings and template ref members: `selection`, `selectedCount`, `selectedCountKind`, `canSelectAllMatching`, `selectAllMatching`, and `selectionAnnouncement`; `rowCountExact: false` marks an estimated total. A filter change clears a query selection. `GhostDataTablePreset` and `GhostDataTableTable` render a polite selection live region (localize it with `selectionAnnouncementLabel`), and the preset's `#bulkActions` slot gets `selection`, `excludedCount`, `selectedCountKind`, `canSelectAllMatching`, and `selectAllMatching`. The themed `GhostDataTable` forwards the new props, event, and exposed members.

  Existing tables are unchanged unless they opt in. With `enableQuerySelection`, `selection` is the source of truth: `selectedRowIds` becomes a read-only projection that is `[]` in `query` mode, a bound `selectedRowIds` is ignored with a development warning (`GHOST044`), and `#bulkActions` `selectedCount` counts the whole query selection.

- 3beb7a9: Scoped styles now reach portaled content roots. The `*Content` parts of dialog, drawer, popover, hover card, tooltip, dropdown, context and menubar menus, submenus, select, combobox, command palette and date picker, the dialog, drawer and command palette overlays, and the toast viewport put the consumer's `<style scoped>` attribute on the element that receives `class`. This holds whether the part teleports or renders with `:portal="false"`, for both the headless parts in `@ghostvue/vue` and the themed parts in `@ghostvue/themes`. When the part is the single root of your component, it also gets the scope attributes Vue passes down from that component's parents, as an element root would.

  A scoped `.booking-dialog { inline-size: 40rem }` on `GhostDialogContent` used to match nothing and now applies. Review scoped rules on these parts before upgrading: rules that silently did nothing will start to apply. Unscoped and `:global()` rules keep working, and `:slotted()` rules and parts rendered from render functions (no scope id) are unchanged.

- ac7deb0: Themed `GhostSwitch` paints a smaller track: 16, 20 and 24px tall for `sm`, `md` and `lg` at comfortable density, proportioned from the control label font. The button keeps the control-size height as its hit target, so rows keep their height and coarse pointers still get 44px. The thumb keeps an inset in compact density instead of filling the track.
- 6b9c45e: `GhostLink` and `GhostBreadcrumbLink` (headless and themed) type their `as` target. `as` is now a type parameter (`TTarget`), so with `vueCompilerOptions.strictTemplates` the props of a component target are checked: `<GhostLink :as="RouterLink" to="/settings">` types `to`, and a missing or mistyped required prop of the target is a compile-time error. Attributes of the anchor that the target does not declare (`aria-label`, `@click`) are still accepted. An element target admits that element's attributes, so `GhostBreadcrumbLink as="button"` no longer accepts anchor-only attributes such as `href`. `GhostLink` sets `href` only on a native anchor, as before, so `href` is now a type error with a component target. Default usage and `as="a"` are unchanged, and nothing changes at runtime.

  `@ghostvue/vue` exports `GhostAsAttributes`, the attribute type that follows an `as` target. The headless `GhostLink` slots (`default`, `externalIndicator`) are typed as optional, which they always were at runtime. Both components' manifests list the `as` prop type as `GhostLinkElement | TTarget` (`GhostBreadcrumbLinkElement | TTarget`).

### Patch Changes

- Updated dependencies [8403010]
- Updated dependencies [569fe68]
- Updated dependencies [95264ed]
- Updated dependencies [addb7d7]
- Updated dependencies [3beb7a9]
- Updated dependencies [e462284]
- Updated dependencies [4807f49]
- Updated dependencies [6b9c45e]
  - @ghostvue/vue@0.5.0

## 0.4.0

### Minor Changes

- 12bec6c: Add an `accessibleLabel` prop to the `GhostCalendarGrid` `#cell` slot and the `GhostCalendarCell` default slot. It is the full localized date the cell already uses as its `aria-label`, such as "Saturday, June 15, 2024", and is not the visible day; render `date.day` for the day number. The `formattedDate` slot prop is deprecated: it is still passed with the same value and type, and will not be removed before 1.0. Themed `GhostCalendarGrid` and `GhostCalendarCell` now type their slots the same way, and `@ghostvue/themes` re-exports `GhostCalendarGridCellSlotProps`. The Calendar guide adds a themed custom day cell example that keeps the day number and marks days with a dot.
- 428d660: Add chat building blocks.

  - `GhostScrollArea` gains opt-in `stickToBottom`: the view follows new content while the reader is at the bottom, stops as soon as they scroll up (wheel, keys, scrollbar, touch, or assistive technology), and resumes when they return to the bottom. `v-model:stuck` reports and controls following, the exposed `scrollToBottom(options?)` returns to the latest content, and `data-stuck` mirrors the state. Following is instant, never moves focus, keeps a keyboard-focused control on screen, and pauses while a pointer or finger is down. `useGhostScrollArea` accepts `stickToBottom`, `stuck`, and `onStuckChange` and returns `stuck` and `scrollToBottom`. The themed `GhostScrollArea` forwards the props and model and now exposes `element` and `scrollToBottom()`. With `orientation="horizontal"` the prop is ignored with development warning `GHOST028`.
  - `GhostTextarea` gains opt-in `submitOnEnter`: `Enter` submits the form owner with `requestSubmit()` and `Shift+Enter` inserts a newline. IME composition, read-only textareas, and held-key repeats never submit, and a consumer `@keydown` runs first and can cancel it. Without a form owner, `Enter` stays native and development warning `GHOST029` is logged.
  - New experimental `GhostChatMessage` and `useGhostChatMessage`: one `<article>` per message with `avatar`, `header`, `bubble`, and `footer` parts, `side` (`start` or `end`), arrival `status` (`complete`, `typing`, or `streaming`), and a visually hidden `typingLabel`. The header names the article; the component never sets `aria-busy`. The themed `GhostChatMessage` adds side-aware bubbles, a forced-colors outline, and typing dots that stop under reduced motion.

  Fix: a focused `GhostScrollArea` root keeps its `tabindex`, `role`, and `aria-label` until it loses focus when tabbable content arrives, so focus no longer drops to the page.

- c5bf52a: Add `GhostRadioCard` and `GhostCheckboxCard` (experimental), card-shaped members of `GhostRadioGroup` and `GhostCheckboxGroup`. Each renders a native `<label>` around the group's existing radio or checkbox, so a click anywhere on the card selects it with no script, and the group keeps its model, form submission, reset, and keyboard behavior. The card root mirrors `data-state="checked"` and `data-disabled` for styling. The default slot names the option through `aria-labelledby`, and an optional `description` slot becomes its accessible description. The themed cards reuse the card surface tokens, draw a doubled primary border and selected tint, show one focus ring on the card, and keep a thicker `Highlight` border in forced colors.

  Fix: `GhostRadioGroupItem` now calls a consumer `@change` listener after its own handler instead of dropping it.

- f0bcb68: Add `GhostCodeBlock` and a clipboard helper. `GhostCodeBlock` renders a code sample from markup your own highlighter produced (Shiki, Prism, highlight.js, or none), passed in the default slot, with the raw text as `code`. It adds a header with a title, a language label and an `actions` slot, a Copy button whose name and visible text never change, a polite status announcement, horizontal scrolling for long lines (the `<pre>` becomes a named tab stop only while it overflows), and an optional fold (`foldLines`, `v-model:expanded`) that clips long samples visually while every line stays available to screen readers. Copy writes `code` or `copyText`, never the rendered markup. When the write fails, the code is selected and `Ctrl+C`, `⌘C` or the device's Copy menu completes the copy with the same text. `copySettled` reports each result. `useGhostCodeBlock` exposes the same behavior for custom markup. GhostVue bundles no highlighter and the component never calls `v-html`.

  `useGhostClipboard` gives any copy control the same state (`idle`, `copied`, `failed`), a keyed announcement for a live region, and a latest-request-wins rule; `writeClipboardText` is the stateless write underneath and resolves `false` instead of throwing during SSR, on insecure origins, and when the write is denied.

  The themed `GhostCodeBlock` in `@ghostvue/themes` adds the surface, border, quiet Copy and fold buttons, a check mark while copied, the failure text, and a fade over the last visible line of a collapsed sample. It ships as `recipes/code-block.css` and in `default.css`. A new semantic token, `--ghost-type-family-mono`, sets the code font. New development warnings: GHOST035 (a `<pre>` inside the slot) and GHOST036 (an invalid `foldLines`).

- 3034f1d: Add a `variant` prop to themed `GhostCollapsibleContent` and `GhostTabsContent`. The default `framed` keeps today's panel. `plain` removes the panel's border, corner radius, background, and padding, so a disclosure or tab panel can sit inside a `GhostCard`, a code block, or another surface that already draws a frame. Plain panels keep their focus behavior: a tab panel stays a tab stop with the same focus ring, and a collapsible panel lets focus rings on controls at its edge paint past it where the browser supports `overflow-clip-margin`. Collapsible open and close motion is unchanged. `@ghostvue/themes` exports the `GhostCollapsibleContentVariant` and `GhostTabsContentVariant` types.
- e2119d4: Add a `size` prop (`'sm' | 'md' | 'lg'`, default `md`) to themed `GhostSegmentedControl`, `GhostToggleGroup`, `GhostTabsList` and `GhostSelectTrigger`, so each lines up with a `GhostButton` or `GhostInput` of the same size in a toolbar. Height, label size and padding come from the shared `control.size.*` tokens in every density, `sm` and `lg` render `data-size` on the root, list or trigger, and touch screens keep a 44px target at every size. `@ghostvue/themes` exports the `GhostSegmentedControlSize`, `GhostToggleGroupSize`, `GhostTabsListSize` and `GhostSelectTriggerSize` types.

  `GhostSelectTrigger` now consumes `size` instead of passing it through, so a component `as` host that declares its own `size` prop no longer receives it.

  Two height fixes come with it. At device scale factor 2 in Chromium, a default segmented control or toggle group track is now 36px like the input beside it, not 37px. A `lg` `GhostInput` or tab trigger, and a default one in spacious density, no longer grows half a pixel or more past its control size: both now use the action label line height, as `GhostButton` does.

- c369659: Add `emptyDescription` and `emptyActions` layout slots to `GhostDataTablePreset`. List them in `layoutSlots` to put a description and actions, such as a **Clear filters** button, in the empty-state row. The title still comes from `emptyTitle` at `emptyHeadingLevel`, so the row keeps one heading. Without the opt-in, the empty row is unchanged and a column with either id keeps its cell slot. The themed preset forwards both slots.
- 5208209: `defineTheme()` accepts a `fontFamily` input (and the `define-theme` CLI a `--font-family` flag) so a generated theme can carry its own typeface. It sets both `--ghost-type-family-sans` and `--ghost-action-label-family` under `[data-ghost-theme='name']`, so action labels such as buttons, badges and checkboxes follow the theme font too. Values that could break out of the CSS declaration (`;`, braces, `<`, `>`, backslashes, parentheses, newlines, unbalanced quotes) throw. Omitting `fontFamily` generates the same CSS as before. The input does not load fonts.
- 9809bad: Give themed form controls one width rule: intrinsic by default, fill inside `GhostField`, `block` forces full width.

  - `GhostSelectTrigger` no longer sets `width: 100%`. It takes its label's width in toolbars, table cells and block containers, and still fills a `GhostField` or grid cell. A new `block` prop restores full width anywhere.
  - A horizontal `GhostSlider` now fills a `GhostField`. Elsewhere it stays 12rem wide, and an `inline-size` from `class` or `style` now applies.
  - `GhostNumberInput` puts `class` and `style` on a new frame around the whole control instead of the text input, so `inline-size` sizes the control. Other attributes still reach the text input. Rules that styled the text box through `class` should target `.ghost-number-input__input` beneath that class instead. Its default text box is about eight digits wide instead of the native 20 characters.

- 097f291: Add `success` and `warning` tones to themed `GhostInlineAlert` and `GhostProgress`, with the same status-token mapping as `GhostBadge`. An inline alert reads `--ghost-status-<tone>-fg`, `-bg`, and `-border` in every variant; `solid` swaps the foreground and background and has no gradient, and outline and ghost buttons in `#actions` take the alert's text color, as in a danger alert. A progress bar fills with `--ghost-status-<tone>-fg`, and its reduced-motion pulse dips only to 80% opacity so the fill keeps at least 3:1 against the track. Existing tones and defaults are unchanged, and there is no `info` tone. With a status tone on `GhostProgress`, say the status in text through `label`, `valueText`, or visible copy linked with `aria-describedby`.
- 5445638: Add `GhostListbox` (experimental), a standalone, always-visible listbox for surfaces such as a mail message list, a file list, or a picker panel. `GhostListbox`, `GhostListboxOption`, `GhostListboxGroup`, and `GhostListboxLabel` follow the WAI-ARIA APG listbox pattern: one Tab stop rendered as `tabindex`, arrow, `Home` / `End`, and typeahead movement, `orientation` with right-to-left support, and `loop`. Single mode has a `string | undefined` model and optional `selectionFollowsFocus`; `multiple` (typed from the template, as in `GhostSelect`) has a `string[]` model in selection order with the APG multi-select keys (`Space`, `Shift+Arrow`, `Shift+Space`, `Ctrl+Shift+Home` / `End`, `Ctrl+A`, with `Cmd` on macOS) and desktop pointer selection whose plain click is set by `selectionBehavior` (`toggle` or `replace`). Focus moves to the next option when the focused one is removed, the selection is never changed by removal or filtering, and `focusOption(value)` moves focus without selecting. The themed parts in `@ghostvue/themes` use the Select row tokens for the active density, the shared selected fill and focus ring, a coarse-pointer touch floor, and forced-colors styles.

  `GhostContextMenuTrigger` gains `focusTarget` (default `'self'`, unchanged behavior). `focusTarget="descendant"` makes the trigger a passive wrapper around a composite such as `GhostListbox`: no tab stop or popup attributes, the menu opens for the option under the pointer or the focused option (selecting it if it was not selected), keyboard opening anchors at that option, a pointer down on another row closes the menu, and focus returns to the option, or to the list's next option when the menu action removed it. New development warnings: GHOST030 to GHOST034, GHOST037, and GHOST038.

- 088bc06: Component manifests gain a `summary`: one plain-language line of 12 words or fewer that says what the component is for, such as "Button for actions, with loading and disabled states." Every manifest in `@ghostvue/vue/manifest.json`, `@ghostvue/themes/manifest.json`, and the `@ghostvue/mcp` bundle now has one and uses `schemaVersion` `1.2.0`. The longer `description` is unchanged. The manifest schema (`https://ghostvue.dev/schemas/v1/manifest.schema.json`) defines `summary` as optional, so documents with `schemaVersion` `1.0.0` or `1.1.0` stay valid; tools reading older documents should fall back to `description`.
- 2ec8ca6: `GhostDropdownMenuCheckboxItem`, `GhostContextMenuCheckboxItem` and `GhostMenubarCheckboxItem` now accept plain `v-model` (`modelValue` / `update:modelValue`) alongside `v-model:checked`, matching `GhostCheckbox` and `GhostSwitch`. Before this, plain `v-model` compiled, type-checked and rendered, but the item ignored it. Every toggle emits both `update:checked` and `update:modelValue`; when both props are bound, `checked` decides the rendered state.
- 0d31dec: Add prose styles: put the `ghost-prose` class on an article and its headings, paragraphs, lists, links, inline code, keys, bare `pre` samples, quotes, tables, and media are styled from semantic tokens, in both color modes and at every density, with no app CSS and no JavaScript. The styles ship in `default.css` and as the opt-in `@ghostvue/themes/recipes/prose.css`. Every rule has zero specificity in the `ghostvue-theme` layer, so any consumer rule wins. Prose stops at `.ghost-not-prose` and at any element with a `data-part` attribute, so GhostVue components inside an article keep their own recipes and only take block spacing; putting the class on or inside a component part restores prose there. Headings read `--ghost-prose-scroll-margin` for sticky headers.

  Add the `--ghost-type-family-mono` semantic token (`type.family.mono`), a system monospace stack that prose inline code, `pre`, and `kbd` read. `defineTheme`'s `fontFamily` does not set it, and it is unrelated to the `mono` flagship theme.

- 8fdc0be: Add `GhostStepper`, a progress indicator for multi-step flows. It renders a labelled `nav` with an ordered list of native button triggers, marks the current step with `aria-current="step"`, and reads each step's position, label and status ("Completed" or "Has errors") as its accessible name. `navigation` sets which steps can be reached: `linear` (the default: earlier steps, completed steps, and the first step that is not complete), `free`, or `none` for a non-interactive status display. `v-model` is typed from the `value` of the `steps` you pass, and steps can carry `description`, `completed`, `invalid` and `disabled`. When the trigger with focus becomes disabled or is removed, focus moves to the current step. Slots replace the indicator, label, description and separator. `useGhostStepper` exposes the same reachability model for fully custom markup.

  The themed `GhostStepper` in `@ghostvue/themes` adds `size` (`sm`, `md`, `lg`), uses the `control.size` tokens for its targets, supports vertical layouts, and hides labels other than the current step's when the stepper is too narrow for them. New development warnings: GHOST025 (no steps), GHOST026 (duplicate step value) and GHOST027 (`modelValue` matches no step).

- 163ddf5: Support `vueCompilerOptions.strictTemplates` for native attributes and listeners. Every headless and themed component that renders an element now admits its host element's attributes and listeners (`id`, `name`, `placeholder`, `href`, `aria-*`, `@click`, and so on) in its public prop type, so strict templates report only real mistakes such as a misspelled prop. Runtime behavior is unchanged: these are still fallthrough attributes. Providers that render only their slot, such as `GhostDialog` and `GhostTabs`, do not admit them, because Vue has no element to put them on.

  - New `GhostHostAttributes` and `GhostCustomAttributes` types in `@ghostvue/vue`. Augment `GhostCustomAttributes` (camelized keys such as `dataTestid`) to accept your own attributes on every GhostVue component, or set `vueCompilerOptions.dataAttributes: ["data-*"]` to skip checking `data-*` attributes everywhere.
  - `@ghostvue/themes` types its `data-gradient` and `data-material` utility attributes on plain elements and on components, and exports `GhostGradientUtility`, `GhostMaterialUtility`, and `GhostThemedComponent`.
  - Attribute values are now type-checked even without `strictTemplates`, as on native elements. A widened value can need a literal type, for example `h(GhostVisuallyHidden, { 'aria-live': 'polite' } as const)`.
  - `GhostCheckbox`, `GhostSlider`, and the context menu, dropdown menu, and menubar checkbox items declare their props with types instead of runtime objects. Defaults and boolean handling are unchanged, and the menu checkbox items no longer log a development prop-type warning when `as` is a component, which their type already allowed.

  Known gaps under `strictTemplates`: props meant for a component passed to `as` (pass them with `v-bind="{ variant: 'soft' }"` for now), and `v-model` on `GhostSlider` or `GhostSelect` bound to a narrower ref than the emitted union.

- ca171d0: Add print defaults to the theme CSS. Under `@media print`, a theme host with no `data-ghost-mode` (and any nested theme host that inherits it) uses the light palette and `color-scheme: light`, even when the system prefers dark. An explicit `data-ghost-mode` is kept in print and is the opt-out. Shadow tokens (`--ghost-elevation-*-shadow`, `--ghost-elevation-*-highlight`, and the `--ghost-action-*` shadows) drop to a transparent zero shadow, and the themed toast viewport and overlay surfaces (dialog, drawer, and command palette with their scrims, popover, hover card, tooltip, select, combobox, date picker, and dropdown, context, and menubar menus) are hidden. Generated palette sheets and `defineTheme()` output gain the same print block.
- 81ff7a5: Scoped styles now reach themed components that wrap their root. `GhostAvatar`, `GhostBadge`, `GhostButton`, `GhostCheckbox`, `GhostCheckboxGroup`, `GhostField`, `GhostInput`, `GhostInteractiveSurface`, `GhostKbd`, `GhostLink`, `GhostMenubar`, `GhostPagination`, `GhostProgress`, `GhostRadioGroup`, `GhostSeparator`, `GhostSlider`, `GhostSpinner`, `GhostStepper`, `GhostSwitch`, `GhostTextarea`, `GhostToolbar`, `GhostTable`, `GhostDataTablePreset` and `GhostDataTableTable` copy the consumer's `<style scoped>` attribute from their `.ghost-themed-scope` wrapper to the element that receives `class`.

  A scoped `.plans { gap: 0 }` on `GhostRadioGroup` used to match nothing and now applies to its `<fieldset>`. Review scoped rules on these components before upgrading: rules that silently did nothing will start to apply. Rules written with `:deep()` from your own element keep working. Portaled content roots are unchanged.

- b2bf5c7: `@ghostvue/themes` exports `semanticTokens`, the semantic entries of `tokens` with the same keys and objects, plus `SemanticToken` and `SemanticTokenName` types. Every entry has a `cssVar`, so `Object.values(semanticTokens).map((token) => token.cssVar)` type-checks without an `'cssVar' in token` guard or a cast. `tokens` is unchanged and still includes the primitives, which have no `cssVar`.

### Patch Changes

- 259276b: `GhostDatePicker` errors now flow into the surrounding `GhostField` and `GhostForm`. A rejected date or range (for example from `validateRange` or `isDateDisabled`) marks the field holding that input invalid and shows the picker's reason in `GhostFieldError`, instead of the form's message for an empty value. A range-wide error goes to the start field only, so it is announced once, and the input links the field's error instead of the picker's own description. Inside `GhostForm`, picker errors block submit, count in `isInvalid`, `fieldErrors`, `getFieldError`, and `issues`, and a submit attempt, `validate()`, or `validateField()` reveals uncommitted drafts and `required`. Rejected or uncommitted drafts can no longer submit a stale committed value. `clearErrors` and `setFieldErrors` do not remove picker errors. Disabled, readonly, and standalone pickers outside a `GhostField` are unchanged. If you render the slot `errors` beside a field yourself, remove that copy to avoid showing the message twice.

  The themed `GhostDatePicker` now types its default slot like the headless root, so `errors` is `GhostDatePickerError[]` instead of `any`.

- e02c074: Fix nested theme hosts in the generated token sheets (`tokens.css`, `calm.css`,
  `vibrant.css`, `mono.css`, and `defineTheme` output). A nested
  `data-ghost-theme` host that also sets `data-ghost-mode` keeps its own palette
  whatever theme an ancestor uses and whatever order the sheets load in, and its
  own `data-ghost-density` applies under an ancestor that pins
  `data-ghost-mode`. Rules that reach below a host now sit in `@scope` and stop
  at the next nested host, so each element follows its nearest theme host.
  Selectors keep zero specificity. Each sheet grows by about 1.9 kB gzipped.
- d1b6da3: Shrink the generated token sheets (`tokens.css`, `calm.css`, `vibrant.css`,
  `mono.css`, and `defineTheme` output) by about 42% minified. Tokens that are the
  same in light and dark (type, spacing, control sizes, radius, motion, opacity)
  are now declared once per theme host instead of in every mode rule, and mode
  rules carry only the tokens that change between light and dark. Each sheet goes
  from about 143 KB to 83 KB minified and from about 7.6 to 5.9 kB gzipped.

  This also fixes a nested `data-ghost-mode` element resetting those tokens to
  their comfortable defaults. A dark island inside a compact or spacious host,
  or under a touch pointer, now keeps the host's density and touch sizing, and
  token overrides set on an ancestor wrapper reach it. No token names, selectors,
  or attributes change, and selectors keep zero specificity.

- 8e6ebea: The themed `GhostContextMenuTrigger` now renders a `<span>` when `as` is omitted, the same element as the headless `GhostContextMenuTrigger` from `@ghostvue/vue`. It previously rendered a `<button>` (or a `<div>` with `focusTarget="descendant"`), so swapping the import changed the element and list rows picked up user-agent button styling. The trigger keeps `tabindex="0"`, `aria-haspopup="menu"`, and its right-click, long-press, `Shift+F10`, and `ContextMenu` key behavior; descendant mode still adds no tab stop. To keep the previous element, pass `as="button"` (or `as="div"` for a composite such as `GhostListbox`, as the docs already show).
- Updated dependencies [12bec6c]
- Updated dependencies [428d660]
- Updated dependencies [c5bf52a]
- Updated dependencies [f0bcb68]
- Updated dependencies [63e94ca]
- Updated dependencies [c369659]
- Updated dependencies [259276b]
- Updated dependencies [5445638]
- Updated dependencies [088bc06]
- Updated dependencies [2ec8ca6]
- Updated dependencies [8fdc0be]
- Updated dependencies [163ddf5]
  - @ghostvue/vue@0.4.0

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
