# @ghostvue/vue

## 0.6.0

### Minor Changes

- e84df80: Built-in controls inside `GhostQueryBuilder`, `GhostBoard` and `GhostGantt` now carry the recipe classes of their standalone themed components, so a `.ghost-theme` page styles them like a themed `GhostButton` or `GhostSelectTrigger` without consumer CSS. The builder's Add condition, Add group and Remove buttons, the board's Move to… and Cancel buttons, and the Gantt's Edit dates and Cancel buttons are neutral `ghost-button`s (Move to… and Edit dates small); the board's Confirm and the Gantt's Save are default buttons; and the select triggers carry `ghost-select-trigger`. None of them sets `data-themed`, so pages without a theme scope render as before. Consumer CSS on the `data-part` and `data-board-part` hooks still wins over the recipes.
- a0b046a: `GhostDataTablePreset` takes a `virtualization` prop (`{ rowHeight, rowHeightMode?, overscan?, initialRowCount?, label?, rowHasTabbable?, tabSearchLimit?, viewportAttrs? }`) that wraps only its table in a `GhostDataTableViewport`, so search, toolbar, and footer stay outside the scroll region. Its template ref now exposes `scrollToRow`, `scrollToOffset`, `getScrollOffset`, and `invalidateTabbableCache` for restoring a scroll position; without `virtualization` they do nothing and never scroll the page.

  New `useGhostDataTableVirtualizer(table, options)` brings the same row virtualization to layouts built on `useGhostDataTable` without the `GhostDataTable` root. It returns `viewportProps`, `setViewportElement`, `focusCatcherProps`, `virtualItems`, `virtualRange`, row and header position props, and the scroll members. Development builds warn (GHOST070) when a preset scroll member is called without `virtualization`, and (GHOST071) when a standalone layout leaves out the focus catcher or does not render it last.

- 1e855d6: Add opt-in row virtualization for `GhostDataTable`. Wrap the table in the new `GhostDataTableViewport` and give it a bounded block size: it becomes the table's named, focusable vertical scroll container, mounts only the rows near the visible area, and keeps the full scroll height with hidden spacer rows. Rows can have a fixed height (`rowHeight`) or be measured (`rowHeightMode="measured"`), and rows above the view are anchored when their size changes.

  The table reports positions with `aria-rowcount` and `aria-rowindex`. `Tab` and `Shift+Tab` keep display order across unmounted rows, including entry from before and after the table; pass `rowHasTabbable` when only some rows have controls. A focused row stays mounted while it scrolls away. A new sort, filter, or page starts at the top. The viewport ref exposes `scrollToRow`, `scrollToOffset`, `getScrollOffset`, `range`, and `invalidateTabbableCache`.

  The root's slot gains `virtualItems`, `virtualRange`, `headerRowProps`, `isVirtualized`, and `getFooterRowProps`. Without a viewport they list every row and add no attributes, so existing tables render exactly as before. `GhostDataTableTable` renders `virtualItems` and now builds cell contexts only for rows that render. `dataTableSpacerKeys` and the `DataTableVirtual*` types are exported.

