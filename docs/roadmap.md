---
outline: false
---

# Component roadmap

## Available today

GhostVue is published on npm. Browse the [component catalog](./components/index.md) for
forms, overlays, navigation, feedback, and tables, or try them together in the
[billing demo](./examples/billing.md). The [release notes](https://github.com/zprue743/ghostvue/releases)
list what shipped in each version.

0.3.0 added multi-column table sorting, a custom date-range filter recipe, and
the experimental [`GhostDataGrid`](./components/data-grid.md) with keyboard
navigation and single-cell editing.

0.4.0 added a shared size option and predictable widths for form controls,
success and warning tones, typings that pass `vueCompilerOptions.strictTemplates`,
and new components: [Listbox](./components/listbox.md), [Stepper](./components/stepper.md), radio and
checkbox choice cards, chat building blocks, and a code block with prose styles.

0.5.0 added the experimental [Query builder](./components/query-builder.md)
for saved, grouped filters with text, choice, yes/no, date, and number editors,
an experimental [Board](./components/board.md) and
[Gantt chart](./components/gantt.md), and query-wide selection for server-paged
[DataTable](./components/data-table.md)s.

0.6.0 added row virtualization for long
[DataTable](./components/data-table.md)s and large server pages, bar dragging
for the [Gantt chart](./components/gantt.md), runnable issue board examples,
the experimental [Scheduler](./components/scheduler.md) and
[Line chart](./components/line-chart.md), narrower Slider and Select
`v-model` types, and opt-in themed recipes for the board, Gantt chart, and
query builder.

0.7.0 moved 62 components from experimental to beta, turned on pointer and touch
dragging for the [Board](./components/board.md), added an opt-in themed recipe
for the [data grid](./components/data-grid.md), let ordinary CSS size the
headless [Slider](./components/slider.md), and fixed keyboard focus across
menus, popovers, tabs, and toolbars.

0.8.0 added four experimental components: a
[navigation shell](./components/navigation-shell.md), a
[diff view](./components/diff.md), a
[bar chart](./components/bar-chart.md), and an [icon](./components/icon.md) for
artwork your app supplies. It moved file upload, the Gantt chart, the line
chart, the query builder, and scroll spy to beta, let one
[hover card](./components/hover-card.md) or
[tooltip](./components/tooltip.md) serve many triggers, added a themed recipe
for the [Scheduler](./components/scheduler.md) and exact brand colors in
`defineTheme`, and fixed values, focus, and shortcuts across form controls,
menus, and overlays.

0.9.0 worked through a product audit. It fixed
lost or changed values and focus in forms, lists, tables, and overlays, and text
input in Japanese, Chinese, and Korean. It added more than 30 components, almost
all experimental: form fields such as the
[color picker](./components/color-picker.md),
[time picker](./components/time-picker.md), and
[tree select](./components/tree-select.md), more
[charts](./components/pie-chart.md), an
[alert dialog](./components/alert-dialog.md), a [tour](./components/tour.md),
and parts for AI chat such as the
[prompt composer](./components/prompt-composer.md). It also added a
[config provider](./components/config-provider.md) for a whole app, the
[`@ghostvue/core`](./tooling/core.md) package with the rules behind the
components as plain functions, [auto-import](./auto-imports.md), and an
[inspector](./tooling/x-ray.md). [Upgrade to 0.9.0](./upgrade-to-0-9.md) lists
what an app has to change.

0.10.0 improved the components that hold a lot of data. It added long lists to
the [combobox](./components/combobox.md#very-long-lists), the
[tree](./components/tree.md#very-long-trees), the
[data grid](./components/data-grid.md#long-grids), and the
[Gantt chart](./components/gantt.md#long-charts), header controls, column
widths, pins, and a total row to the [DataTable](./components/data-table.md)
and the data grid, and copying and pasting ranges of cells to the second. The
[Scheduler](./components/scheduler.md) got day columns, rooms, and all-day
events, the [board](./components/board.md) got lanes, and the
[diff](./components/diff.md#side-by-side) a side-by-side view. It also added
recipes for six more [charts](./components/pie-chart.md), new
[surface effects](./components/interactive-surface.md), and clearer states in
Windows contrast themes. [Upgrade to 0.10.0](./upgrade-to-0-10.md) lists what an
app has to change.

0.11.0 added [Theme Studio](./themes/studio.md), a page on this site that changes
the theme of a realistic app live and exports it as one CSS file, and 72 more values that
[`defineTheme`](./themes/define-theme.md) can set exactly. A route now downloads
only the components that it uses, 34 more components moved to
[beta](./standards/component-stability.md), and long tables, the
[data grid](./components/data-grid.md), and the
[Scheduler](./components/scheduler.md) got faster. [Upgrade to 0.11.0](./upgrade-to-0-11.md)
lists what an app has to change.

## In development

0.12.0 settles the API of the existing components on the way to 1.0. It adds no new
components. This list can still change.

- **Search and forms**: Enter runs the best match in the
  [command palette](./components/command-palette.md), an
  [input](./components/input.md) for the device's own date field, and a
  [select](./components/select.md) that shows its label before it first opens.
- **Tables, code, and planning**: a column that names its row in the
  [DataTable](./components/data-table.md), the real line numbers of an excerpt in
  the [diff](./components/diff.md), and shaded times under their day in the agenda of
  the [Scheduler](./components/scheduler.md).
- **Themes**: a visible error state for checkboxes, radio groups, and switches,
  artwork on [interactive surfaces](./components/interactive-surface.md) without a
  pointer, and fixes for light brand colors.
- **Beta**: the last six experimental components move to
  [beta](./standards/component-stability.md).
- **Toward 1.0**: what the 1.0 promise covers, and release candidates to try
  before a release.

## Component implementation history

<details>
<summary>Historical build order, issue references, and export inventory</summary>

Sequencing of [GitHub Issues](https://github.com/zprue743/ghostvue/issues)
toward DataTable ([GHO-35](https://linear.app/ghost-vue/issue/GHO-35)). The
catalog is [GHO-28](https://linear.app/ghost-vue/issue/GHO-28)–[GHO-35](https://linear.app/ghost-vue/issue/GHO-35) (planned before the GitHub migration) and [GHO-70](https://linear.app/ghost-vue/issue/GHO-70)–[GHO-107](https://linear.app/ghost-vue/issue/GHO-107) (migrated GitHub `#3`–`#19` plus later planned components). Public names are `Ghost*` ([ADR 0010](./adr/0010-rebrand-to-ghostvue.md), [ADR 0003](./adr/0003-public-component-api-conventions.md)). Every component still passes the [component gate](./contributing/component-gate.md).

Evidence is the linked GitHub issue (titles may include historical `GHO-n`
keys), merged `master` code, and canonical docs. Unknowns are marked. Tiers are
build order, not package boundaries.

| Status      | Meaning                                   |
| ----------- | ----------------------------------------- |
| merged      | Exported from `@ghostvue/vue` on `master` |
| in progress | Open implementation PR; not on `master`   |
| planned     | Open issue; no implementation on `master` |

<!-- @generated registries:roadmap-exports begin -->

`master` (`packages/vue/src/index.ts`, `@ghostvue/vue`) value exports:
`CalendarDate`,
`CalendarDateTime`,
`chartToPng`,
`chartToSvg`,
`dataTableSpacerKeys`,
`defineDataTableColumns`,
`defineQueryFields`,
`deriveGhostAvatarInitials`,
`focusFirstMenuItem`,
`focusLastMenuItem`,
`getDataTableHeaderCellProps`,
`getDataTableHeaderSelectionCheckboxProps`,
`getDataTableRowExpandButtonProps`,
`getDataTableRowSelectionCheckboxProps`,
`getDataTableSortButtonProps`,
`getMenuItems`,
`getPaginationRange`,
`GhostAccordion`,
`GhostAccordionContent`,
`GhostAccordionItem`,
`GhostAccordionTrigger`,
`GhostAlertDialog`,
`GhostAvatar`,
`GhostAvatarGroup`,
`GhostBadge`,
`GhostBarChart`,
`GhostBoard`,
`GhostBreadcrumb`,
`GhostBreadcrumbEllipsis`,
`GhostBreadcrumbItem`,
`GhostBreadcrumbLink`,
`GhostBreadcrumbList`,
`GhostBreadcrumbPage`,
`GhostBreadcrumbSeparator`,
`GhostBulletChart`,
`GhostButton`,
`GhostCalendar`,
`GhostCalendarCell`,
`GhostCalendarGrid`,
`GhostCalendarHeader`,
`GhostCalendarHeading`,
`GhostCalendarMonthSelect`,
`GhostCalendarNextButton`,
`GhostCalendarPrevButton`,
`GhostCalendarYearSelect`,
`GhostCard`,
`GhostCarousel`,
`GhostChatMessage`,
`GhostCheckbox`,
`GhostCheckboxCard`,
`GhostCheckboxGroup`,
`GhostCitation`,
`GhostCodeBlock`,
`GhostCodeLines`,
`GhostCollapsible`,
`GhostCollapsibleContent`,
`GhostCollapsibleTrigger`,
`GhostColorPicker`,
`GhostColorPickerContent`,
`GhostColorPickerPanel`,
`GhostColorPickerTrigger`,
`GhostColorSwatch`,
`GhostCombobox`,
`GhostComboboxContent`,
`GhostComboboxEmpty`,
`GhostComboboxGroup`,
`GhostComboboxInput`,
`GhostComboboxLabel`,
`GhostComboboxOption`,
`GhostComboboxTrigger`,
`GhostComboboxVirtualOptions`,
`GhostComboChart`,
`GhostCommandPalette`,
`GhostCommandPaletteContent`,
`GhostCommandPaletteEmpty`,
`GhostCommandPaletteGroup`,
`GhostCommandPaletteInput`,
`GhostCommandPaletteItem`,
`GhostCommandPaletteLabel`,
`GhostCommandPaletteList`,
`GhostCommandPaletteOverlay`,
`GhostCommandPaletteSeparator`,
`GhostCommandPaletteTitle`,
`GhostCommandPaletteTrigger`,
`GhostConfigProvider`,
`GhostContextMenu`,
`GhostContextMenuCheckboxItem`,
`GhostContextMenuContent`,
`GhostContextMenuGroup`,
`GhostContextMenuItem`,
`GhostContextMenuLabel`,
`GhostContextMenuRadioGroup`,
`GhostContextMenuRadioItem`,
`GhostContextMenuSeparator`,
`GhostContextMenuTrigger`,
`GhostCopyButton`,
`GhostDataGrid`,
`GhostDataTable`,
`GhostDataTableColumnResizer`,
`GhostDataTablePreset`,
`GhostDataTableTable`,
`GhostDataTableViewport`,
`GhostDatePicker`,
`GhostDatePickerCalendar`,
`GhostDatePickerContent`,
`GhostDatePickerInput`,
`GhostDatePickerTrigger`,
`GhostDateTimePicker`,
`GhostDateTimePickerOccurrence`,
`GhostDialog`,
`GhostDialogClose`,
`GhostDialogContent`,
`GhostDialogDescription`,
`GhostDialogOverlay`,
`GhostDialogTitle`,
`GhostDialogTrigger`,
`GhostDiff`,
`GhostDiffSideBySide`,
`GhostDiffWords`,
`GhostDrawer`,
`GhostDrawerClose`,
`GhostDrawerContent`,
`GhostDrawerDescription`,
`GhostDrawerOverlay`,
`GhostDrawerTitle`,
`GhostDrawerTrigger`,
`GhostDropdownMenu`,
`GhostDropdownMenuCheckboxItem`,
`GhostDropdownMenuContent`,
`GhostDropdownMenuGroup`,
`GhostDropdownMenuItem`,
`GhostDropdownMenuLabel`,
`GhostDropdownMenuRadioGroup`,
`GhostDropdownMenuRadioItem`,
`GhostDropdownMenuSeparator`,
`GhostDropdownMenuTrigger`,
`GhostEditable`,
`GhostEmptyState`,
`GhostField`,
`GhostFieldControl`,
`GhostFieldDescription`,
`GhostFieldError`,
`GhostFieldLabel`,
`GhostFieldset`,
`GhostFileUpload`,
`GhostFileUploadDropzone`,
`GhostFileUploadItem`,
`GhostFileUploadItemRemove`,
`GhostFileUploadList`,
`GhostFileUploadTrigger`,
`GhostFloatingActionBar`,
`GhostForm`,
`ghostFormContextKey`,
`GhostFormErrorSummary`,
`GhostGantt`,
`GhostHeatmap`,
`GhostHoverCard`,
`GhostHoverCardContent`,
`ghostHoverCardContextKey`,
`GhostHoverCardTrigger`,
`GhostIcon`,
`GhostInlineAlert`,
`GhostInput`,
`GhostInputGroup`,
`GhostInputGroupText`,
`GhostInteractiveSurface`,
`GhostKbd`,
`GhostLineChart`,
`GhostLink`,
`GhostListbox`,
`GhostListboxGroup`,
`GhostListboxLabel`,
`GhostListboxOption`,
`GhostMention`,
`GhostMentionContent`,
`GhostMentionEmpty`,
`GhostMentionInput`,
`GhostMentionOption`,
`GhostMenubar`,
`GhostMenubarCheckboxItem`,
`GhostMenubarContent`,
`GhostMenubarGroup`,
`GhostMenubarItem`,
`GhostMenubarLabel`,
`GhostMenubarMenu`,
`GhostMenubarRadioGroup`,
`GhostMenubarRadioItem`,
`GhostMenubarSeparator`,
`GhostMenubarTrigger`,
`GhostMeter`,
`GhostNavigationMenu`,
`GhostNavigationMenuContent`,
`GhostNavigationMenuItem`,
`GhostNavigationMenuList`,
`GhostNavigationMenuTrigger`,
`GhostNavigationShell`,
`ghostNavigationShellBreakpoints`,
`GhostNavigationShellContent`,
`GhostNavigationShellPanel`,
`GhostNavigationShellTrigger`,
`GhostNumberInput`,
`GhostPagination`,
`GhostPasswordInput`,
`GhostPieChart`,
`GhostPinInput`,
`GhostPopover`,
`GhostPopoverClose`,
`GhostPopoverContent`,
`GhostPopoverTrigger`,
`GhostPortal`,
`GhostPresence`,
`GhostProgress`,
`GhostPromptComposer`,
`GhostPromptComposerInput`,
`GhostPromptComposerStop`,
`GhostPromptComposerSubmit`,
`GhostQueryBuilder`,
`GhostRadioCard`,
`GhostRadioGroup`,
`GhostRadioGroupItem`,
`GhostRating`,
`GhostReasoning`,
`GhostScatterChart`,
`GhostScheduler`,
`GhostScrollArea`,
`GhostScrollSpy`,
`ghostScrollSpyContextKey`,
`GhostScrollSpyItem`,
`GhostScrollSpyLink`,
`GhostScrollSpyList`,
`GhostSegmentedControl`,
`GhostSegmentedControlItem`,
`GhostSelect`,
`GhostSelectContent`,
`GhostSelectGroup`,
`GhostSelectLabel`,
`GhostSelectOption`,
`GhostSelectTrigger`,
`GhostSelectValue`,
`GhostSeparator`,
`GhostSkeleton`,
`GhostSlider`,
`GhostSparkline`,
`GhostSpinner`,
`GhostSplitter`,
`GhostSplitterHandle`,
`GhostSplitterPanel`,
`GhostStepper`,
`GhostSubmenu`,
`GhostSubmenuContent`,
`GhostSubmenuTrigger`,
`GhostSwitch`,
`GhostTable`,
`GhostTableBody`,
`GhostTableCaption`,
`GhostTableCell`,
`GhostTableFoot`,
`GhostTableHead`,
`GhostTableHeaderCell`,
`GhostTableRow`,
`GhostTabs`,
`GhostTabsContent`,
`GhostTabsList`,
`GhostTabsTrigger`,
`GhostTag`,
`GhostTagGroup`,
`GhostTagsInput`,
`GhostTextarea`,
`GhostTimePicker`,
`GhostTimePickerContent`,
`GhostTimePickerInput`,
`GhostTimePickerTrigger`,
`GhostToast`,
`GhostToastAction`,
`GhostToastClose`,
`GhostToastDescription`,
`GhostToastProvider`,
`ghostToastProviderContextKey`,
`GhostToastTitle`,
`GhostToastViewport`,
`GhostToggleGroup`,
`GhostToggleGroupItem`,
`GhostToolbar`,
`GhostToolCall`,
`GhostTooltip`,
`GhostTooltipContent`,
`ghostTooltipContextKey`,
`GhostTooltipProvider`,
`ghostTooltipProviderContextKey`,
`GhostTooltipTrigger`,
`GhostTour`,
`GhostTransfer`,
`GhostTree`,
`ghostTreeContextKey`,
`GhostTreeGroup`,
`GhostTreeItem`,
`ghostTreeItemContextKey`,
`GhostTreeSelect`,
`GhostTreeSelectContent`,
`GhostTreeSelectTrigger`,
`GhostTreeSelectValue`,
`GhostTreeTrigger`,
`GhostTreeVirtualItems`,
`GhostVisuallyHidden`,
`hoverCardFocusStaysInside`,
`isScrollSpyPlainActivation`,
`isScrollSpyScrollable`,
`matchQueryExpression`,
`MENU_ITEM_SELECTOR`,
`mergeGhostTablePartAttrs`,
`mergeLinkRel`,
`mergeTooltipDescribedBy`,
`normalizeScrollSpyTargetId`,
`onGhostDiagnostic`,
`parseDate`,
`parseDateTime`,
`parseTime`,
`parseZonedDateTime`,
`provideGhostConfig`,
`resolveDrawerDir`,
`resolveGhostLinkHtmlElement`,
`resolveHoverCardHtmlElement`,
`resolveQueryPeriod`,
`resolveScrollSpyActiveIndex`,
`resolveScrollSpyHtmlElement`,
`resolveScrollSpyProbeY`,
`resolveScrollSpyProgress`,
`resolveScrollSpySegmentProgress`,
`resolveScrollSpyTravelDirection`,
`resolveTooltipHtmlElement`,
`resolveTreeDir`,
`SCROLL_SPY_DEFAULT_END_THRESHOLD`,
`SCROLL_SPY_DEFAULT_PROBE_OFFSET`,
`SCROLL_SPY_TRAVEL_MIN_DELTA`,
`Time`,
`toZoned`,
`useControllableState`,
`useDismissableLayer`,
`useFloating`,
`useFocusScope`,
`useGhostAccordion`,
`useGhostAvatar`,
`useGhostBadge`,
`useGhostBreadcrumb`,
`useGhostButton`,
`useGhostCalendar`,
`useGhostCard`,
`useGhostChatMessage`,
`useGhostCheckbox`,
`useGhostCheckboxGroup`,
`useGhostClipboard`,
`useGhostCodeBlock`,
`useGhostCollapsible`,
`useGhostCombobox`,
`useGhostComboboxAsyncSearch`,
`useGhostCommandPalette`,
`useGhostCommandPaletteAsyncSearch`,
`useGhostConfig`,
`useGhostContextMenu`,
`useGhostDataGrid`,
`useGhostDataGridRanges`,
`useGhostDataGridRowWindow`,
`useGhostDataTable`,
`useGhostDataTableColumnLayout`,
`useGhostDataTableServerRequest`,
`useGhostDataTableSubRows`,
`useGhostDataTableVirtualizer`,
`useGhostDatePicker`,
`useGhostDateTimePicker`,
`useGhostDialog`,
`useGhostDrawer`,
`useGhostDropdownMenu`,
`useGhostEmptyState`,
`useGhostField`,
`useGhostFileUpload`,
`useGhostForm`,
`useGhostGanttRowWindow`,
`useGhostHotkeys`,
`useGhostHoverCard`,
`useGhostId`,
`useGhostInlineAlert`,
`useGhostInput`,
`useGhostInteractiveSurface`,
`useGhostKbd`,
`useGhostLink`,
`useGhostMenubar`,
`useGhostMenubarMenu`,
`useGhostMenuCollection`,
`useGhostMeter`,
`useGhostNumberInput`,
`useGhostPagination`,
`useGhostPasswordInput`,
`useGhostPinInput`,
`useGhostPopover`,
`useGhostPresence`,
`useGhostProgress`,
`useGhostQueryBuilder`,
`useGhostRadioGroup`,
`useGhostReasoning`,
`useGhostScrollArea`,
`useGhostScrollSpy`,
`useGhostSegmentedControl`,
`useGhostSelect`,
`useGhostSeparator`,
`useGhostSkeleton`,
`useGhostSlider`,
`useGhostSpinner`,
`useGhostStepper`,
`useGhostSwitch`,
`useGhostTable`,
`useGhostTableBody`,
`useGhostTableCaption`,
`useGhostTableCell`,
`useGhostTableFoot`,
`useGhostTableHead`,
`useGhostTableHeaderCell`,
`useGhostTableRow`,
`useGhostTabs`,
`useGhostTextarea`,
`useGhostTimePicker`,
`useGhostToast`,
`useGhostToggleGroup`,
`useGhostToolbar`,
`useGhostTooltip`,
`useGhostTree`,
`useGhostVisuallyHidden`,
`useRovingFocus`,
`validateQueryExpression`,
`writeClipboardText`,
`ZonedDateTime`.
The same entry point also exports TypeScript-only types (props, `*RootProps`, exposed handles, contexts, and `Use*` options types) for every symbol above.

`@ghostvue/themes` (`packages/themes/src/index.ts`) value exports:
`CalendarDate`,
`CalendarDateTime`,
`dataTableSpacerKeys`,
`defineDataTableColumns`,
`flagshipThemes`,
`getDataTableHeaderCellProps`,
`getDataTableHeaderSelectionCheckboxProps`,
`getDataTableRowExpandButtonProps`,
`getDataTableRowSelectionCheckboxProps`,
`getDataTableSortButtonProps`,
`GhostAccordion`,
`GhostAccordionContent`,
`GhostAccordionItem`,
`GhostAccordionTrigger`,
`GhostAlertDialog`,
`GhostAvatar`,
`GhostAvatarGroup`,
`GhostBadge`,
`GhostBreadcrumb`,
`GhostBreadcrumbEllipsis`,
`GhostBreadcrumbItem`,
`GhostBreadcrumbLink`,
`GhostBreadcrumbList`,
`GhostBreadcrumbPage`,
`GhostBreadcrumbSeparator`,
`GhostButton`,
`GhostCalendar`,
`GhostCalendarCell`,
`GhostCalendarGrid`,
`GhostCalendarHeader`,
`GhostCalendarHeading`,
`GhostCalendarMonthSelect`,
`GhostCalendarNextButton`,
`GhostCalendarPrevButton`,
`GhostCalendarYearSelect`,
`GhostCard`,
`GhostCarousel`,
`GhostChatMessage`,
`GhostCheckbox`,
`GhostCheckboxCard`,
`GhostCheckboxGroup`,
`GhostCitation`,
`GhostCodeBlock`,
`GhostCodeLines`,
`GhostCollapsible`,
`GhostCollapsibleContent`,
`GhostCollapsibleTrigger`,
`GhostColorPicker`,
`GhostColorPickerContent`,
`GhostColorPickerPanel`,
`GhostColorPickerTrigger`,
`GhostColorSwatch`,
`GhostCombobox`,
`GhostComboboxContent`,
`GhostComboboxEmpty`,
`GhostComboboxGroup`,
`GhostComboboxInput`,
`GhostComboboxLabel`,
`GhostComboboxOption`,
`GhostComboboxTrigger`,
`GhostComboboxVirtualOptions`,
`GhostCommandPalette`,
`GhostCommandPaletteContent`,
`GhostCommandPaletteEmpty`,
`GhostCommandPaletteGroup`,
`GhostCommandPaletteInput`,
`GhostCommandPaletteItem`,
`GhostCommandPaletteLabel`,
`GhostCommandPaletteList`,
`GhostCommandPaletteOverlay`,
`GhostCommandPaletteSeparator`,
`GhostCommandPaletteTitle`,
`GhostCommandPaletteTrigger`,
`GhostContextMenu`,
`GhostContextMenuCheckboxItem`,
`GhostContextMenuContent`,
`GhostContextMenuGroup`,
`GhostContextMenuItem`,
`GhostContextMenuLabel`,
`GhostContextMenuRadioGroup`,
`GhostContextMenuRadioItem`,
`GhostContextMenuSeparator`,
`GhostContextMenuTrigger`,
`GhostCopyButton`,
`GhostDataTable`,
`GhostDataTableColumnResizer`,
`GhostDataTablePreset`,
`GhostDataTableTable`,
`GhostDataTableViewport`,
`GhostDatePicker`,
`GhostDatePickerCalendar`,
`GhostDatePickerContent`,
`GhostDatePickerInput`,
`GhostDatePickerTrigger`,
`GhostDateTimePicker`,
`GhostDateTimePickerOccurrence`,
`GhostDialog`,
`GhostDialogClose`,
`GhostDialogContent`,
`GhostDialogDescription`,
`GhostDialogOverlay`,
`GhostDialogTitle`,
`GhostDialogTrigger`,
`GhostDiff`,
`GhostDiffSideBySide`,
`GhostDiffWords`,
`GhostDrawer`,
`GhostDrawerClose`,
`GhostDrawerContent`,
`GhostDrawerDescription`,
`GhostDrawerOverlay`,
`GhostDrawerTitle`,
`GhostDrawerTrigger`,
`GhostDropdownMenu`,
`GhostDropdownMenuCheckboxItem`,
`GhostDropdownMenuContent`,
`GhostDropdownMenuGroup`,
`GhostDropdownMenuItem`,
`GhostDropdownMenuLabel`,
`GhostDropdownMenuRadioGroup`,
`GhostDropdownMenuRadioItem`,
`GhostDropdownMenuSeparator`,
`GhostDropdownMenuTrigger`,
`GhostEditable`,
`GhostEmptyState`,
`GhostField`,
`GhostFieldControl`,
`GhostFieldDescription`,
`GhostFieldError`,
`GhostFieldLabel`,
`GhostFieldset`,
`GhostFileUpload`,
`GhostFileUploadDropzone`,
`GhostFileUploadItem`,
`GhostFileUploadItemRemove`,
`GhostFileUploadList`,
`GhostFileUploadTrigger`,
`GhostFloatingActionBar`,
`GhostForm`,
`GhostFormErrorSummary`,
`GhostHoverCard`,
`GhostHoverCardContent`,
`GhostHoverCardTrigger`,
`GhostIcon`,
`GhostInlineAlert`,
`GhostInput`,
`GhostInputGroup`,
`GhostInputGroupText`,
`GhostInteractiveSurface`,
`GhostKbd`,
`GhostLink`,
`GhostListbox`,
`GhostListboxGroup`,
`GhostListboxLabel`,
`GhostListboxOption`,
`GhostMention`,
`GhostMentionContent`,
`GhostMentionEmpty`,
`GhostMentionInput`,
`GhostMentionOption`,
`GhostMenubar`,
`GhostMenubarCheckboxItem`,
`GhostMenubarContent`,
`GhostMenubarGroup`,
`GhostMenubarItem`,
`GhostMenubarLabel`,
`GhostMenubarMenu`,
`GhostMenubarRadioGroup`,
`GhostMenubarRadioItem`,
`GhostMenubarSeparator`,
`GhostMenubarTrigger`,
`GhostMeter`,
`GhostNavigationMenu`,
`GhostNavigationMenuContent`,
`GhostNavigationMenuItem`,
`GhostNavigationMenuList`,
`GhostNavigationMenuTrigger`,
`GhostNavigationShell`,
`GhostNavigationShellContent`,
`GhostNavigationShellPanel`,
`GhostNavigationShellTrigger`,
`GhostNumberInput`,
`GhostPagination`,
`GhostPasswordInput`,
`GhostPinInput`,
`GhostPopover`,
`GhostPopoverClose`,
`GhostPopoverContent`,
`GhostPopoverTrigger`,
`GhostProgress`,
`GhostPromptComposer`,
`GhostPromptComposerInput`,
`GhostPromptComposerStop`,
`GhostPromptComposerSubmit`,
`GhostRadioCard`,
`GhostRadioGroup`,
`GhostRadioGroupItem`,
`GhostRating`,
`GhostReasoning`,
`GhostScrollArea`,
`GhostScrollSpy`,
`GhostScrollSpyItem`,
`GhostScrollSpyLink`,
`GhostScrollSpyList`,
`GhostSegmentedControl`,
`GhostSegmentedControlItem`,
`GhostSelect`,
`GhostSelectContent`,
`GhostSelectGroup`,
`GhostSelectLabel`,
`GhostSelectOption`,
`GhostSelectTrigger`,
`GhostSelectValue`,
`GhostSeparator`,
`GhostSkeleton`,
`GhostSlider`,
`GhostSpinner`,
`GhostSplitter`,
`GhostSplitterHandle`,
`GhostSplitterPanel`,
`GhostStepper`,
`GhostSubmenu`,
`GhostSubmenuContent`,
`GhostSubmenuTrigger`,
`GhostSwitch`,
`GhostTable`,
`GhostTableBody`,
`GhostTableCaption`,
`GhostTableCell`,
`GhostTableFoot`,
`GhostTableHead`,
`GhostTableHeaderCell`,
`GhostTableRow`,
`GhostTabs`,
`GhostTabsContent`,
`GhostTabsList`,
`GhostTabsTrigger`,
`GhostTag`,
`GhostTagGroup`,
`GhostTagsInput`,
`GhostTextarea`,
`GhostTimePicker`,
`GhostTimePickerContent`,
`GhostTimePickerInput`,
`GhostTimePickerTrigger`,
`GhostToast`,
`GhostToastAction`,
`GhostToastClose`,
`GhostToastDescription`,
`GhostToastProvider`,
`ghostToastProviderContextKey`,
`GhostToastTitle`,
`GhostToastViewport`,
`GhostToggleGroup`,
`GhostToggleGroupItem`,
`GhostToolbar`,
`GhostToolCall`,
`GhostTooltip`,
`GhostTooltipContent`,
`GhostTooltipProvider`,
`GhostTooltipTrigger`,
`GhostTour`,
`GhostTransfer`,
`GhostTree`,
`GhostTreeGroup`,
`GhostTreeItem`,
`GhostTreeSelect`,
`GhostTreeSelectContent`,
`GhostTreeSelectTrigger`,
`GhostTreeSelectValue`,
`GhostTreeTrigger`,
`GhostTreeVirtualItems`,
`parseDate`,
`parseDateTime`,
`parseTime`,
`parseZonedDateTime`,
`semanticTokens`,
`startThemeTransition`,
`themeNames`,
`Time`,
`tokenModes`,
`tokens`,
`useGhostCombobox`,
`useGhostComboboxAsyncSearch`,
`useGhostCommandPalette`,
`useGhostCommandPaletteAsyncSearch`,
`useGhostDataTable`,
`useGhostDataTableColumnLayout`,
`useGhostDataTableServerRequest`,
`useGhostDataTableSubRows`,
`useGhostFileUpload`,
`useGhostForm`,
`useGhostSelect`,
`useGhostToast`,
`ZonedDateTime`.
It reuses the themed component names from `@ghostvue/vue` but does not export headless-only symbols (`GhostPortal`, `GhostVisuallyHidden`, shared composables such as `useGhostId` / `useControllableState` / `useFocusScope` / `useRovingFocus` / `useDismissableLayer` / `useFloating`, `getPaginationRange`, component `useGhost*` composables, or tooltip helpers `ghostTooltipContextKey` / `mergeTooltipDescribedBy` / `resolveTooltipHtmlElement`). Type-only themed prop aliases ship alongside those values.
<!-- @generated registries:roadmap-exports end -->

## Shared primitives

Build these before the components that name them. They are not the component issues below.

| Primitive                    | Status | Source                                                                                                                                                                                                                                                   |
| ---------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useGhostId`                 | merged | [component-state.md](./architecture/component-state.md), [PR #30](https://github.com/zprue743/ghostvue/pull/30) ([GHO-25](https://linear.app/ghost-vue/issue/GHO-25))                                                                                    |
| `useControllableState`       | merged | [component-state.md](./architecture/component-state.md), [PR #30](https://github.com/zprue743/ghostvue/pull/30) ([GHO-25](https://linear.app/ghost-vue/issue/GHO-25))                                                                                    |
| `useFocusScope`              | merged | [focus.md](./architecture/focus.md), [PR #32](https://github.com/zprue743/ghostvue/pull/32) ([GHO-26](https://linear.app/ghost-vue/issue/GHO-26))                                                                                                        |
| `useRovingFocus`             | merged | [focus.md](./architecture/focus.md), [PR #32](https://github.com/zprue743/ghostvue/pull/32) ([GHO-26](https://linear.app/ghost-vue/issue/GHO-26))                                                                                                        |
| dismissable layer / floating | merged | **[GHO-27](https://linear.app/ghost-vue/issue/GHO-27)**, [ADR 0011](./adr/0011-overlay-primitives.md), [PR #59](https://github.com/zprue743/ghostvue/pull/59). Exported from `@ghostvue/vue` as `useDismissableLayer`, `useFloating`, and `GhostPortal`. |

[component-state.md](./architecture/component-state.md) defers `useGhostId` / `useControllableState` until Collapsible and Checkbox exist. [focus.md](./architecture/focus.md) defers `useFocusScope` / `useRovingFocus` until Dialog, DropdownMenu, Select, ToggleGroup, Tabs, and Popover exist.

<!-- @generated registries:roadmap-tables begin -->

## Tier 1 — primitives

Independent leaves. Optional action slots on alert/empty content can render `GhostButton` but the issues do not require that import.

| Order | Component               | Issue                                                 | Primitive dependencies                                                                                                                                                                                                                                | Status                                                                                                                                                   |
| ----- | ----------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `GhostVisuallyHidden`   | [#2](https://github.com/zprue743/ghostvue/issues/2)   | None named. [PR #33](https://github.com/zprue743/ghostvue/pull/33) states `useGhostId` and `useControllableState` are unused.                                                                                                                         | merged ([#33](https://github.com/zprue743/ghostvue/pull/33) `GhostVisuallyHidden`; older [#21](https://github.com/zprue743/ghostvue/pull/21) unprefixed) |
| 2     | `GhostButton`           | [#1](https://github.com/zprue743/ghostvue/issues/1)   | None named. Icon-only accessible-name contract; [#2](https://github.com/zprue743/ghostvue/issues/2) is the visually hidden utility. [PR #34](https://github.com/zprue743/ghostvue/pull/34) states `useGhostId` and `useControllableState` are unused. | merged ([#34](https://github.com/zprue743/ghostvue/pull/34) `GhostButton`; older [#20](https://github.com/zprue743/ghostvue/pull/20) unprefixed)         |
| 3     | `GhostSpinner`          | [GHO-72](https://linear.app/ghost-vue/issue/GHO-72)   | None named. Loading orchestration is out of scope.                                                                                                                                                                                                    | merged ([GHO-72](https://linear.app/ghost-vue/issue/GHO-72))                                                                                             |
| 4     | `GhostSkeleton`         | [GHO-73](https://linear.app/ghost-vue/issue/GHO-73)   | None named.                                                                                                                                                                                                                                           | merged ([GHO-73](https://linear.app/ghost-vue/issue/GHO-73))                                                                                             |
| 5     | `GhostBadge`            | [GHO-75](https://linear.app/ghost-vue/issue/GHO-75)   | None named. Interactive/dismissible behavior out of scope.                                                                                                                                                                                            | merged ([GHO-75](https://linear.app/ghost-vue/issue/GHO-75))                                                                                             |
| 6     | `GhostInlineAlert`      | [GHO-76](https://linear.app/ghost-vue/issue/GHO-76)   | None named. Optional action content; toast/global notifications out of scope.                                                                                                                                                                         | merged ([GHO-76](https://linear.app/ghost-vue/issue/GHO-76))                                                                                             |
| 7     | `GhostToast`            | [GHO-33](https://linear.app/ghost-vue/issue/GHO-33)   | [Docs](./components/toast.md). Provider-scoped store via `useGhostToast`; twin polite/assertive announcers; `GhostPortal`, `useGhostId`, `visuallyHiddenStyle`. Themed stack in [GHO-253](https://linear.app/ghost-vue/issue/GHO-253).                | merged ([GHO-33](https://linear.app/ghost-vue/issue/GHO-33))                                                                                             |
| 8     | `GhostEmptyState`       | [GHO-77](https://linear.app/ghost-vue/issue/GHO-77)   | Title, description, visual, and actions slots; configurable heading level. DataTable orchestration out of scope.                                                                                                                                      | merged ([GHO-77](https://linear.app/ghost-vue/issue/GHO-77))                                                                                             |
| 9     | `GhostCollapsible`      | [GHO-86](https://linear.app/ghost-vue/issue/GHO-86)   | `useControllableState`, `useGhostId` ([component-state.md](./architecture/component-state.md); issue: controlled/uncontrolled open, deterministic IDs). Accordion coordination out of scope.                                                          | merged ([GHO-86](https://linear.app/ghost-vue/issue/GHO-86))                                                                                             |
| 10    | `GhostAccordion`        | [GHO-34](https://linear.app/ghost-vue/issue/GHO-34)   | Built on `GhostCollapsible` ([GHO-86](https://linear.app/ghost-vue/issue/GHO-86)).                                                                                                                                                                    | merged ([GHO-34](https://linear.app/ghost-vue/issue/GHO-34))                                                                                             |
| 11    | `GhostToggleGroup`      | [GHO-82](https://linear.app/ghost-vue/issue/GHO-82)   | `useRovingFocus` ([focus.md](./architecture/focus.md)); `useControllableState` (issue: controlled Vue model).                                                                                                                                         | merged ([GHO-82](https://linear.app/ghost-vue/issue/GHO-82))                                                                                             |
| 12    | `GhostSegmentedControl` | [GHO-101](https://linear.app/ghost-vue/issue/GHO-101) | `useGhostToggleGroup` (toggle semantics).                                                                                                                                                                                                             | merged ([GHO-101](https://linear.app/ghost-vue/issue/GHO-101))                                                                                           |
| 13    | `GhostTabs`             | [GHO-29](https://linear.app/ghost-vue/issue/GHO-29)   | `useRovingFocus` ([focus.md](./architecture/focus.md)).                                                                                                                                                                                               | merged ([GHO-29](https://linear.app/ghost-vue/issue/GHO-29))                                                                                             |
| 14    | `GhostScrollArea`       | [GHO-84](https://linear.app/ghost-vue/issue/GHO-84)   | None named. Virtualization and DataTable sticky behavior out of scope.                                                                                                                                                                                | merged ([GHO-84](https://linear.app/ghost-vue/issue/GHO-84))                                                                                             |
| 15    | `GhostProgress`         | [GHO-90](https://linear.app/ghost-vue/issue/GHO-90)   | None named.                                                                                                                                                                                                                                           | merged ([GHO-90](https://linear.app/ghost-vue/issue/GHO-90))                                                                                             |
| 16    | `GhostSeparator`        | [GHO-94](https://linear.app/ghost-vue/issue/GHO-94)   | None named.                                                                                                                                                                                                                                           | merged ([GHO-94](https://linear.app/ghost-vue/issue/GHO-94))                                                                                             |
| 17    | `GhostAvatar`           | [GHO-95](https://linear.app/ghost-vue/issue/GHO-95)   | None named.                                                                                                                                                                                                                                           | merged ([GHO-95](https://linear.app/ghost-vue/issue/GHO-95))                                                                                             |
| 18    | `GhostCard`             | [GHO-96](https://linear.app/ghost-vue/issue/GHO-96)   | `useGhostInteractiveSurface` for optional spotlight.                                                                                                                                                                                                  | merged ([GHO-96](https://linear.app/ghost-vue/issue/GHO-96))                                                                                             |
| 19    | `GhostKbd`              | [GHO-97](https://linear.app/ghost-vue/issue/GHO-97)   | None named.                                                                                                                                                                                                                                           | merged ([GHO-97](https://linear.app/ghost-vue/issue/GHO-97))                                                                                             |
| 20    | `GhostLink`             | [GHO-98](https://linear.app/ghost-vue/issue/GHO-98)   | None named.                                                                                                                                                                                                                                           | merged ([GHO-98](https://linear.app/ghost-vue/issue/GHO-98))                                                                                             |
| 21    | `GhostToolbar`          | [GHO-93](https://linear.app/ghost-vue/issue/GHO-93)   | None named.                                                                                                                                                                                                                                           | merged ([GHO-93](https://linear.app/ghost-vue/issue/GHO-93))                                                                                             |
| 22    | `GhostBreadcrumb`       | [GHO-99](https://linear.app/ghost-vue/issue/GHO-99)   | None named.                                                                                                                                                                                                                                           | merged ([GHO-99](https://linear.app/ghost-vue/issue/GHO-99))                                                                                             |
| —     | `GhostChatMessage`      | —                                                     | `useGhostId`, `GhostVisuallyHidden`. Composes with `GhostScrollArea` `stickToBottom` and `GhostTextarea` `submitOnEnter` ([docs](./components/chat-message.md)).                                                                                      | in review (0.4.0)                                                                                                                                        |

## Tier 2 — forms

| Order | Component          | Issue                                                 | Primitive dependencies                                                                                                                                                                                                                                                                                                              | Status                                                                                                                                                                       |
| ----- | ------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 23    | `GhostInput`       | [GHO-70](https://linear.app/ghost-vue/issue/GHO-70)   | `useControllableState` (issue: controlled Vue model; [component-state.md](./architecture/component-state.md) `modelValue`). `useGhostId` not named.                                                                                                                                                                                 | merged ([GHO-70](https://linear.app/ghost-vue/issue/GHO-70))                                                                                                                 |
| 24    | `GhostTextarea`    | [GHO-87](https://linear.app/ghost-vue/issue/GHO-87)   | None named.                                                                                                                                                                                                                                                                                                                         | merged ([GHO-87](https://linear.app/ghost-vue/issue/GHO-87))                                                                                                                 |
| 25    | `GhostNumberInput` | [GHO-89](https://linear.app/ghost-vue/issue/GHO-89)   | `useControllableState`, `useNativeFormReset`.                                                                                                                                                                                                                                                                                       | merged ([GHO-89](https://linear.app/ghost-vue/issue/GHO-89))                                                                                                                 |
| 26    | `GhostCheckbox`    | [GHO-74](https://linear.app/ghost-vue/issue/GHO-74)   | `useControllableState` ([component-state.md](./architecture/component-state.md); issue: checked/unchecked/indeterminate, controlled model). `useGhostId` unused until Field (GHO-71). DataTable selection orchestration out of scope.                                                                                               | merged ([GHO-74](https://linear.app/ghost-vue/issue/GHO-74))                                                                                                                 |
| 27    | `GhostSwitch`      | [GHO-31](https://linear.app/ghost-vue/issue/GHO-31)   | None named.                                                                                                                                                                                                                                                                                                                         | merged ([GHO-31](https://linear.app/ghost-vue/issue/GHO-31))                                                                                                                 |
| 28    | `GhostSlider`      | [GHO-88](https://linear.app/ghost-vue/issue/GHO-88)   | None named.                                                                                                                                                                                                                                                                                                                         | merged ([GHO-88](https://linear.app/ghost-vue/issue/GHO-88))                                                                                                                 |
| 29    | `GhostField`       | [GHO-71](https://linear.app/ghost-vue/issue/GHO-71)   | Issue: label, description, error, and control relationships. `useGhostId` is the library id helper; Field is **not** named in [component-state.md](./architecture/component-state.md). Composes with native and library controls; does not require `GhostInput` / `GhostCheckbox`, but those are the library controls it will wrap. | merged ([GHO-71](https://linear.app/ghost-vue/issue/GHO-71))                                                                                                                 |
| 30    | `GhostRadioGroup`  | [GHO-30](https://linear.app/ghost-vue/issue/GHO-30)   | `useRovingFocus` ([focus.md](./architecture/focus.md)). `GhostField` ([GHO-71](https://linear.app/ghost-vue/issue/GHO-71)).                                                                                                                                                                                                         | merged ([GHO-30](https://linear.app/ghost-vue/issue/GHO-30))                                                                                                                 |
| 31    | `GhostFileUpload`  | [GHO-106](https://linear.app/ghost-vue/issue/GHO-106) | `useControllableState`, `useGhostId`, `useNativeFormReset`, and `GhostField` label composition. Upload transport, previews, paste, and directory upload out of scope. Themed wrappers in [GHO-212](https://linear.app/ghost-vue/issue/GHO-212).                                                                                     | merged ([GHO-106](https://linear.app/ghost-vue/issue/GHO-106); [GHO-211](https://linear.app/ghost-vue/issue/GHO-211), [GHO-212](https://linear.app/ghost-vue/issue/GHO-212)) |

## Tier 3 — overlays

Do not start these before [GHO-27](https://linear.app/ghost-vue/issue/GHO-27). [focus.md](./architecture/focus.md) lists Popover, DropdownMenu, and Select as focus-primitive consumers. Popover [GHO-78](https://linear.app/ghost-vue/issue/GHO-78) says it must not inherit Menu, Tooltip, or Dialog semantics.

| Order | Component                             | Issue                                                 | Primitive dependencies                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Status                                                                                |
| ----- | ------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 32    | `GhostTooltip`                        | [GHO-79](https://linear.app/ghost-vue/issue/GHO-79)   | [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (issue: delay, Escape dismissal, positioning, portal, SSR). Not listed in [focus.md](./architecture/focus.md). Required or interactive content forbidden.                                                                                                                                                                                                                                                                                              | merged ([GHO-79](https://linear.app/ghost-vue/issue/GHO-79))                          |
| 33    | `GhostPopover`                        | [GHO-78](https://linear.app/ghost-vue/issue/GHO-78)   | `useControllableState` (issue: controlled/uncontrolled open). `useFocusScope` ([focus.md](./architecture/focus.md); issue: focus and restoration). [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (issue: outside interaction, Escape, positioning, portal, collision, nesting, SSR).                                                                                                                                                                                                                 | merged ([#61](https://github.com/zprue743/ghostvue/pull/61), GHO-78 gate on `master`) |
| 34    | `GhostHoverCard`                      | [GHO-100](https://linear.app/ghost-vue/issue/GHO-100) | [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (overlay primitives).                                                                                                                                                                                                                                                                                                                                                                                                                                  | merged ([GHO-100](https://linear.app/ghost-vue/issue/GHO-100))                        |
| 35    | `GhostDialog` / `GhostModal`          | [GHO-28](https://linear.app/ghost-vue/issue/GHO-28)   | `useFocusScope` ([focus.md](./architecture/focus.md)). [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (dismissable layer), [ADR 0012](./adr/0012-modal-overlays.md) ([PR #66](https://github.com/zprue743/ghostvue/pull/66) internal modal primitives). Blocks `GhostDrawer` ([GHO-91](https://linear.app/ghost-vue/issue/GHO-91)) and `GhostCommandPalette` ([GHO-104](https://linear.app/ghost-vue/issue/GHO-104)).                                                                                 | merged ([GHO-28](https://linear.app/ghost-vue/issue/GHO-28))                          |
| 36    | `GhostDropdownMenu`                   | [GHO-80](https://linear.app/ghost-vue/issue/GHO-80)   | `useControllableState` (issue: controlled/uncontrolled open). `useRovingFocus`, `useFocusScope` ([focus.md](./architecture/focus.md); issue: arrow navigation, typeahead, Escape, focus restoration). [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) not named; Escape dismissal and floating menu implied by the issue, **unknown** whether that is [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) or Popover reuse. Issue: reuse lower-level capabilities only where semantics remain correct. | merged ([GHO-80](https://linear.app/ghost-vue/issue/GHO-80))                          |
| 37    | `GhostContextMenu`                    | [GHO-92](https://linear.app/ghost-vue/issue/GHO-92)   | [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (overlay primitives).                                                                                                                                                                                                                                                                                                                                                                                                                                  | merged ([GHO-92](https://linear.app/ghost-vue/issue/GHO-92))                          |
| 38    | `GhostMenubar`                        | [GHO-107](https://linear.app/ghost-vue/issue/GHO-107) | [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (overlay primitives).                                                                                                                                                                                                                                                                                                                                                                                                                                  | merged ([GHO-107](https://linear.app/ghost-vue/issue/GHO-107))                        |
| 39    | `GhostSelect`                         | [GHO-83](https://linear.app/ghost-vue/issue/GHO-83)   | `useControllableState` (issue: controlled Vue model). `useRovingFocus` ([focus.md](./architecture/focus.md); issue: keyboard, typeahead). [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (issue: portal, positioning, SSR). `useGhostId` not named (issue: labeling). Multi-select and combobox out of scope. Native fallback / mobile: documented in spec (custom listbox only).                                                                                                                     | merged ([GHO-83](https://linear.app/ghost-vue/issue/GHO-83))                          |
| 40    | `GhostCombobox` / `GhostAutocomplete` | [GHO-32](https://linear.app/ghost-vue/issue/GHO-32)   | [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (overlay primitives). Blocks `GhostCommandPalette` ([GHO-104](https://linear.app/ghost-vue/issue/GHO-104)).                                                                                                                                                                                                                                                                                                                                            | merged ([GHO-32](https://linear.app/ghost-vue/issue/GHO-32))                          |
| 41    | `GhostDrawer` / `GhostSheet`          | [GHO-91](https://linear.app/ghost-vue/issue/GHO-91)   | [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (overlay primitives). Built on `GhostDialog` ([GHO-28](https://linear.app/ghost-vue/issue/GHO-28)) via shared internal dialog part mechanics; logical `start`/`end`/`top`/`bottom` placement with portal-safe RTL.                                                                                                                                                                                                                                     | merged ([GHO-91](https://linear.app/ghost-vue/issue/GHO-91))                          |
| 42    | `GhostCommandPalette`                 | [GHO-104](https://linear.app/ghost-vue/issue/GHO-104) | [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (overlay primitives). Blocked by `GhostDialog` ([GHO-28](https://linear.app/ghost-vue/issue/GHO-28)) and `GhostCombobox` ([GHO-32](https://linear.app/ghost-vue/issue/GHO-32)).                                                                                                                                                                                                                                                                        | merged ([GHO-104](https://linear.app/ghost-vue/issue/GHO-104))                        |
| 43    | `GhostDatePicker`                     | [GHO-103](https://linear.app/ghost-vue/issue/GHO-103) | [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (overlay primitives). Date math via `@internationalized/date` (approved by @zprue743 for DatePicker and Calendar).                                                                                                                                                                                                                                                                                                                                     | merged ([GHO-103](https://linear.app/ghost-vue/issue/GHO-103))                        |

## Tier 4 — data

DataTable ([GHO-35](https://linear.app/ghost-vue/issue/GHO-35)) is the north star of the original catalog. It is blocked by [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (overlay primitives) and Table, ScrollArea, Checkbox, Input, Select, Pagination, Toolbar, DropdownMenu, Popover, Tooltip, Skeleton, Spinner, and EmptyState.

| Order | Component         | Issue                                                 | Primitive dependencies                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Status                                                                                                                                                                                                                                  |
| ----- | ----------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 44    | `GhostTable`      | [GHO-85](https://linear.app/ghost-vue/issue/GHO-85)   | None named. Native table semantics only. Sorting, filtering, pagination, selection, and virtualization out of scope.                                                                                                                                                                                                                                                                                                                                                                       | merged ([GHO-85](https://linear.app/ghost-vue/issue/GHO-85))                                                                                                                                                                            |
| 45    | `GhostPagination` | [GHO-81](https://linear.app/ghost-vue/issue/GHO-81)   | Previous/next/first/last/numbered pages; controlled page state; `getPaginationRange` ellipsis helper. Fetching and server state out of scope.                                                                                                                                                                                                                                                                                                                                              | merged ([GHO-81](https://linear.app/ghost-vue/issue/GHO-81))                                                                                                                                                                            |
| 46    | `GhostTree`       | [GHO-105](https://linear.app/ghost-vue/issue/GHO-105) | Builds on `GhostCollapsible` ([GHO-86](https://linear.app/ghost-vue/issue/GHO-86)) disclosure mechanics (`useCollapsibleContentHidden`); `useControllableState`, `useGhostId`, `sortByDocumentOrder`. Virtualization and built-in lazy loading out of scope.                                                                                                                                                                                                                               | merged ([GHO-105](https://linear.app/ghost-vue/issue/GHO-105))                                                                                                                                                                          |
| 47    | `GhostCalendar`   | [GHO-102](https://linear.app/ghost-vue/issue/GHO-102) | Date math via `@internationalized/date` (approved by @zprue743 for Calendar and DatePicker).                                                                                                                                                                                                                                                                                                                                                                                               | merged ([GHO-102](https://linear.app/ghost-vue/issue/GHO-102))                                                                                                                                                                          |
| 48    | `GhostDataTable`  | [GHO-35](https://linear.app/ghost-vue/issue/GHO-35)   | Blocked by [GHO-27](https://linear.app/ghost-vue/issue/GHO-27) (overlay primitives) and `GhostTable`, `GhostScrollArea`, `GhostCheckbox`, `GhostInput`, `GhostSelect`, `GhostPagination`, `GhostToolbar`, `GhostDropdownMenu`, `GhostPopover`, `GhostTooltip`, `GhostSkeleton`, `GhostSpinner`, `GhostEmptyState`. Query builders and virtualization are mentioned in [philosophy.md](./philosophy.md) / [performance.md](./standards/performance.md) as directional, not as this catalog. | merged ([GHO-233](https://linear.app/ghost-vue/issue/GHO-233)–[GHO-247](https://linear.app/ghost-vue/issue/GHO-247), headless phase one; themed single-sort wrapper in 0.1.0 ([#333](https://github.com/zprue743/ghostvue/issues/333))) |

Phase one ships headless `GhostDataTable`, `GhostDataTableTable`, and `GhostDataTablePreset` from `@ghostvue/vue` ([ADR 0014](./adr/0014-datatable-phase-one-architecture.md), [docs](./components/data-table.md)). Themed wrappers ship from `@ghostvue/themes` for 0.1.0. Multi-column sort and virtualization are deferred.
<!-- @generated registries:roadmap-tables end -->

</details>