- 89ebffb: `GhostGantt` bars can now be dragged. On an editable task, dragging a bar's body moves it and dragging its start or finish edge (`data-part="start-edge"` / `"finish-edge"`) resizes it, with the mouse, a pen, or touch (press and hold for 500 ms; an earlier swipe still scrolls). Drags snap to whole calendar days, stay inside `range`, preview the dates on the bar (`data-state="previewing"`), in the row's Dates text, and on its connectors, and scroll the chart near its edges. Release emits the same `editRequest` the Edit dates dialog produces for the same dates. `Escape` and interruptions cancel without emitting; a date change, removal, collapse, or read-only change by the app cancels and announces it.
- 95dbf24: Add `GhostLineChart` (experimental), a headless native SVG line chart for a few series over ordered points such as reporting weeks. Values are sparse and keyed by point, so a missing observation is a visible gap that reads "No data" while a measured zero sits on the baseline. The plot is one Tab stop over an ARIA grid (series rows, point cells): arrow keys move between points and series, `Home`/`End` and `Ctrl+Home`/`Ctrl+End` jump, and a readout above the plot lists every series at the inspected point. Each series has a marker shape and dash pattern, a legend, and direct labels when wide; an exact-values table sits behind a disclosure. With `activatable`, `Enter`, a press inside a value's marker box, a tap on the focused value, a bare click from assistive technology, or a table button emits `activate` with the series and point keys, the charted value and the origin, and `focusPoint` returns focus after the app's drill-down. Exports the component and its `LineChart*` types.
- 069e28c: Narrow the `v-model` payload of `GhostSlider` and `GhostSelect` so they bind to the ref you use under `vueCompilerOptions.strictTemplates`. Runtime behavior does not change.

  - `GhostSlider` (headless and themed) is generic on `range` and emits the new `GhostSliderModelValue<Range>` type: a `number` without `range`, a `readonly [number, number]` with it, and `GhostSliderValue` when `range` is bound to a `boolean`. `modelValue` and `defaultValue` still accept `GhostSliderValue`, so wide refs keep compiling.
  - `GhostSelect` (headless and themed) emits `string` instead of `string | undefined` when `default-value` is a string, because a native form reset then restores that string. `GhostSelectModelValue` and `GhostSelectProps` gain an optional second type parameter for the `defaultValue` type. Without a string `default-value`, the payload stays `string | undefined`.
  - **Type break:** the headless `GhostSlider` is now a generic SFC, so `InstanceType<typeof GhostSlider>` from `@ghostvue/vue` no longer resolves. Type template refs with `GhostSliderExposed`, and read props with `Parameters<typeof GhostSlider>[0]`. `InstanceType` of the themed `GhostSlider` still works.
  - In `h()`, pass a type argument to get the narrowed payload, for example `h(GhostSlider<false>, …)` or `h(GhostSelect<false, string>, …)`. Without one, `h()` types the handler with the wide union.

- c9a05c7: Add `matchQueryExpression(expression, record, options?)`, the query builder's reference matcher for filtering records in the browser: `records.filter((record) => matchQueryExpression(builder.applied.value, record))`. `null` and an empty root match every record. A missing value, or a present value of the wrong type for the operator (an array, a date-time string, an impossible date), matches no value comparison, including `isNot`, `isNoneOf`, `notEquals` and `notContains`. `getValue` reads nested or converted values (default: the record's own property), and `compareText` customizes `equals`, `contains` and `startsWith` (default: case-insensitive); the negative text operators stay their complement. New types: `GhostQueryMatchOptions` and `GhostQueryPositiveTextOperator`. The function is tree-shakable, imports nothing from Vue and adds about 1 kB gzip to apps that import it.
- 7c87e40: `GhostScheduler` events can now be dragged on the timeline. An editable event moves with the mouse or a pen after 4 px of vertical movement, or on touch after a 500 ms press and hold (an earlier swipe still scrolls). The drag snaps to `snapMinutes` on the display zone's wall clock, keeps the event's elapsed duration across clock changes, stays inside `range`, previews the proposed times and overlaps on the row (`data-state="previewing"`), and scrolls the timeline near its top and bottom edges without scrolling the page. Release calls `requestReschedule` once with the same request the Reschedule editor makes for that start; the Reschedule action stays available in both views. `Escape` and interruptions cancel without a request, and a time change, removal or read-only change by the app cancels the drag and announces why. Set `--ghost-scheduler-hour-size` for dragging to start.
- 15bff36: Add the experimental headless `GhostScheduler` for timed appointments the app owns. Events are `ZonedDateTime` instants shown in one labeled `timeZone`, in a `timeline` (a `grid` on an elapsed-time axis, so a clock-change day is 23 or 25 hours tall and a repeated hour appears twice with its offsets) or a compact `agenda` of headed days. Overlapping events sit in lanes and each row says what it overlaps. Editable events offer a Reschedule action in both views: a modal editor with Date and Start time fields that asks which occurrence a repeated typed time means and explains a time that does not occur. Save calls `requestReschedule` once with the original and proposed intervals in the display zone, keeping the elapsed duration, and the app answers accepted or rejected with a reason. Selection is controlled with `v-model:selectedEvents`. New development warnings GHOST097–GHOST106.
- 15dbe2d: `GhostQueryBuilder`'s condition Remove button and `GhostGantt`'s row Edit dates button now show a short visible label ("Remove", "Edit dates") so they no longer wrap or overflow narrow rules and Dates cells. The full text stays the accessible name through `aria-label`, and it starts with the visible label. New message keys `GhostQueryBuilderMessages.removeRuleLabel` and `GanttMessages.editDatesButtonLabel` override the visible text; existing `removeRule` and `editDatesButton` overrides keep naming the buttons. Tests or styles that read the button's text content should read its accessible name instead.
- d75cc12: The overlay, menu and disclosure triggers type their `as` target, headless and themed: `GhostDialogTrigger`, `GhostDrawerTrigger`, `GhostPopoverTrigger`, `GhostTooltipTrigger`, `GhostHoverCardTrigger`, `GhostDropdownMenuTrigger`, `GhostContextMenuTrigger`, `GhostMenubarTrigger`, `GhostCollapsibleTrigger` and `GhostAccordionTrigger`. `as` is now a type parameter (`TTarget`), as on `GhostLink`, so with `vueCompilerOptions.strictTemplates` a trigger composed onto a component checks that component's props: `<GhostDialogTrigger :as="GhostButton" variant="soft" size="sm">` types `variant` and `size`, and a missing or mistyped required prop of the target is a compile-time error. A trigger's own props (`disabled`, and `longPressDelay` and `focusTarget` on the context menu trigger) keep their types. Attributes of the default element that the target does not declare (`aria-label`, `@click`) are still accepted. An element target admits that element's attributes, so `as="div"` no longer accepts button-only attributes such as `type` or `form`. Default usage is unchanged, and runtime defaults and behavior are the same.

  The themed `GhostContextMenuTrigger` declares `longPressDelay` (default `500`, as on the unstyled trigger) and forwards it, so the prop stays in its public type. The manifests of the converted headless triggers list the `as` prop type as `Ghost…TriggerElement | TTarget`.

### Patch Changes

- 2476e22: `GhostAvatar` and `deriveGhostAvatarInitials` now skip words with no letter, number, or emoji when deriving initials, so `name="Lumen & Daughter"` shows `LD` instead of `L&`. A name made only of punctuation derives no initials.
- 1ca191a: `GhostDataTableViewport` now logs a development warning when the viewport has a vertical `writing-mode` (GHOST068), which row virtualization does not support, and when the table inside it is wrapped in a `GhostTable` `containHorizontal` scroll container (GHOST069), which adds a second scroll region and Tab stop.
- f20a65a: `GhostGantt` now follows chart scrolling during a bar gesture. When the treegrid scrolls by other means while a move or resize is active (a wheel, a trackpad, or the application setting its scroll position), the preview updates right away without a pointer move, and the release requests the dates that were shown. Before, such scroll was picked up only at the next pointer move, the next edge auto-scroll frame, or the release.
- fba8602: `GhostGantt` now cancels a move or resize at release, emitting no request and announcing that the task changed, when the application changed the task's schedule in its own `pointerup` handler. Before, the release could emit a request built from the dates captured at the press.
- 8a90107: `GhostQueryBuilder`'s default `messages.notLabel` is now `NOT: exclude records that match this group` instead of `NOT: exclude issues that match this group`, so builders that filter something other than issues no longer need to override it. Pass `messages.notLabel` to keep domain-specific wording.
- f874e41: `GhostQueryBuilder` no longer logs `GHOST001` ("A component switched from uncontrolled to controlled") when a new condition gets its first field or operator. The Field and Operator selects now start from the condition's current value instead of switching from uncontrolled to controlled.
- 77b30da: `GhostTabs` renders no element, so a `class`, `style` or other attribute passed to it is dropped. In development it now logs one [GHOST122](https://github.com/zprue743/ghostvue/blob/master/docs/warnings.md#ghost122) warning per instance that names the dropped attributes and says to put them on `GhostTabsList` or a wrapper element, instead of Vue's generic extraneous-attributes warning. The same applies to the themed `GhostTabs`. Production behavior is unchanged.

## 0.5.0

### Minor Changes

- 8403010: Add the experimental headless `GhostBoard`: an issue board over app-owned columns and cards. Columns render as headed sections and cards as ordered lists inside one named, focusable scroll region. Each movable card has a **Move to…** button that opens a dialog with Column and Position fields and makes one `requestMove({ cardId, fromColumnId, toColumnId, placement })` call; the app answers `{ status: 'accepted' }` after applying the move to its records, or `{ status: 'rejected', message }`, which stays visible in the dialog or on the card. The board keeps focus on cards by ID through reorders, announces outcomes, supports `suggestPlacement`, `describeMove`, `openMove`, and same-column reorder animation through `moveTransition`. Exports `GhostBoard` and its `Board*` types. Dragging is not included yet.
- 569fe68: `GhostDataTable` and `useGhostDataTable` accept `enablePagination` (default `true`). When `false`, a local table shows every filtered and sorted row as one page: `getRowModel()` returns the pre-pagination rows, `pageCount` is `1`, and the `pagination` v-model is ignored. Server tables (`manualPagination`) ignore the option. The themed `GhostDataTable` forwards it.
- 95264ed: `GhostDataTable` and `useGhostDataTable` add opt-in query-wide selection for server-paged, server-filtered tables. Set `enableQuerySelection` (with `manualPagination` and `manualFiltering`) and bind `v-model:selection`: once the visible page is fully selected, `selectAllMatching()` turns the selection into `{ mode: 'query', query, excludedIds, matchCount, matchCountExact }`, a frozen snapshot of the committed filters plus the rows the operator unchecked afterwards, so a bulk action can send it to the server without downloading every matching id. New bindings and template ref members: `selection`, `selectedCount`, `selectedCountKind`, `canSelectAllMatching`, `selectAllMatching`, and `selectionAnnouncement`; `rowCountExact: false` marks an estimated total. A filter change clears a query selection. `GhostDataTablePreset` and `GhostDataTableTable` render a polite selection live region (localize it with `selectionAnnouncementLabel`), and the preset's `#bulkActions` slot gets `selection`, `excludedCount`, `selectedCountKind`, `canSelectAllMatching`, and `selectAllMatching`. The themed `GhostDataTable` forwards the new props, event, and exposed members.

  Existing tables are unchanged unless they opt in. With `enableQuerySelection`, `selection` is the source of truth: `selectedRowIds` becomes a read-only projection that is `[]` in `query` mode, a bound `selectedRowIds` is ignored with a development warning (`GHOST044`), and `#bulkActions` `selectedCount` counts the whole query selection.

- addb7d7: Add the experimental headless `GhostGantt`: a date-only Gantt chart over an app-owned schedule. It renders a named `treegrid` with hierarchical task rows (title, inclusive dates, and finish-to-start dependencies, including links to tasks that are not in the schedule) aligned with an `aria-hidden` timeline of bars, milestones, connectors, and a today marker positioned by day-offset custom properties. Rows have one Tab stop, hierarchy keys, controlled `v-model:expanded` and `v-model:selected`, and an Edit dates dialog that proposes one `editRequest` (`{ taskId, intent, proposed }`); the app accepts by supplying revised `tasks` or rejects with a `taskErrors` entry. Exports `GhostGantt` and its `Gantt*` types. Dragging bars and resizing edges are not included yet.
- 3beb7a9: Scoped styles now reach portaled content roots. The `*Content` parts of dialog, drawer, popover, hover card, tooltip, dropdown, context and menubar menus, submenus, select, combobox, command palette and date picker, the dialog, drawer and command palette overlays, and the toast viewport put the consumer's `<style scoped>` attribute on the element that receives `class`. This holds whether the part teleports or renders with `:portal="false"`, for both the headless parts in `@ghostvue/vue` and the themed parts in `@ghostvue/themes`. When the part is the single root of your component, it also gets the scope attributes Vue passes down from that component's parents, as an element root would.

  A scoped `.booking-dialog { inline-size: 40rem }` on `GhostDialogContent` used to match nothing and now applies. Review scoped rules on these parts before upgrading: rules that silently did nothing will start to apply. Unscoped and `:global()` rules keep working, and `:slotted()` rules and parts rendered from render functions (no scope id) are unchanged.

- e462284: Add `GhostQueryBuilder`, an experimental headless editor for saved, grouped
  filters, with `useGhostQueryBuilder`, `defineQueryFields`,
  `validateQueryExpression` and their types. It renders nested AND/OR groups
  with NOT, adds and removes conditions with focus recovery, names every group,
  condition and control, links issues to their controls, announces results in a
  polite status region, and ships the text value editor plus the `value` slot
  for app-supplied editors.
- 4807f49: `GhostQueryBuilder` ships built-in choice, yes/no, date and number value
  editors, also rendered by the `value` slot's `DefaultEditor`. Choice fields
  use a `GhostSelect` (with `multiple` for "is any of" and "is none of") that
  offers only active options; yes/no fields use a `GhostRadioGroup` with no
  selection until one is picked; number fields use `GhostNumberInput`; date
  fields use `GhostDatePicker`. "Is between" shows "From" and "To" controls,
  and a range with one end blocks Apply with "Enter both dates." or "Enter both
  numbers." and focuses the missing end. `0` and `false` are ordinary values,
  and a cleared input removes the value. Date text that a picker has not
  committed blocks Apply as pending. A retained value an editor cannot show
  (such as a restored unparseable date) is printed next to it as the
  `value-text` part. A native reset of the enclosing form does not change the
  draft. Date popups carry the `ghost-query-builder-calendar` class.
- 6b9c45e: `GhostLink` and `GhostBreadcrumbLink` (headless and themed) type their `as` target. `as` is now a type parameter (`TTarget`), so with `vueCompilerOptions.strictTemplates` the props of a component target are checked: `<GhostLink :as="RouterLink" to="/settings">` types `to`, and a missing or mistyped required prop of the target is a compile-time error. Attributes of the anchor that the target does not declare (`aria-label`, `@click`) are still accepted. An element target admits that element's attributes, so `GhostBreadcrumbLink as="button"` no longer accepts anchor-only attributes such as `href`. `GhostLink` sets `href` only on a native anchor, as before, so `href` is now a type error with a component target. Default usage and `as="a"` are unchanged, and nothing changes at runtime.

  `@ghostvue/vue` exports `GhostAsAttributes`, the attribute type that follows an `as` target. The headless `GhostLink` slots (`default`, `externalIndicator`) are typed as optional, which they always were at runtime. Both components' manifests list the `as` prop type as `GhostLinkElement | TTarget` (`GhostBreadcrumbLinkElement | TTarget`).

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

- c369659: Add `emptyDescription` and `emptyActions` layout slots to `GhostDataTablePreset`. List them in `layoutSlots` to put a description and actions, such as a **Clear filters** button, in the empty-state row. The title still comes from `emptyTitle` at `emptyHeadingLevel`, so the row keeps one heading. Without the opt-in, the empty row is unchanged and a column with either id keeps its cell slot. The themed preset forwards both slots.
- 259276b: `GhostDatePicker` errors now flow into the surrounding `GhostField` and `GhostForm`. A rejected date or range (for example from `validateRange` or `isDateDisabled`) marks the field holding that input invalid and shows the picker's reason in `GhostFieldError`, instead of the form's message for an empty value. A range-wide error goes to the start field only, so it is announced once, and the input links the field's error instead of the picker's own description. Inside `GhostForm`, picker errors block submit, count in `isInvalid`, `fieldErrors`, `getFieldError`, and `issues`, and a submit attempt, `validate()`, or `validateField()` reveals uncommitted drafts and `required`. Rejected or uncommitted drafts can no longer submit a stale committed value. `clearErrors` and `setFieldErrors` do not remove picker errors. Disabled, readonly, and standalone pickers outside a `GhostField` are unchanged. If you render the slot `errors` beside a field yourself, remove that copy to avoid showing the message twice.

  The themed `GhostDatePicker` now types its default slot like the headless root, so `errors` is `GhostDatePickerError[]` instead of `any`.

- 5445638: Add `GhostListbox` (experimental), a standalone, always-visible listbox for surfaces such as a mail message list, a file list, or a picker panel. `GhostListbox`, `GhostListboxOption`, `GhostListboxGroup`, and `GhostListboxLabel` follow the WAI-ARIA APG listbox pattern: one Tab stop rendered as `tabindex`, arrow, `Home` / `End`, and typeahead movement, `orientation` with right-to-left support, and `loop`. Single mode has a `string | undefined` model and optional `selectionFollowsFocus`; `multiple` (typed from the template, as in `GhostSelect`) has a `string[]` model in selection order with the APG multi-select keys (`Space`, `Shift+Arrow`, `Shift+Space`, `Ctrl+Shift+Home` / `End`, `Ctrl+A`, with `Cmd` on macOS) and desktop pointer selection whose plain click is set by `selectionBehavior` (`toggle` or `replace`). Focus moves to the next option when the focused one is removed, the selection is never changed by removal or filtering, and `focusOption(value)` moves focus without selecting. The themed parts in `@ghostvue/themes` use the Select row tokens for the active density, the shared selected fill and focus ring, a coarse-pointer touch floor, and forced-colors styles.

  `GhostContextMenuTrigger` gains `focusTarget` (default `'self'`, unchanged behavior). `focusTarget="descendant"` makes the trigger a passive wrapper around a composite such as `GhostListbox`: no tab stop or popup attributes, the menu opens for the option under the pointer or the focused option (selecting it if it was not selected), keyboard opening anchors at that option, a pointer down on another row closes the menu, and focus returns to the option, or to the list's next option when the menu action removed it. New development warnings: GHOST030 to GHOST034, GHOST037, and GHOST038.

- 088bc06: Component manifests gain a `summary`: one plain-language line of 12 words or fewer that says what the component is for, such as "Button for actions, with loading and disabled states." Every manifest in `@ghostvue/vue/manifest.json`, `@ghostvue/themes/manifest.json`, and the `@ghostvue/mcp` bundle now has one and uses `schemaVersion` `1.2.0`. The longer `description` is unchanged. The manifest schema (`https://ghostvue.dev/schemas/v1/manifest.schema.json`) defines `summary` as optional, so documents with `schemaVersion` `1.0.0` or `1.1.0` stay valid; tools reading older documents should fall back to `description`.
- 2ec8ca6: `GhostDropdownMenuCheckboxItem`, `GhostContextMenuCheckboxItem` and `GhostMenubarCheckboxItem` now accept plain `v-model` (`modelValue` / `update:modelValue`) alongside `v-model:checked`, matching `GhostCheckbox` and `GhostSwitch`. Before this, plain `v-model` compiled, type-checked and rendered, but the item ignored it. Every toggle emits both `update:checked` and `update:modelValue`; when both props are bound, `checked` decides the rendered state.
- 8fdc0be: Add `GhostStepper`, a progress indicator for multi-step flows. It renders a labelled `nav` with an ordered list of native button triggers, marks the current step with `aria-current="step"`, and reads each step's position, label and status ("Completed" or "Has errors") as its accessible name. `navigation` sets which steps can be reached: `linear` (the default: earlier steps, completed steps, and the first step that is not complete), `free`, or `none` for a non-interactive status display. `v-model` is typed from the `value` of the `steps` you pass, and steps can carry `description`, `completed`, `invalid` and `disabled`. When the trigger with focus becomes disabled or is removed, focus moves to the current step. Slots replace the indicator, label, description and separator. `useGhostStepper` exposes the same reachability model for fully custom markup.

  The themed `GhostStepper` in `@ghostvue/themes` adds `size` (`sm`, `md`, `lg`), uses the `control.size` tokens for its targets, supports vertical layouts, and hides labels other than the current step's when the stepper is too narrow for them. New development warnings: GHOST025 (no steps), GHOST026 (duplicate step value) and GHOST027 (`modelValue` matches no step).

- 163ddf5: Support `vueCompilerOptions.strictTemplates` for native attributes and listeners. Every headless and themed component that renders an element now admits its host element's attributes and listeners (`id`, `name`, `placeholder`, `href`, `aria-*`, `@click`, and so on) in its public prop type, so strict templates report only real mistakes such as a misspelled prop. Runtime behavior is unchanged: these are still fallthrough attributes. Providers that render only their slot, such as `GhostDialog` and `GhostTabs`, do not admit them, because Vue has no element to put them on.

  - New `GhostHostAttributes` and `GhostCustomAttributes` types in `@ghostvue/vue`. Augment `GhostCustomAttributes` (camelized keys such as `dataTestid`) to accept your own attributes on every GhostVue component, or set `vueCompilerOptions.dataAttributes: ["data-*"]` to skip checking `data-*` attributes everywhere.
  - `@ghostvue/themes` types its `data-gradient` and `data-material` utility attributes on plain elements and on components, and exports `GhostGradientUtility`, `GhostMaterialUtility`, and `GhostThemedComponent`.
  - Attribute values are now type-checked even without `strictTemplates`, as on native elements. A widened value can need a literal type, for example `h(GhostVisuallyHidden, { 'aria-live': 'polite' } as const)`.
  - `GhostCheckbox`, `GhostSlider`, and the context menu, dropdown menu, and menubar checkbox items declare their props with types instead of runtime objects. Defaults and boolean handling are unchanged, and the menu checkbox items no longer log a development prop-type warning when `as` is a component, which their type already allowed.

  Known gaps under `strictTemplates`: props meant for a component passed to `as` (pass them with `v-bind="{ variant: 'soft' }"` for now), and `v-model` on `GhostSlider` or `GhostSelect` bound to a narrower ref than the emitted union.

### Patch Changes

- 63e94ca: Document that `GhostDataTable`'s `pagination` and `defaultPagination` use a 1-based `pageIndex`, in the prop descriptions and component manifest.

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
