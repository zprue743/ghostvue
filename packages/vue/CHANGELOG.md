# @ghostvue/vue

## 0.11.0

### Minor Changes

- ff9fc23: 34 more components move from `experimental` to `beta`: `GhostAlertDialog`, `GhostAvatarGroup`, `GhostBulletChart`, `GhostCarousel`, `GhostCitation`, `GhostColorPicker`, `GhostColorSwatch`, `GhostComboChart`, `GhostCopyButton`, `GhostDateTimePicker`, `GhostEditable`, `GhostFieldset`, `GhostFloatingActionBar`, `GhostFormErrorSummary`, `GhostIcon`, `GhostInputGroup`, `GhostMention`, `GhostMeter`, `GhostNavigationMenu`, `GhostNavigationShell`, `GhostPasswordInput`, `GhostPieChart`, `GhostPinInput`, `GhostPromptComposer`, `GhostRating`, `GhostReasoning`, `GhostSparkline`, `GhostSplitter`, `GhostTag`, `GhostTimePicker`, `GhostToolCall`, `GhostTour`, `GhostTransfer` and `GhostTreeSelect`. Their parts and themed versions move with them. Nothing changes in how they work. From now on, a breaking change to one of them comes with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No screen reader review was done for this step.

  `GhostScheduler` stays `experimental` because its contract is still changing. `GhostBarChart`, `GhostBoard`, `GhostDiff`, `GhostHeatmap` and `GhostScatterChart` stay `experimental` because their specifications ask for manual checks first.

  The manifest of the themed `GhostSplitter` now lists `unsplit`, which the component already accepted.

- 8ff0573: An app that loads its routes on demand downloads only the GhostVue components that each route uses. The package used to be one file, so every route got the components of all routes. Now it has one file per module behind the same imports, and there is still one copy of each module, so a combobox from one route works inside a dialog from another. In a test app with 30 pages, a page loads 59 to 180 KiB of JavaScript instead of 290 to 316 KiB, in more files. Importing the package without a bundler, such as when a server starts, takes about 0.15 s longer, once.
- 6b413c9: In the `days` view of `GhostScheduler`, an event no longer shows the date that its column names: "9:00 AM to 10:00 AM, 1 hour" instead of "Monday, June 7 at 9:00 AM to Monday, June 7 at 10:00 AM, 1 hour". An end on another day keeps its date, and so do row names and what screen readers get. The Time cell then holds both texts, so a test that compares its whole text needs a change: look for the row by its accessible name.

### Patch Changes

- 36e66d1: Line, bar, combo and scatter charts printed from a phone or another narrow window are no longer stretched: on paper, the plot is at most as large as on the screen. A chart that only paper shows is printed at its `initialSize`.
- 2a8a8f8: `GhostScheduler` writes the times of its events faster. After a change to one of 600 events, the day columns are up to date about 20% sooner than in 0.10.0, and a timeline about 40% sooner. The texts are the same, except that an event in another calendar than the Gregorian one no longer gets a wrong "first" or "second" on days near a clock change.
- ce51328: A small `GhostKbd` keeps room around longer keys such as Shift and Enter in compact density. `GhostButton` logs `GHOST295` in development when it gets `as`, `href` or `to`, and names `GhostLink` with `appearance=\"button\"` instead. `GhostInteractiveSurface` accepts a readonly array in `effects`, so a list declared `as const` can be bound.
- 9dcb8cd: Long value labels stay inside line, bar, combo and scatter charts: a value axis beside the plot is now as wide as its longest label needs, up to half of the width, or 40% for each side of a combo chart. A size that you set, such as `--ghost-line-chart-y-axis-width`, is still used as written. Charts above each other can start at different places when only one has long labels: set the same size on both.
- 018f306: Prepared for Vue 3.6: Ghost X-Ray no longer stops with an error when a component sits inside a Vapor component. Checked with Vue 3.6.0-rc.21.
- dc40e48: The component manifests now describe the models, slot props and exposed members that had generated placeholder text.
- @ghostvue/core@0.11.0

## 0.10.0

### Minor Changes

- 4a693cd: Show which values a prop accepts when its type has a name. Component manifests (schema 1.4.0) list them in a new `values` field, for example `end`, `start`, `top` and `bottom` for `GhostDrawerSide`. MCP `get_component` answers show them in place of the type name, and the full answer has both. The ESLint rule `no-invalid-literals` now also checks props such as the `placement` of an overlay, so it can report a wrong value that it skipped before.
- fef54cb: The days of a `GhostCalendar` can have the text they show in their accessible name.
  Pass `cellText` to `GhostCalendarGrid`, or to a `GhostCalendarCell` that you place
  yourself: a function that gets the props of the `#cell` slot and returns the text of
  that day. "Wednesday, December 15, 2027" becomes "Wednesday, December 15, 2027, 15 Yoga
  2 more", so a screen reader reads the titles in the day and voice control finds them.

  Without the prop, or for a day without text, the name stays the date. The new type is
  `GhostCalendarCellText`.

- dcf7bda: `requestReschedule` of `GhostScheduler` can answer `{ status: 'canceled' }`, for an app
  that asks something first, such as "This one or all?", and gets "never mind". An open
  editor keeps its draft, a dragged event shows its saved times again, and nothing is shown
  as an error or announced.

  `SchedulerOutcome` has one more member. A `switch` over its `status` that must cover
  every case no longer compiles until you add `'canceled'`.

- 221d89b: `GhostLineChart`, `GhostBarChart`, `GhostComboChart` and `GhostScatterChart` take
  `valuesTable="none"`, which leaves out the values table and its button for a page that
  shows the same values in its own table. The guide of the line chart says when that is
  right. `GhostLineChart` and `GhostBarChart` take `defaultValuesTableOpen`, so their
  table can start open without a bound model. When the table's button goes away while it
  has focus, focus now moves to the plot.
- 4976cfb: `GhostQueryBuilder` has an `itemActions` slot for buttons or a menu on every
  condition and nested group. It gives you functions to duplicate the item, move it up or
  down, and move it to another group. Focus stays with the item and each action is
  announced. `useGhostQueryBuilder` has the same edits as `duplicateNode` and
  `moveNode`. Nothing changes without the slot. If you translate all messages, add
  `announceDuplicated`, `announceMoved` and `rootName`. The query builder recipe lays
  out the new part.
- 4f7b027: New component `GhostDiffSideBySide`: the old text on the left and the new text on
  the right, with the props, slots and messages of `GhostDiff`. Lines wrap, a
  selection copies one side, and below `minWidth` (720 pixels) it shows one column.
  `GhostDiffMessages` has two new fields, `beforeContentHeader` and
  `afterContentHeader`. Only code that builds a complete object of that type has to
  add them; `messages` takes any part of it.
- 1632857: `GhostDiff` and `GhostDiffSideBySide` show the text when nothing changed and all
  lines are asked for: two equal texts with `contextLines` set to `Infinity`, or
  `hunks` that hold only unchanged lines. No line is marked, and the header still
  says "No changed lines". Before, only the header was left. To keep only the
  header, pass a finite `contextLines` with two texts, or an empty `hunks` array.
- 9481f28: In `GhostGantt`, people can drag in the empty row of an editable task without dates to
  give it its first ones, in the `day` and `week` scales. On touch screens they hold a
  finger on a day first. This is new without a prop: your `editRequest` handler gets the same request, with
  the intent `schedule` and a span, that **Edit dates** already sends. The Gantt recipe
  shows a crosshair over such a row.
- f271700: Warn in development when `GhostInlineAlert` gets content outside its named slots (GHOST290), or has neither a title nor a message (GHOST291). Such an alert showed an empty box without any hint. An alert with `announce="status"` or `"alert"` may still start empty.
- 9481f28: People can link two tasks of a `GhostGantt` by dragging from the start or finish of one to
  another. Pass `startDependency` to turn on the handles. It gets the two tasks and the type of the link,
  which your app adds to `dependencies` or refuses. The handles need a pointer, so also offer
  a form that adds a link. The guide has an example with one. The Gantt recipe styles the
  handles and the dashed line. New type: `GanttDependencyDraft`.
- d58e4c1: `GhostLineChart`, `GhostBarChart`, `GhostComboChart` and `GhostScatterChart` take
  `getValueHref`, which gives a value an address. In the values table the value is then a
  link, so it can be opened in a new tab or copied, and it works before the scripts have
  loaded. It uses the `resolveLink` of `GhostConfigProvider`. A link emits no `activate`,
  and is a Tab stop while the table is open. The plot does not change, so go to the same
  address in `activate`.
- 15c55e2: Add `GhostComboboxVirtualOptions` for comboboxes with thousands of options. It
  takes the options as `items` and puts only those near the visible ones in the
  page, while the arrow keys, `Home`, `End`, screen reader positions and the
  announced count cover the whole list. When options come and go, the options in
  view stay where they are, however often that happens.

  The `virtualized` prop of `GhostCombobox`, which never had an effect, is
  deprecated and logs a warning in development. Remove it. It will be removed no
  earlier than 1.0.

- c15e056: A `GhostDataGrid` can hold thousands of rows. Import `useGhostDataGridRowWindow`, pass its result to the new
  `rowWindow` prop, and set a height with `viewportAttrs`. Only the rows near the visible ones are then in the
  page. The keys, `focusCell`, ranges and screen reader positions cover every row, an open editor keeps
  its draft when it is scrolled away, and the visible rows stay in place when rows are added or removed above them.
  `scrollToRow` shows a row without moving focus. The browser's own search and printing reach only the rows in
  the page, so leave the window out of a grid that people print.

  A grid without `rowWindow` keeps its markup. In every grid, a click on a cell that is partly out of view now leaves the
  page where it is.

- f8e3e12: A `GhostGantt` can show thousands of tasks. Pass `useGhostGanttRowWindow()` to the new
  `rowWindow` prop and give the treegrid a limited height, and only the rows near the visible
  ones are in the page. The keys, `focusTask()`, connectors and screen reader positions cover
  every row that is not collapsed. The browser's own search and printing reach only the rows
  in the page, so leave the window out of a chart that you print.

  Also in every chart: a row that gets the focus from a key is no longer hidden under the
  recipe's sticky header, and when an empty chart that has the focus gets rows, the first row
  takes the focus.

  New types: `GanttRowWindow` and `GanttRowWindowOptions`.

- 4ebe107: Popovers and hover cards longer than the room beside their trigger can be scrolled.
  `GhostPopoverContent` and `GhostHoverCardContent` set
  `--ghost-popover-available-height` or `--ghost-hover-card-available-height`, and
  `data-overflow`. The themed recipes cap and scroll only `data-overflow="vertical"`.
  Content that scrolls, also through your own CSS, is a `Tab` stop. Color pickers and
  collapsed breadcrumbs follow. Tests that compare whole markup see the new property
  and attribute.
- c6410ee: Add `GhostTreeVirtualItems` for trees with thousands of open rows. It takes the
  tree as `items` and puts only the rows near the visible ones in the page, while
  the arrow keys, `Home`, `End`, `*`, typing to find a row, and screen reader
  levels and positions cover every row in an open branch. Its `scrollToItem`
  method shows a row without moving focus, also when only the page scrolls.
- 221d89b: A `GhostLineChart` with one series has no legend, as in the bar chart, because it
  repeated the chart's title. The plot moves up by that height, and in the recipe a very
  narrow chart keeps less room above the plot. If the series name was visible only in the
  legend, write it in the chart's title. Code that reads `[data-part='legend']` in such a
  chart has to expect none, and CSS that hid it can go. With `interactiveLegend` the one
  button stays, now also in the bar and combo charts, so a hidden series can be shown
  again.
- 4435ae5: **Data tables can show rows below other rows**, such as invoices below their customer. The new composable `useGhostDataTableSubRows` turns nested records into the rows of a `GhostDataTable`. It sorts rows among their siblings, keeps the parents of every match when people filter, and gives your button the attributes and the action to open or close a row. It is a separate import, so other tables do not grow.
- 9481f28: `GhostGantt` can show your own columns, such as Owner and Status, between the dates and
  the timeline. Pass `columns` with an `id`, a `header` and a `text` function for each, and
  `'dependencies'` where you want that column. A `cell` slot fills a cell with more than
  text. When you leave Dependencies out, it is out of view and screen readers still read it.
  The Gantt recipe sets the width from `--ghost-gantt-column-width`, `8rem` by default. New
  types: `GanttColumn` and `GanttCellSlotProps`.
- 4ebe107: `GhostDatePickerContent` and `GhostTimePickerContent` publish the room they have as
  `--ghost-date-picker-available-height` and `--ghost-time-picker-available-height`, so
  that your own CSS can cap them. If you copied the private
  `--_ghost-date-picker-available-height` or `--_ghost-time-picker-available-height`
  from a theme recipe, rename it. Update both packages together.
- b2cf376: A parent can clear `GhostRadioGroup` by setting its model to `undefined`. No radio is
  checked then, the form submits nothing and GHOST001 is not reported. Before, the last
  radio stayed checked. This is a visible change for an app that sets `undefined` and
  relied on that.
- 06154ce: `GhostLineChart` draws the labels of reference lines, bands and marked points over the
  series, with an outline, so they stay readable where a series runs through them. The
  lines and bands stay behind the series. The outline is `Canvas`, and the theme's surface
  color with `recipes/line-chart.css`. If the chart is on another background, such as a
  raised card or a dark page without `color-scheme`, set it in your CSS:
  `.my-chart [data-ghost-line-chart] text[data-reference-index] { stroke: … }`, where
  `.my-chart` is an element around the chart, and set it back to `Canvas` in forced colors.
  If you copied the styles of an example, copy its two new rules for
  `text[data-reference-index]`. In the drawing, these labels now come after the series.
- 9c888d6: Columns of a `GhostDataGrid` can be resized and pinned, with the same props as in the data table:
  `columnWidths` and `pinnedColumns`. Put a `GhostDataTableColumnResizer` in a column's
  `headerCell` for the handle. The active cell is never under a pinned one. An open
  draft stays when your code changes the width, pin or place of its column. Pressing the
  handle discards it, like any press on a header control. The data grid recipe styles
  pinned cells. Nothing changes in a grid without the two props.

  A disabled `GhostDataTableColumnResizer` is no Tab stop now, also when it is given a `tabindex`.

- fef54cb: `GhostScheduler` shows holidays, conferences and other events that have dates and no
  times. Pass them as `allDayEvents`, each with a `start` and an `end` date that are both
  included. In day columns they are banners over their days, on the timeline a list above
  the hours, and in the agenda the first items of each date. They are for reading: no
  drag, selection or overlap. The new `allDayEvent` slot replaces the title and may hold
  your own link or button.

  Your CSS meets two new parts, `all-day-list` and `all-day-event`, and a banner has its
  width in days in `--ghost-scheduler-column-span`. Without the prop nothing changes.

- fef54cb: `GhostScheduler` has a new view, `view="days"`: one column for each day that `range`
  touches, with the headings above them. A day, a work week and a week are ranges that your
  app chooses. All columns share one clock, so 9:00 AM is at one height in each, and a
  column hatches the hour that its day skips or does not repeat. An event can be dragged to
  another day at the same time, `ArrowLeft` and `ArrowRight` go from column to column, and
  an event past midnight stays one event. The scheduler recipe styles all of it.

  `SchedulerView` has one more member. A `switch` that must cover every view no longer
  compiles until you add `'days'`.

  New names: `eventAttrs` can no longer set `data-today`. With day columns your CSS meets
  the parts `head`, `column-heading`, `missing-time` and `continuation` and the custom
  properties `--ghost-scheduler-column` and `--ghost-scheduler-columns`. The recipe reads
  `--ghost-scheduler-column-min-size`, 8rem without it.

- fef54cb: `GhostScheduler` shows rooms, people or machines side by side. Pass `resources` and
  `eventResource`, and the timeline has one column for each, with its title above it. Events
  of different resources no longer count as overlapping, and day columns and the agenda name
  the resource as text. Shaded and selected intervals can belong to one resource with
  `resourceId`, and `startCreate` gets the column that a span was drawn in.

  With `reassignable`, a drag sideways or the new Resource field in the editor moves an
  event to another resource. The request then has `resource: { original, proposed }`: save
  `resource.proposed` with the times, or the event goes back to its old one. It is off
  unless you set it, and without `resources` nothing changes.

  Your CSS meets one new part, `resource`, and the editor's new field has
  `data-scheduler-part="resource-field"`.

- 4210564: People can select a rectangle of cells in a `GhostDataGrid` and copy, cut and paste it, also
  to and from a spreadsheet. Import `useGhostDataGridRanges` and pass its result to the new `ranges`
  prop. A paste is one request with all its edits, so your app can save it as a whole and undo it in one
  step. If one cell can't be changed, nothing is, and `onReject` gets the sentence that says why. The
  data grid recipe styles selected cells, and `dataGridRanges` in `GhostConfigProvider` replaces the texts.

  Nothing changes in a grid without `ranges`: its keys, pointer behavior and events stay as they are. One fix
  applies to every grid: a cell with an empty text no longer causes a hydration warning.

- 1aafb89: `GhostDiff` can show changes that a server already computed. Pass `hunks`, with
  the first line number of each part, instead of `before` and `after`, and
  `afterLineCount` for a marker after the last one. New types:
  `GhostDiffHunksProps`, `GhostDiffSourceHunk` and `GhostDiffSourceLine`. The type
  of the component's props now asks for either both texts or `hunks`;
  `GhostDiffProps` has not changed.
- 433fe63: `GhostNavigationShellPanel` takes `closeAs`, so the drawer's close button can be your own button component. The themed shell then only places it.
- 76b20e9: Headers of a `GhostDataGrid` can hold controls, such as a sort button and a filter. Render
  them in the new `headerCell` of a column, and set `sort` for `aria-sort`. `ArrowUp`
  in the first row then reaches the headers, `Enter` moves focus to their controls, and the
  grid stays one Tab stop. `useGhostDataGrid` has `getHeaderCellProps` and
  `getHeaderControlTabindex` for custom markup. The data grid recipe shows a focus ring on headers.
  Nothing changes in a grid without `headerCell`.
- e31b579: `GhostSplitter` takes `unsplit`. While it is set, both panels are ordinary blocks in the page, one below the other and as high as their content, without a handle. Set it on a phone, where two panels don't fit. What was typed stays, a focused field stays in view, and `size` and `collapsed` are kept for the wide layout. Style it with `data-unsplit`.
- 433fe63: `GhostStepper` and `useGhostStepper` take `null` as `modelValue`. With `navigation="none"` no step is then current, without a warning, for a job that has not started or is done.
- a0f78c2: Combine Edge Light, Tilt, Magnetic and Spotlight with one of Holographic,
  X-Ray or Deep Space on GhostInteractiveSurface. Supply custom artwork through
  the reveal, background and foreground slots. The default stays Spotlight.
  If you import recipes one by one, add `@ghostvue/themes/recipes/interactive-surface.css`
  for every effect except Spotlight.
  When sharing a typed effects array with GhostCard, narrow it to `'spotlight'[]`.
- 6e8dad8: Add `blur()` to the template ref of `GhostTagsInput`, next to `focus()`. An unfinished entry stays in the field and is not added.
- 47368ec: A `GhostDataGrid` can show a total row. Give a column a `footerCell`, as in the data table: a function that gets
  every row and returns what to show. The total follows each edit that your app accepts. `ArrowDown` in the last row reaches it, it can be copied
  but not edited, and with a `rowWindow` it stays at the bottom while the rows scroll. For custom markup, `useGhostDataGrid` has
  `getFooterCellProps`. The new type is `DataGridFooterCellContext`. The data grid recipe styles the row.

  Nothing changes in a grid without a `footerCell`, except for one fix: `Page Down` and `Page Up` no longer
  skip rows that lie under a sticky header.

- 4435ae5: **Data tables can have a total row.** Give a column a `footerCell`, and `GhostDataTablePreset` and `GhostDataTableTable` add a row below the others. It receives every row that matches the filters, on all pages. In a virtualized table the row stays in view, and controls with keyboard focus never stop below it. Tables without a `footerCell` do not change.

  **When you upgrade:** cells of a `GhostTableFoot` that you wrote yourself inside a themed `GhostDataTable` now have the padding and background of the table's other cells. Remove your own styles for that if you added any.

- 433fe63: The room the tree select popup has is now public as `--ghost-tree-select-available-height`. The private `--_ghost-tree-select-available-height` is gone: rename it if you copied it from the themed recipe.
- ada1062: Narrow the `v-model` type of `GhostTreeSelect` to `string` when it has a string `default-value`, as on `GhostSelect`, so it binds to a `ref<string>` under `strictTemplates`. The new type `GhostTreeSelectModelValue` names the payload. Only types change.
- 2eeff54: `GhostBoard` can show lanes, such as one for each team. Pass `lanes` and `cardLane`,
  and every lane shows every column. **Move to…** starts with a Lane field, and a card can
  be dragged to another lane. Each request then has `fromLaneId` and `toLaneId`, and your
  app must save `toLaneId`. The `laneHeading` slot replaces a lane's heading. Nothing
  changes without `lanes`. If you translate all messages, add `laneField`, `chooseLane` and
  `laneLeft`. The board recipe lays out the lanes and keeps their columns in line, also
  with a long lane name, and `@ghostvue/core/board` checks moves between them on a server
  (`boardCards` is new).
- c6ba45d: X-Ray and the GhostVue group in Vue DevTools show an optional styling hook that nobody set, such as `--ghost-button-background`, as "not set". Only a token that a rule reads without a fallback is "missing". Each token of `describe()` has a new `hasFallback` that tells them apart.
- d81d5a8: **Data table columns can be resized and pinned.** `GhostDataTableTable` and `GhostDataTablePreset` take `columnWidths` and `pinnedColumns`, and the new `GhostDataTableColumnResizer` is a handle for the column header that works with a mouse, touch and the keyboard. Resizing one column leaves the others as they are, pinned columns never cover the control that has keyboard focus, and pins switch off on screens too narrow for them.

  `useGhostDataTableColumnLayout` stores both, with `setColumnWidths` and `setColumnPinned`. Layouts saved before still load.

  **A column header can hold a control of your own**, such as a filter button. List the columns in `headerControls` and render the control in `#headerControl`. It sits beside the sort button and never sorts.

  **When you upgrade:** if `onLayoutChange` builds a new `{ order, hidden }` object, copy `widths` and `pinned` too, or they get lost. Storing the object you receive needs no change.

### Patch Changes

- 0e5a88d: Six more charts have an opt-in theme recipe, so you no longer need to copy the CSS of an
  example: `recipes/combo-chart.css`, `recipes/scatter-chart.css`,
  `recipes/bullet-chart.css`, `recipes/pie-chart.css`, `recipes/heatmap.css` and
  `recipes/sparkline.css`.

  ```ts
  import '@ghostvue/themes/default.css'
  import '@ghostvue/themes/recipes/combo-chart.css'
  ```

  Set a size with a custom property, such as `--ghost-combo-chart-plot-height` or
  `--ghost-pie-chart-size`, on the chart or on anything around it. `default.css` does not
  load these files, so an app that keeps its own CSS sees no change.

  With the line and bar chart recipes, the 9th to 12th series now get a color too. The
  manifests of `@ghostvue/vue` list the new properties and the `data-ghost-*` attributes that
  the recipes start at.

- 4f7b027: `GhostDiff`: lines copied in Firefox and Safari no longer run together, and Firefox
  no longer leaves out the end of the last line when the drag ends beside it. The
  `code` element of a line is now a block and ends with a `<br>`.
- c1b0041: Keep the focused item of a long menu or list fully in view when a key is pressed just before the opening animation ends. The item could stay cut off by up to two pixels.
- 6dc5209: Fix a tree select that could open without its chosen item in view. Branches that are already open no longer grow while the list opens, so the list scrolls to the right place. A branch that the user opens still grows.
- c1b0041: `GhostScrollArea` keeps a return to the bottom, from `v-model:stuck` or `scrollToBottom()`, that comes while the browser still animates a key or wheel scroll upwards. The rest of that scroll no longer moves the view away again. New input on the area still releases it at once.
- b53ae5d: `GhostDataGrid` no longer renders the content of every cell again at each arrow key, so a `cell` or `toDraftText` hook with
  slow content no longer slows the keys down. New data, new columns and reactive state that a hook reads still update the
  cells. A hook that reads a plain variable no longer picks up its change at the next key: make the variable a `ref`.
- b5ed275: A tracking `GhostInteractiveSurface`, or any element using
  `useGhostInteractiveSurface`, now re-measures when it resizes or the window
  resizes under a still pointer, the same way it already did on scroll. Before,
  the glow stayed where the pointer had been in the old box
  until the next pointer move.
- Updated dependencies [4a693cd]
- Updated dependencies [dcf7bda]
- Updated dependencies [4435ae5]
- Updated dependencies [b28dd84]
- Updated dependencies [fef54cb]
- Updated dependencies [2eeff54]
  - @ghostvue/core@0.10.0

## 0.9.0

### Minor Changes

- ebaf293: Add `GhostAlertDialog`, a confirmation that runs its own action: `<GhostAlertDialog title="Delete workspace?" description="This cannot be undone." confirm-label="Delete workspace" :action="deleteWorkspace">`. It waits for the promise your action returns, ignores a second press, and can't be closed by the user meanwhile. When the action fails, the dialog stays open, says so and can be retried. Focus starts on Cancel, and `returnFocus` sends it somewhere useful when the action removed the button that opened the dialog. `GhostDialogContent` with `role="alertdialog"` works as before.
- 1acd766: Added an `icon` slot to `GhostInlineAlert`. The icon gets its own column, so long text does not wrap under it, and it is hidden from assistive technology. In the themed alert, a button in `actions` with `data-part="close"` now sits in the top corner.
- ebaf293: New composable `useGhostHotkeys` for application keyboard shortcuts. Pass the same `keys` as to `GhostKbd` and a handler. One key press runs at most one handler: the one closest to focus, never one behind an open dialog. Shortcuts stay silent while someone types, while an input method composes text, and where a menu, list, tree, grid, button or open layer uses the key itself.
- ebaf293: Add `GhostAvatarGroup`, a short row of overlapping avatars with a count of the rest: `<GhostAvatarGroup aria-label="Project members" :items="members" :max="4" />`. Screen readers get a list with every shown person's full name and "3 more" instead of initials and "+3". Pass `total` when only some of the people are loaded, and use the `item` and `overflow` slots for links or a popover with everyone else. Adding or removing someone keeps the others in place, so their photos don't load again.
- b237c56: `GhostBarChart` can print values at the ends of its bars and mark targets and ranges.

  - `valueLabels` prints the value of each bar, or the total of each stack, past its end. All labels are left out when one would touch a bar or another label or leave the plot.
  - `referenceLines` and `referenceBands` take the same entries as in `GhostLineChart`. Lines are drawn over the bars and bands behind them. Both are named in the summary and the table caption, and their labels stand outside the bars.

  If you type a complete `BarChartMessages` object, add `referenceLineSummary` and `referenceBandSummary`. If your stylesheet sets the color of the drawing, set the `stroke` of `reference-line-casing` and `value-label` to your surface color.

- b237c56: `GhostBarChart` can draw series side by side or as shares.

  - `layout="grouped"` draws one bar for each series at each point, from zero. A series keeps its place when a value is zero or missing. `totals` is off by default in this layout.
  - `layout="percent"` draws one full bar for each point and states values with their share, such as "6 (33%)". The axis runs from 0% to 100%, so `valueDomain` is ignored.

  The default is still `stacked`, and the arrow keys are the same in every layout. The root has the layout in `data-bar-layout`. If you type a complete `BarChartMessages` object, add `valueWithShare` and `valueWithoutShare`. `BarChartReadoutRow` gains `share`, and the context of `messages.summary` gains `layout`.

- b237c56: `GhostBoard` can collapse its columns. With `v-model:collapsedColumns` or `defaultCollapsedColumns`, every column gets a toggle after its heading, and a collapsed column renders only its heading, count and toggle. It stays a destination for Move to… and dragging, nothing expands by itself, and focus that would be on a hidden card goes to the toggle. `messages.columnToggle` and `messages.columnToggleContext` name the toggle. They are new required members of `BoardMessages`: the `messages` prop takes any part of it, but code that builds the whole object has to add them. Without either prop, the markup does not change. The opt-in `recipes/board.css` styles the toggle, makes a collapsed column as narrow as its heading, and shows a drop on its frame. A new `board/columns` example, also served by `get_examples`, collapses columns and changes their order with buttons in the column footer.
- ebaf293: `GhostBoard` has a `columnFooter` slot. It renders in a new `column-footer` part after the cards of every column, also an empty one, and outside the card list, so the list count stays the card count. Put a quick-add form or a load-more button there: the board creates nothing, keeps focus on footer controls through updates, and a card dropped over a footer goes to the end of that column. Without the slot, the markup does not change. A new `board/quick-add` example, also served by `get_examples`, adds cards from the footer and moves them with the app's own shortcut, and shows a refused add and move that leave the records and focus as they were.
- 3eb1d92: `GhostBreadcrumbLink` goes through the `resolveLink` of `GhostConfigProvider`, like `GhostLink`. It applies to a link with a plain `href` and no own `as`, also inside `GhostBreadcrumbEllipsis`; `as="a"` keeps one link native. An ancestor is never marked as the current page unless you set `aria-current` on it. Following a link in the ellipsis list now closes the list and returns focus to the ellipsis.
- 173eb5d: `GhostCalendarMonthSelect` and `GhostCalendarYearSelect` go in the calendar header in place of the heading, so a date many years back is two choices away. Both are native selects, follow `minValue`, `maxValue` and `locale`, and also work inside `GhostDatePickerCalendar`.
- 173eb5d: `GhostCalendar` has `selection-mode="multiple"` for several single dates, such as days off. Activating a day adds or removes it, and `v-model` holds a sorted `CalendarDate[]`. The slot and `useGhostCalendar` report an array in this mode only. `GhostCalendarSelectionMode` gains `'multiple'`, so an exhaustive `switch` or a `Record` over it needs the new case.
- 173eb5d: Add `GhostCarousel`, which shows one slide of a set at a time with buttons and native swiping. Slides out of view cannot take focus, the current one is kept by its value when the list changes, and optional autoplay has a pause button and stops as soon as someone uses the carousel.
- b237c56: `chartToSvg` and `chartToPng` turn a line, bar, combo or scatter chart into an SVG string or a PNG file, for a report or a message.

  - The picture is the chart as it looks now: size, theme and shown series, with an optional title and the legend above it.
  - The SVG needs nothing from the page: colors and text styles are written into it, and labels are escaped.
  - Both take the chart's template ref or its root element. An app that does not use them does not download them.
  - The line chart guide also shows how to write the same numbers as CSV.

- 5382555: `GhostLineChart` and `GhostBarChart` can hide series and can be linked.

  **Hide series.** With `interactiveLegend` the legend becomes a toolbar with a toggle button for each series. A hidden series leaves the drawing, the grid, the readout, the exact values table and the automatic range, and bar totals add up what is shown. The other series keep their colors, markers and patterns. Bind `v-model:hiddenSeries` to own the list of hidden keys, or start from `defaultHiddenSeries`. With every series hidden the plot shows `messages.allHidden`.

  **Link charts.** Charts emit `inspect` when the reader points at or moves to a value, and show the point named by `linkedPoint`. Pass the key from one to the other to compare two units without a second axis.

  A chart that uses none of these keeps its markup. If you type a complete `LineChartMessages` or `BarChartMessages` object, add `hiddenSummary` and `allHidden`. `LineChartReadoutRow` and `BarChartReadoutRow` gain `seriesIndex`, the position in the full series list.

- ebaf293: Add `GhostCitation`, an inline marker such as `[1]` that links to a source and previews its title, description and site on hover and keyboard focus. Every link is named after its source. Only `http:`, `https:`, relative and fragment addresses are linked; anything else, such as `javascript:`, renders as text.
- b8d75c2: `GhostCodeBlock` gets line numbers, wrapping and keyboard access to a limited height.

  - **Fixed:** a code block whose height is limited with CSS is now a named tab stop when its lines do not fit, so a keyboard user can reach the last one. `data-overflow` and `viewportOverflow` can therefore also be `vertical` or `both`. CSS for `[data-overflow='horizontal']` does not match when both directions overflow.
  - **New:** `GhostCodeLines` in the default slot shows line numbers from any `startLine`, and marks `highlightedLines` with a tint, a bar and the hidden word "Highlighted". Numbers are never copied. Its `line` slot takes highlighted tokens.
  - **New:** `wrap` breaks long lines instead of scrolling sideways. The root then has `data-wrap`.
  - `GhostCodeBlockMessages` has a new required member, `highlighted`. The `messages` prop takes any part of it, so templates do not change. Code that builds the whole object has to add it.

- ae6cb10: `GhostCombobox` (headless and themed) emits a type that follows `multiple`: `string[]` with it, `string | undefined` without it. `v-model` now binds to a `ref<string[]>` under strict templates. `modelValue` and `defaultValue` accept what they did, so a `ref<string | string[] | undefined>` and handlers that take the wide type keep compiling. The new type is `GhostComboboxModelValue<Multiple>`.

  - **Type break:** the headless `GhostCombobox` is now a generic component, so `InstanceType<typeof GhostCombobox>` from `@ghostvue/vue` no longer resolves. Type template refs with `GhostComboboxExposed`, and read props with `Parameters<typeof GhostCombobox>[0]`. `InstanceType` of the themed `GhostCombobox` still works.
  - In `h()`, pass a type argument to get the narrowed payload, for example `h(GhostCombobox<true>, { multiple: true, … })`.
  - A form reset no longer emits a `defaultValue` of the wrong shape, such as a string with `multiple`. That default never selected anything; a reset now emits the empty selection the form started with.

- 173eb5d: The themed `GhostComboboxInput` and `GhostComboboxTrigger` accept `size` (`sm`, `md` or `lg`, exported as `GhostComboboxSize`), so a combobox lines up with small and large buttons and inputs. Set it on both parts.

  An open themed combobox list is now at least as wide as its input and lines up with its start edge, instead of being centered at the width of its longest option. Pass `placement="bottom"` to `GhostComboboxContent` to center it again. The unstyled `GhostComboboxContent` keeps its placement and sets `--ghost-combobox-input-width` while open, for your own CSS.

  - **Type break:** `size` on the themed `GhostComboboxInput` no longer sets the native width in characters, so `:size="20"` is a type error. The themed input fills its container, so the native width had no visible effect.

- 78482ce: `GhostConfigProvider` takes `resolveLink`: a function that turns the `href` of every plain `GhostLink` below it into your router's link component, so in-app links no longer need `:as="RouterLink"` one by one. Links with their own `as`, and external, disabled, download and new-tab links keep the native anchor. Nothing changes without a provider.

  The `as` prop of `GhostLink` now defaults to `undefined` and renders `a` last, so code that reads the default from the component's props object sees `undefined`.

- 78482ce: `GhostConfigProvider` takes `messages`, so an application states its translated strings once for every chart, board, code block, combobox, command palette, copy button, date-time picker, diff, file upload, form error summary, gantt, password input, query builder, scheduler, select, slider, tags input and time picker. Strings merge one by one over nested providers, and a component's own `messages` still win.
- 0257f5d: New `GhostConfigProvider`: set the locale, the writing direction and the portal target once for a part of the application. `provideGhostConfig` does the same from a script, also for a whole application, and `useGhostConfig` reads the merged values.

  - `locale` reaches Calendar, Date picker, Number input, Gantt, Scheduler and both charts.
  - `portalTo` reaches every overlay, headless and themed, and the toast viewport.
  - `dir` is used for server markup and for overlays that teleport out of a right-to-left region. Arrow keys still follow the direction on screen.

  A component's own prop always wins, and nothing changes without a provider. The `locale` and `portalTo` props now default to `undefined` and apply `'en-US'` and `'body'` last, so code that reads those defaults from a component's props object sees `undefined`.

- ef56d32: Add `GhostCopyButton`, a button that copies one text and tells everyone whether it worked: `<GhostCopyButton :text="inviteLink">Copy invite link</GhostCopyButton>`. Screen readers announce the result while focus stays on the button, pressing again after a failure retries, and a slow older copy can't overwrite newer feedback. Pass a function as `text` for values that are expensive to build, and use `copySettled` to react to the result. The themed version takes the button's `variant`, `tone`, `size`, `block` and `iconOnly`, and draws a copy, check or cross mark for the current state.
- e818865: Data grid cells can hold buttons, links, selects, checkboxes and other controls. Set `controls: true` on a column, render the controls in `cell`, and bind the new `controlTabindex` from its context as the `tabindex` of each one. `Enter` or `F2` moves focus into the cell, `Escape` moves it back, and the grid stays one `Tab` stop. `useGhostDataGrid` returns `getControlTabindex` for custom markup. `controlTabindex` is a required member of `DataGridCellContext`, so a test that builds such a context by hand needs to add it.
- 3f9148d: `GhostDataGrid` and `useGhostDataGrid` take `editOnType`. With it, typing on an editable cell opens the editor with that character in place of the text, and `Delete` or `Backspace` opens an empty editor. `Enter` or `Tab` still proposes the edit and `Escape` still brings the value back. It is off by default. If your app uses single letters as shortcuts on the active row, skip `defaultPrevented` events before you turn it on.
- 173eb5d: Add `useGhostDataTableColumnLayout`, which lets people hide, show and reorder
  the columns of a `GhostDataTable`. It keeps a small JSON layout that the app can
  store, matches a saved layout to columns that were added or removed since, and
  returns the columns to pass to the renderer. A virtualized
  `GhostDataTablePreset` now measures its rows again when the columns it shows
  change.
- 173eb5d: Add `enableRangeSelection` to `GhostDataTablePreset`. `Shift`+click or `Shift+Space` on a row checkbox then gives every displayed row since the last toggled one the same state, in one update, and a polite live region says how many rows changed. Localize that text with the new `messages` prop, or for the whole application with `messages.dataTablePreset` on `GhostConfigProvider`.

  `toggleRowSelected` on `useGhostDataTable`, the root slot and the template ref, and `toggleSelected` on a slot row, take `{ range: true }` for the same result in your own composition.

- 173eb5d: `GhostDatePicker` has a `commit` slot function for preset buttons such as "Last 7 days". It applies the rules of the calendar, clears typed drafts and closes the dialog, or returns `false` and changes nothing. The themed dialog makes room for buttons above the calendar.
- 2a1d766: Themed date pickers, time pickers and tags inputs line up with the other controls:

  - `GhostDatePickerInput`, `GhostDatePickerTrigger`, `GhostTimePickerTrigger` and `GhostTagsInput` accept `size` (`sm`, `md` or `lg`), exported as `GhostDatePickerInputSize`, `GhostDatePickerTriggerSize`, `GhostTimePickerTriggerSize` and `GhostTagsInputSize`. Set it on both the input and the trigger of a picker.
  - `GhostDatePickerInput` accepts `block` to take the width that is left in its container. It never gets narrower than a date.
  - **Visual change:** a themed `GhostTagsInput` with one row of tags, or none, is now as tall as a `GhostInput`, 36px instead of 48px, and its text has the size of an input's text.
  - **Type break:** `size` on the themed `GhostDatePickerInput` no longer sets the native width in characters, so `:size="20"` is a type error. The theme sets the width, so the native width had no visible effect. The same goes for a number as `size` on the themed `GhostTagsInput`, whose text input fills the rest of its row.

  `data-elevation` and `data-material` now work on a themed `GhostCard`, as they do on a plain element. Before, the card's own background, border and shadow won. The noise of the `glass` and `grain` materials now follows rounded corners.

  A `data-size` attribute on `GhostTagsInput` is now set on its root instead of its text input.

- 173eb5d: Add `GhostDateTimePicker`, a date field and a time field that hold one value. The parts of `GhostDatePicker` and `GhostTimePicker` work inside it. With `time-zone` the value is a `ZonedDateTime`, without it a `CalendarDateTime`. When clocks go back, `GhostDateTimePickerOccurrence` asks which of the two times is meant, and when they go forward the picker explains that the time does not occur. It never picks one silently. `CalendarDateTime`, `parseDateTime` and `ZonedDateTime` are now exported as values from both packages, and `parseZonedDateTime` also from `@ghostvue/themes`.
- f244047: New entry point `@ghostvue/vue/devtools`: `connectGhostDevtools(app)` adds a "GhostVue" group to the state of a component in Vue DevTools, with its parts, theme tokens and warnings. It needs `@vue/devtools-api` 8 in the application, and a production build contains none of it. It is experimental in this release.
- 5b56be6: New function `onGhostDiagnostic` hands development warnings to your code, so a test can fail on them. Each one has its `code`, `level`, `message` and `url`. The console still shows every warning, and in production the function does nothing.

  The link in a console warning now opens the entry on the documentation site, such as `https://ghostvue.dev/warnings#ghost001`, not on GitHub. If a tool of yours looks for the GitHub address in the console text, change it. Match on the code, because the wording of a message can change.

- 7fde6f0: `GhostDiff` can mark changed words and show your content below a line.

  **Changed words.** Render the new `GhostDiffWords` in the `line` slot to mark the words that changed inside a line. The themed diff gives them a stronger tint and an underline.

  **Content below a line.** The new `belowLine` slot adds a row below a line, for example with Accept and Reject for one change, or with comments. Its `hunk` describes the change that ends with that line.

  `GhostDiffLine` gains `counterpart`, the text a changed line is compared with. If you build such objects yourself, for example in a test, add it. A diff that uses none of this renders as before.

- c6f3774: `GhostDrawerContent` gets the three focus props of `GhostDialogContent`. `initialFocus` returns the element to start at, `returnFocus` the element to go to on close, for example after the drawer deleted the row it was opened from, and `focusReady` holds focus back until late content is there. A drawer without them works as before.
- eb39272: Give the parts and themed versions of `beta` components the same `beta` label as the component they belong to: 202 manifests, for example `GhostSelectTrigger`, `GhostDialogContent`, `GhostToast` and the themed `GhostButton`. From now on a breaking change to one of them comes with migration notes, as for the component itself. Six parts stay `experimental` until an example shows them: `GhostCalendarCell`, `GhostContextMenuGroup`, `GhostMenubarGroup`, `GhostSegmentedControlIndicator`, `GhostSelectGroup` and `GhostSelectLabel`. Their manifests, like all others, also ship in `manifest.json` and through the MCP server. Descriptions that were still generated placeholders, such as those of the breadcrumb, command palette and scroll spy parts, are now written out.
- ebaf293: Write a labelled `GhostField` in one step: `label`, `description` and `error` are now props, and the new `control` slot prop connects the control without a `GhostFieldControl`. The `labelId` slot prop names a radio group, checkbox group or slider. The parts keep working as before.

  A stray `label`, `description` or `error` attribute on `GhostField` used to land on the root element. It now shows as text in the field.

- ebaf293: Add `GhostFieldset`, a native fieldset with a legend, a hint and a group error that are linked for you. Inside `GhostForm`, `name` shows an issue on an object path, such as `path: ['billing']`, which had nowhere to appear before.
- 4bb724e: `GhostFileUpload` has `addFiles(files)` in its slot and on its template ref. It adds pasted files, a folder or photos through the same checks and announcement as the file picker. The guide shows an example for each, and one for previews that free their memory.
- 173eb5d: Add `GhostFloatingActionBar`, a bar of actions for a selection that stays in view while a card grid, file list or board scrolls: `<GhostFloatingActionBar :open="selected.length > 0" label="File actions">`. It announces itself without moving focus, never covers the item that has focus, and returns focus to your list when the selection ends, also after a confirmation dialog or a menu action. For a table, keep using the `#bulkActions` slot of `GhostDataTablePreset`.
- 173eb5d: Add `GhostFormErrorSummary`, which lists every error of a `GhostForm` after a failed submit, takes focus, and links each entry to its field. A form without a summary still focuses its first invalid control.
- d92db7b: `GhostForm` and `useGhostForm` add `validateFields(paths, options?)` to check a wizard step in one schema pass. It resolves with `valid`, `invalid` (with the step's issues) or `superseded`, which never means valid. An edit, a blur or `validateField()` during the check makes it wait for that newer check instead of answering for old values, and `{ focusInvalid: true }` moves the focus to the first invalid control of the step only. It is on the composable, the default slot and the template ref, with the new types `GhostFormValidateFieldsResult` and `GhostFormValidateFieldsOptions`. Nothing existing changes.
- e86bcf9: `schema` is optional on `GhostForm` and `useGhostForm`. A form without one hands over its `values` as `output`, with their type, and lets the browser apply its own rules such as `required`. `novalidate` now defaults to `true` only with a schema.
- 27df64d: `GhostGantt` shows all four dependency types: `finish-to-start`, `start-to-start`, `finish-to-finish` and `start-to-finish`. The text of each row and the connector name the same two edges. The new `lagDays` on a dependency adds "2 days lag" or "1 day lead" to the text; the chart never checks or moves a date by it.

  `GanttDependencyType` grows from one member to four, so a `switch` or `Record` that must cover every member no longer compiles until you add the others. If you replace the `dependencyBefore` or `dependencyAfter` message, read `dependency.type` before you supply other types. A dependency with an unknown `type` was described as finish-to-start; now it is left out, with a warning in development. Connectors have a `data-type` attribute, and the Gantt recipe draws each type.

- 303d1b6: `GhostGantt` gains three optional props. `portalTo` opens the Edit dates dialog and its calendars in an element you choose, so they keep a nested theme. `defaultSelected` turns on row selection without `v-model:selected`, and the chart keeps it. `taskAttrs`, with the new type `GanttTaskAttrs`, puts a `class` and `data-*` attributes on a task's row for your CSS. Without them, nothing changes.
- 27df64d: `GhostGantt` can show weeks, months and quarters. Set the new `timeScale` prop (type `GanttTimeScale`) from your own control; the default stays `day`. The bar of the focused row, or the date in the middle, keeps its place when the scale changes. Bars can be dragged by days and weeks; in the month and quarter scales, use Edit dates.

  The root now has a `data-time-scale` attribute, and `messages.quarter` sets the quarter labels. It is a new required member of `GanttMessages`: the `messages` prop takes any part of it, but code that builds the whole object has to add it. The Gantt recipe has a day width for each scale. If you set `--ghost-gantt-day-width`, your width applies at every scale.

- 27df64d: `GhostGantt` shows non-working days, progress and baseline dates.

  - `isNonWorkingDay` answers for one date. The chart shades those days in the day and week scales and counts the working days of each span. Dragging and Edit dates still accept every date.
  - `progress` (0 to 100) and `baseline` on a task are drawn with its bar.
  - The row's description starts with the three as text, such as "3 working days. 40% complete. Baseline June 3 to June 4, 2 days." The new `taskDetails` message (context type `GanttTaskDetailsContext`) replaces it.

  The chart now reads `progress` and `baseline` from your task records. If a record already has a field with one of these names, the chart starts to show it: a `progress` of 0.4 reads as "0% complete". A type that extends `GanttTask` with another type for one of them no longer compiles. Rename your field, or map your records before you pass them.

- 173eb5d: `GhostBulletChart` shows one amount against a target, whole or in parts. It is a bullet chart with one segment and a stacked meter with several.

  - One bar with a mark for the target and up to three shaded ranges behind it. A table below has every number and the difference in words, such as "13 remaining" or "3 over".
  - A missing part is "No data" and marks the total incomplete. It is never drawn or counted as 0.
  - Pass a capacity as `target`. `max` only ends the scale, and the same `max` makes several charts comparable.
  - `details="hidden"` keeps the table for assistive technology when your app shows the numbers itself.

- 173eb5d: New component: `GhostColorPicker` is a form field for one color. People pick a named swatch, move sliders or a color area, or type a hex value, and your app always gets the same lowercase hex text. It works fully with the keyboard, submits and resets like a `GhostSelect`, can add an opacity slider with `alpha`, and can stay visible without a trigger.
- ebaf293: New component: `GhostColorSwatch`, a small chip that shows one color. It takes a CSS color or a custom property name, so it can follow the theme. With an `aria-label` it is announced as a named image. Without one it is hidden from screen readers, for use beside visible text. The themed swatch comes in three sizes and shows a checkerboard behind transparent colors.
- b237c56: `GhostComboChart` draws bars and lines over the same row of points, such as sales and their plan.

  - With `line-axis` the lines get their own axis for another unit. Both axes include 0, and both zeros are at the same height.
  - Bars and then lines are one grid with one Tab stop, one readout and one table. Totals add up the bars only.
  - `formatValue` of each axis puts the unit in every name, readout and table cell.
  - `kind`, `'bar'` or `'line'`, narrows the series in events, callbacks and slots.
  - For two units, the guide recommends two linked charts first.

- ebaf293: New component: `GhostEditable` shows a short text, such as a page title, that turns into a text field in place. `Enter` or leaving the field saves, `Escape` restores the text, and focus returns to where it was. With `commitOn="action"` it waits for Save and Cancel buttons instead. `validate` can refuse a draft, and `cancel` reports a draft that was lost, for example because the value changed elsewhere. It fits inside a heading and submits in native forms.
- b237c56: `GhostHeatmap` shows a number for each pair of two things, such as weekday and hour, as a table of shaded cells.

  - It is a real table with one Tab stop. The arrow keys go to every cell, and each one says its row, its column and its number.
  - Two to five levels with round ends cover the numbers, and the legend says what each one stands for. `valueDomain` fixes the range, and `thresholds` sets your own levels.
  - A value that nobody measured has a dashed border and says "No data". It never looks like a 0.
  - `showValues` off is for many small cells: a line above the grid shows the number of the inspected one.
  - It takes the `points` and `series` of the other charts. The colors are the heatmap shades of `@ghostvue/themes`.

- 173eb5d: New component: `GhostMention` offers suggestions while someone writes in a text field, such as people after `@`, topics after `#` or commands after `/`. Choosing one replaces only the trigger text at the caret, and one undo restores it. `Enter` does not send a chat message while a suggestion is highlighted, and results that arrive late cannot be chosen by key. The field is a `GhostTextarea`, a `GhostInput` or your own component.
- 173eb5d: `GhostPieChart` draws one whole split into a few parts, as a donut or a full pie, next to a table that names every part with its value and share.

  - The table is always there. It is the legend, the exact values and the accessible version, and there is nothing to hover or focus.
  - The total is in the middle of a donut. The `center` slot replaces it.
  - A missing part is "No data" and marks the total incomplete. Shares never read "0%" for a part that is above 0.
  - For more than about six parts, or parts of similar size, use `GhostBarChart` in rows.

- ebaf293: New component: `GhostRating` collects a score on a scale of up to ten steps, or shows one, including an average such as 3.5. Each step is a native radio, so arrow keys, forms, `required` and reset work as in a radio group. `clearable` lets people take a score back, and `readonly` turns the control into one named image that still submits. The themed rating draws stars in three sizes, and the `item` slot takes your own mark.
- b237c56: `GhostScatterChart` places every record by two of its numbers, to show a pattern and the records that break it. With `size-label` a third number sets the area of the mark, which makes it a bubble chart.

  - Left and Right follow the x axis within a group. Up and Down go to the nearest x in another group, and back to the same point.
  - The readout says how many more points are at the same place, and the arrow keys and the table reach each of them.
  - `activate` hands back your own record, with its type.
  - The axes fit the points and need not include 0. `x-domain` and `y-domain` fix them.
  - Up to 500 points in up to 8 groups.

- 173eb5d: `GhostSparkline` draws a trend at the size of a word, for a tile, a table cell or a sentence.

  - It takes a plain list of numbers. `null` is a missing value: a gap in the line, never a 0.
  - Its accessible name is a text summary of the first, last, lowest and highest value, and of how many are missing. Change the words with `messages.summary`.
  - It is not a Tab stop and has no hover. CSS sets its size, and it takes the text color around it.
  - Pass the same `valueDomain` to several sparklines to compare them.

- 3f0da77: New component: `GhostTag`, a short label with an optional remove button, for applied filters, selected recipients and assigned topics. The button is named after the tag's text, and Enter, Space, Delete and Backspace each ask for one removal, however long the key is held. `GhostTagGroup` puts the tags in a named list and moves keyboard focus to the next tag when the focused one is removed. The themed tag takes the variants and tones of `GhostBadge`.
- ebaf293: New component: `GhostTransfer` assigns items by moving them between two visible lists, such as available and granted permissions. People mark items with the keys of `GhostListbox` and move them with `Enter` or the Add and Remove buttons. Focus stays in place, a screen reader hears the result, and a filter never moves items it hides. The target values work with `v-model`, native forms and `fieldset disabled`.
- 173eb5d: New component: `GhostTreeSelect` is a form field for one choice from a hierarchy, such as a category, a folder or a team. The closed field looks and submits like a `GhostSelect`. The open one has a search field and a tree. A search finds items in closed branches and then puts the tree back as it was. Branches can load their children when they are opened, results can come from a server, and `leaf-only` limits the choice to items without children.
- e0c4cd8: `GhostTooltip` and `GhostHoverCard` take `disabled`. It turns off the tooltip or card and leaves its triggers alone, so buttons still click and links still navigate: `<GhostTooltip :disabled="!collapsed">` for a navigation rail that shows its labels when open. Turning it on closes an open one at once, and focus inside a hover card goes back to its trigger.
- ebaf293: Add `GhostInputGroup` and `GhostInputGroupText`, which put a prefix, a unit or a button in the same frame as a text input. The input's description lists the texts before the hint and the error, and pressing a text focuses the input. `GhostInput` is unchanged.
- 59254d5: Add `lazy` to `GhostTabsContent`, `GhostCollapsibleContent` and `GhostAccordionContent`: `<GhostTabsContent value="usage" lazy>`. The panel's content is created when the panel is first selected or opened and kept after that, so a dashboard with a chart on each tab builds only the charts that are looked at. The panel element is always rendered. Without `lazy` nothing changes. The Tabs guide has two new examples: tabs that open and close, and tabs in the address.
- 5382555: `GhostLineChart` can fill the area between each line and zero with the new `area` prop, and draw steps that hold each value until the next point with `curve="step"`. A missing value leaves the fill empty from top to bottom. Areas of several series overlap and do not add up. Markers, dashes, cells, names, keys and the exact values table are unchanged, and so are charts that use neither prop. `area` draws no fill when a fixed `yDomain` leaves zero out, and development builds warn (GHOST120). The filled shapes have `data-part="area"` and `data-series-index` for styling.
- 5382555: `GhostLineChart` can draw a horizontal band between two y values with `referenceBands`, such as a normal range, and a vertical line at a point with `referencePoints`, such as an incident: `:reference-bands="[{ from: 100, to: 250, label: 'Normal' }]"` and `:reference-points="[{ pointKey: 'week-5', label: 'Outage' }]"`. They follow the rules of `referenceLines`: behind the series, not in the legend, the keyboard path or the table body, and stated once in the summary and once in the table caption. The automatic y axis covers every band, and a fixed `yDomain` cuts a band to the part inside it. Entries that cannot be used are dropped with a warning (GHOST121).

  `LineChartMessages` has two new members, `referenceBandSummary` and `referencePointSummary`. An app that types a complete `LineChartMessages` object has to add them; a partial `messages` object needs no change. New parts for styling: `reference-band`, `reference-band-label`, `reference-point`, `reference-point-label`, `caption-reference-bands` and `caption-reference-points`. New types: `LineChartReferenceBand`, `LineChartReferenceBandText`, `LineChartReferencePoint` and `LineChartReferencePointText`.

- 5c1f18b: `GhostLineChart` can space points by date or any other number with the new optional `pointPosition` prop: `:point-position="(point) => Date.parse(point.date)"`. Use it for measurements at irregular dates, such as one count per release. Only the drawing changes: keys, labels, order, arrow keys, readout and the exact values table stay the same, and ticks are still the points' own labels. The numbers must be finite and grow from each point to the next. If they do not, the points are evenly spaced, as without the prop, and development builds warn (GHOST119).
- ebaf293: Select and combobox lists now fade out when they close, like popovers and menus. The value, form data, focus and ARIA still change right away. A combobox list keeps the options it showed while it fades, so it no longer changes length when a choice changes the query. A test that expects a list to be hidden right after it closes must wait for it. Without exit motion in your CSS nothing changes.
- 20292f6: Dropdown menus, context menus, menubars and submenus now fade out when they close, like popovers. Focus, events and ARIA still change right away, and a closing menu can no longer be clicked. Moving to the next menu in a menubar, or to a sibling submenu, swaps them without a fade. A test that expects a menu to be gone right after it closes must wait for it. Without exit motion in your CSS nothing changes.
- b237c56: `GhostBreadcrumb`, `GhostDatePicker`, `GhostNavigationShell`, `GhostNumberInput`, `GhostPagination` and `GhostStepper` take `messages` for their built-in names and texts, and `GhostConfigProvider` has a key for each of them. Their single-string props, such as `next-label`, still work and win over the same message. A date picker error that is already on screen now follows a new language.
- ebaf293: Add `GhostMeter` and `useGhostMeter` for a measurement inside a known range, such as storage used or a battery level: `<GhostMeter :value="47" :max="50" :low="35" :high="45" :optimum="0" aria-labelledby="storage" />`. `low`, `high` and `optimum` work as on the native `<meter>` and pick the color of the themed bar. `valueText` can be a function, so the announced text can say the real number and the level. A value that can't be measured shows an empty track instead of a wrong `0`. Use `GhostProgress` for tasks that finish.
- b237c56: Add `GhostNavigationMenu`, a row of site links in which some items open a panel with more links. Panels open on hover, click and with the keyboard, the pointer can cross other items on its way to a panel, and links stay links for screen readers. With `orientation="vertical"` it fits a drawer on narrow screens.
- 3eb1d92: `GhostNavigationShell` takes `defaultOpen`, the initial state of its drawer when `open` is omitted. It opens after the shell mounts in the narrow layout and does nothing in the wide one.
- ebaf293: Improve `GhostNumberInput`:

  - Set `out-of-range="keep"` to keep a typed number beyond `min` or `max`, so that your form can explain it. The default still commits the nearest bound.
  - Use the `decrement` and `increment` slots for your own icons in the buttons.
  - Holding a button repeats the step.
  - A step no longer moves a value the wrong way. With `max` at 100 and a value of 150, Increase gave 100; now it does nothing, and Decrease gives 100.

- 3eb1d92: `GhostPagination` can show your own icons and can be made of links. The `first`, `previous`, `next` and `last` slots replace the arrow glyphs and keep the accessible names. `getPageHref` takes a page number and returns its address: every control is then a link that opens in a new tab, can be shared and works with Back. Links go through the `resolveLink` of `GhostConfigProvider` where one is set, emit no `update:modelValue`, and mark only the current page. Without these the pager renders the same buttons as before. If your own CSS selects `button` inside the pager, add `a` when you use links.
- ebaf293: Add `GhostPasswordInput`, a password field with a button that shows and hides the text. The value and the caret stay in place, and the text is hidden again before the form's own `submit` listeners run. `useGhostPasswordInput` gives the same behavior for your own markup.
- ebaf293: Add `GhostPinInput`, a field for a sign-in code or PIN that is one native input drawn as a row of cells. Pasting `123-456` and phone autofill fill the whole code, and `complete` fires once when the person fills it. `useGhostPinInput` gives the same behavior for your own markup.
- 1acd766: Added a ring shape for `GhostProgress`. Import `@ghostvue/themes/recipes/progress-ring.css` and set `data-shape="ring"`. `GhostProgress` also has a default slot for text inside such a shape, with `percent`, `value` and `max`, and sets `--ghost-progress-value` on its root for shapes you draw yourself.
- ebaf293: Add `GhostPromptComposer`, `GhostPromptComposerInput`, `GhostPromptComposerSubmit` and `GhostPromptComposerStop`, a chat input that owns one draft of text and files. It sends each draft once, keeps the next draft while a reply is on its way, and shows Stop as a button of its own. Files can be chosen, dropped or pasted, and the existing file upload parts work inside it. The `prompt-composer/mentions` example, also served by `get_examples`, suggests documents and commands while someone writes.
- ea644e4: Query builder choice fields accept choices the app loads later. Set `partialOptions: true` on a choice field and `options` may start empty: any non-empty id applies, restores and saves, and its label appears once the app adds the option. Use it with a `GhostCombobox` in the `value` slot to search a long list of people or projects. The server that runs the filter has to check the ids.
- ea644e4: Query builder conditions can test a list on a record, such as the labels of an issue. Add `includesAny`, `includesAll` or `includesNone` to the `operators` of a choice field, and the builder offers "includes any of", "includes all of" and "includes none of" with a multiple select. `matchQueryExpression` compares them with an array of strings. Schemas that do not list these operators are unchanged.
- ea644e4: Query builder date fields accept relative dates such as "this week" or "the last 7 days". Add `during` to the `operators` of a date field, and choose the periods with `periods`. The filter stores the period, and the new `resolveQueryPeriod` gives its dates for the day you call today. `matchQueryExpression` needs the new `resolvePeriod` option to match such a rule. Schemas that do not list `during` are unchanged.
- 1140a35: New package `@ghostvue/core`: the rules behind GhostVue components as plain functions, without Vue. Each part has its own import: `query`, `table`, `board`, `scheduler`, `gantt`, `diff` and `chart`. With `@ghostvue/core/query`, an API route can check a `GhostQueryBuilder` filter with `validateQueryExpression` and filter records with `matchQueryExpression`, and give the same answer as the screen. `@ghostvue/vue` now depends on this package and still exports everything it did.
- ebaf293: Add `GhostReasoning`, a disclosure for the short progress summaries an assistant shows while it works. It is open while they stream in, closes when the work is complete, and leaves the open state alone once the reader has opened or closed it. It never hides content that has keyboard focus. `useGhostReasoning` gives custom markup the same rules.
- 173eb5d: `GhostScheduler` gains three optional additions. `shadedIntervals` draws labeled spans behind the events, such as closed hours, lunch or holidays (part `shaded-interval`), and lists them as text after the zone label (part `shaded-list`), visible with the agenda and visually hidden with the timeline. They are display only, so events can still be moved there. New `SchedulerMessages` members: `shadedIntervals` and `shadedInterval`. The exposed `scrollToTime(instant)` puts an instant at the top of the timeline, or its day at the top of the agenda, without scrolling the page or moving focus; an app that implements `SchedulerExposed` itself, for example in a test double, needs the new method. `defaultSelectedEvents` turns selection on without binding `selectedEvents`. A new development warning, GHOST111, reports a shaded interval that does not end after its start. Without the new props, markup does not change. The scheduler recipe draws shaded times as a hatch, in forced colors too.
- 2864a4d: `GhostScheduler` gains the optional `resizable` prop: `true`, or a function that says which editable events can change their length. An allowed event gets an end edge to drag on the timeline (part `end-edge`) and a Duration in minutes field in the editor (`data-scheduler-part="duration-field"`), and its request can change `proposed.end`, so save `proposed.end` when you turn it on. Lengths are elapsed time, so an end dragged across a clock change follows it. A row with an edge carries `data-resizable`, and a row whose end is dragged carries `data-gesture="resize"` beside `data-state="previewing"`; both join the protected `data-*` names that `eventAttrs` cannot set. New `SchedulerMessages` members: `fieldDuration`, `durationUnreadable`, `resized` (announced after an accepted request that kept the start) and `resizeCanceled`. Two English defaults change because they named only a move: `requestFailed` now reads "Workshop was not changed. Try again." and `reviewDraft` "Review your changes and save again." Applications that set their own texts are not affected. Without `resizable`, markup and requests do not change. The scheduler recipe styles the end edge, hides it in blocks shorter than 48 pixels, and draws it in forced colors.
- b237c56: `GhostScheduler` gains `startCreate`. With it, people can draw a time span on an empty part of the timeline, with a mouse, a pen or a touch hold, and the app is called once with the snapped `SchedulerInterval` to open its own form. The scheduler still creates nothing. Drawing needs a pointer, so an app that passes `startCreate` must also have a control, such as a New appointment button, that opens the same form. The span is shown while it is drawn as a new part, `draft-interval`, which the scheduler recipe draws with a dashed outline, in forced colors too. Without the new prop, markup and behavior do not change.
- e378f1d: `GhostSlider` and `useGhostSlider` gain keys, value text and an event for finished changes.

  - **Keys (behavior change):** all four arrow keys work in both orientations. `ArrowUp` and `ArrowDown` now move a focused horizontal slider, where they used to scroll the page, and `ArrowLeft` and `ArrowRight` move a vertical one, swapped in right-to-left. The channel sliders of `GhostColorPicker` get all four too.
  - **`formatValue`:** a function from a value to its text. Each thumb reads out the result for its own value, so a price range says "$80" and "$240". The model and the submitted values stay numbers.
  - **`commit`:** sent once when the person finishes a change, on release of the pointer or the key, with the value the slider shows then. `useGhostSlider` takes `onCommit`, and its thumb bindings now also contain `onKeyup` and `onBlur`.

- 173eb5d: Add `GhostSplitter`, `GhostSplitterPanel` and `GhostSplitterHandle`: two panels, side by side or stacked, with a line between them that resizes with a drag or the arrow keys. The primary panel's size is a percent, its limits can be pixels, and it can collapse and come back to its last size.
- 9b2fb62: Vite apps can auto-import themed components with only the CSS they need. `GhostVueThemesResolver()` from `@ghostvue/themes/resolver` works with `unplugin-vue-components`: a `<GhostDatePicker>` in a template also loads the dialog and calendar styles it is built from, in the right order. A page with one badge then ships about 7 kB of compressed CSS instead of 52 kB. `ghostVueImports` from `@ghostvue/vue/resolver` does the same for composables with `unplugin-auto-import`.

  If you import `@ghostvue/themes/base.css` and single recipes, a component no longer changes its look when lazy pages load those files in another order.

- 173eb5d: `virtualization` now works fully on the themed `GhostDataTablePreset`. The theme styles the virtualized table like any other, sizes fixed rows to `rowHeight`, and keeps a `stickyHeader` inside the viewport without covering a focused row. The preset's template ref exposes `scrollToRow`, `scrollToOffset`, `getScrollOffset` and `invalidateTabbableCache`, as the headless one does.

  If your app styled the themed preset's viewport and rows itself, your rules still win, and most of them can go.

  `GhostDataTablePreset` and `GhostDataTableTable` put `data-column-id` on each data column's header cell, so a column's width can follow it when columns are hidden or moved.

- 173eb5d: Add `GhostTimePicker`, a field to type a time of day or pick it from a list. It reads times the way people write them, such as `230p` or `14:30`, in 12-hour and 24-hour locales, and asks for AM or PM instead of guessing. Bounds can run through midnight, `step` and `isTimeDisabled` limit the times, and the form entry is always `HH:mm`. `Time` and `parseTime` are now exported as values from both packages.
- 782805f: Toasts now fade out when they are dismissed, back toward the edge they came from. The dismissal is still complete at once: `toasts`, `onDismiss`, focus and the next waiting toast do not wait for the fade. A themed toast stays in the document for about 120 ms after that, so a test that expects it to be gone right away must wait. Toasts have a new `data-state` of `open` or `closed`. A headless toast fades out if your CSS gives `[data-state='closed']` a transition or an animation. With reduced motion a toast is removed at once, as before.
- ebaf293: The themed `GhostToastViewport` takes a `placement`, so the stack can sit in any corner or centered at the top or bottom. The default stays the bottom-end corner. Both viewports take `portalTo`, which mounts the visible toasts in another element, such as a nested theme. The two hidden announcers stay in `<body>`.
- ebaf293: `toast()` accepts `type: 'success'` and `type: 'warning'`. The themed toast picks the matching color, so you no longer need a `toast` slot for it. Both dismiss themselves like a default toast. An explicit `tone` still wins. The solid `accent` and `danger` toasts now show their gradient inside `.ghost-theme` too. Code that handles every `GhostToastType` sees two new values.
- 782805f: `GhostToastProvider` takes `swipe-to-dismiss`. With it on, a sideways swipe with a finger or a pen dismisses a toast, and the countdown waits while the toast is moved. It is off by default. `pauseReasons` can now contain `'swipe'`, so code that handles every reason sees a new value.
- ebaf293: A toast with an action can now dismiss itself: pass `duration` with the action, for example 10 seconds for an Undo. Without one it still stays on screen, and it never takes a time from `GhostToastProvider` or `useGhostToast()`. If you already pass a `duration` with an action, that toast stayed until now and logged `GHOST007`; it now times out. Error toasts still stay until dismissed.
- e378f1d: `GhostToggleGroup`, `GhostSegmentedControl` and `GhostAccordion` (headless and themed) emit a type that follows their props, so `v-model` binds to an ordinary ref under strict templates.

  - `GhostToggleGroup`: one value or `undefined` for `single`, an array for `multiple`. `GhostAccordion`: `string | undefined` or `string[]`. `GhostSegmentedControl`: `undefined` only with `deselectable`.
  - A toggle group or segmented control bound to a union such as `'list' | 'grid'` emits that union.
  - Wide refs and handlers keep compiling. The new types are `GhostToggleGroupModelValue`, `GhostSegmentedControlModelValue` and `GhostAccordionModelValue`.
  - **Type break:** the headless components are now generic, so `InstanceType<typeof GhostToggleGroup>` from `@ghostvue/vue` no longer resolves, and the same goes for the other two. Type template refs with `GhostToggleGroupExposed`, `GhostSegmentedControlExposed` and `GhostAccordionExposed`. `InstanceType` of the themed components still works.

- ebaf293: Add `GhostToolCall`, one tool call of an assistant with its name, status, input and result. While the app asks for approval it shows Approve and Reject, opens the input, and emits one `decide` event for that call, also after a double click or a held key. Payloads render as text with invisible characters written out. Your server must still check every approval.
- b237c56: Add `GhostTour`, which introduces an interface in a few steps next to the parts they describe. A step whose target is missing is shown in the middle of the screen and moves to the target when it appears, so a tour can go across pages. New steps are announced, and focus ends on something that can be used.
- 173eb5d: `GhostTree`, `GhostCalendar` and `GhostDatePicker` emit a `v-model` type that follows the mode. `<GhostTree v-model="paths" selection-mode="multiple">` now binds to a `ref<string[]>`, and a range calendar to `{ start, end }`. The new types `GhostTreeModelValue`, `GhostCalendarModelValue` and `GhostDatePickerModelValue` name what is emitted. A ref with the wide type still works. A ref that does not fit the mode, or that cannot hold the `null` a cleared date picker emits, is now a type error.

  The three headless components are generic, so `InstanceType<typeof GhostTree>` no longer resolves for them. Type a template ref with `GhostTreeExposed` or `GhostCalendarExposed` instead. The date picker exposes no members. The themed components keep `InstanceType`.

- b237c56: `GhostTree` can show checkbox rows. Set `checkable` with `selection-mode="multiple"`, and `indeterminate` on a `GhostTreeItem` that is partly checked. Items then have `aria-checked` with `true`, `false` or `mixed` in place of `aria-selected`, and triggers get `data-checked` for the box, which the theme draws. The application decides what a check on a parent covers; the `tree/checkboxes` example has a `cascade` to copy.
- 173eb5d: `GhostTree` keeps focus on a row that your application reorders or moves to another branch, as long as its `value` stays the same and it moves in one update. Before, focus could fall to the page or to a neighbor. If the row lands in a closed branch, focus goes to the closest visible ancestor. Focus outside the tree is not touched, and nothing is emitted.
- b237c56: More parts check the props of the element or component you pass to `as`, headless and themed, when `vueCompilerOptions.strictTemplates` is on. `<GhostDropdownMenuItem :as="RouterLink" to="/billing">` and `<GhostCard as="a" href="/runbook">` type-check without `v-bind`, and a missing or wrong prop of the target is a compile-time error.

  New in this release: the items, checkbox items and radio items of the dropdown menu, context menu and menubar; tab triggers, toggle group items and segmented control items; select, combobox, command palette and listbox options; the select, combobox, tree select, color picker and command palette triggers; the combobox and command palette inputs; the calendar's previous and next buttons; `GhostTreeTrigger`, `GhostScrollSpyLink` and `GhostCard`.

  Nothing changes at runtime. Three things can show up as new type errors:

  - An attribute that the target does not have is rejected, such as `type` on an item with `as="a"`.
  - The headless versions of these components are now generic. For them, replace `InstanceType<typeof GhostTabsTrigger>` with `GhostTabsTriggerExposed` for a template ref, or with `Parameters<typeof GhostTabsTrigger>[0]` for the props. From `@ghostvue/themes`, the same applies to `GhostSelectOption`, `GhostComboboxOption`, `GhostCommandPaletteInput`, `GhostCommandPaletteItem` and `GhostCommandPaletteTrigger`, whose exposed types are in `@ghostvue/vue`. The previous and next buttons of the calendar use `GhostCalendarPartExposed`. The other themed versions are not affected.
  - The themed `GhostCard` no longer lists `effects`, which it always ignored. Use `interactive="spotlight"`.

  A headless part used as the target of another part keeps its required props checked, for example a `GhostToggleGroupItem` without `value` inside a `GhostTooltipTrigger`.

- bfc33b9: The lowest supported Vue version is now 3.5.30. The range was `^3.5.0`, but older 3.5 releases log warnings, report type errors, and can fail to unmount a dialog that the server rendered open. Update Vue together with GhostVue, for example `npm install vue@^3.5.30` or `pnpm add vue@^3.5.30`. A Nuxt app gets Vue from Nuxt: Nuxt 4.6.0 and newer already bring a supported version. [Upgrade to 0.9.0](https://ghostvue.dev/upgrade-to-0-9) lists every change that needs work in an app.
- e305401: New entry point `@ghostvue/vue/xray`: an inspector for development. `startGhostXray()` outlines and names the parts of every GhostVue component on the page, also in dialogs, menus and shadow roots. A panel shows the states, theme tokens and warnings of the part under the pointer or with focus. Alt+Shift+G turns it on and off. The API is experimental in this release.

  Nothing starts by itself, and a production build contains none of it.

### Patch Changes

- cf716aa: Arrow keys, `Home` and `End` in `GhostAccordion` now skip items that your app hides, for example with `v-show`. Before, focus stayed on the header in front of a hidden item. `focus()` on the accordion skips hidden items too.
- 94394b4: Avatar initials now skip punctuation inside a word, so "(John) Smith" gives "JS" instead of "(S" and "O'Brien" gives "OB". Flags, joined emoji, skin tones and accents stay whole. The initials are uppercased the same way everywhere, so a server and a browser with different languages no longer disagree. This applies to `GhostAvatar`, `useGhostAvatar` and `deriveGhostAvatarInitials`.
- 5970d35: Two new examples, also served by `get_examples`. `board/limits` adds a card limit, a move shortcut and moving several cards around `GhostBoard`. `gantt/undo` adds undo and redo around `GhostGantt`. No API changes.
- 8f8a7af: Keep both classes when you pass a `class` to a breadcrumb part. `GhostBreadcrumb`, its list, items, separators and current page lost their own `ghost-breadcrumb-*` class and with it their theme styles, and `GhostBreadcrumbLink` ignored yours.
- ea46d7a: Two calendar and date picker fixes:

  - Dates are named by the days the calendar shows. In a locale with a calendar of its own, such as `fa-IR` or a `-u-ca-hebrew` tag, the month heading, day names and date picker trigger used that calendar's month and day beside a Gregorian grid. They now use Gregorian names. Locales that only count years differently, such as `th-TH`, keep their own year.
  - The themed date picker shows all seven days of the week on narrow touch screens. At 320px the last columns were cut off and had to be scrolled to. Days keep their 44px touch target. A themed calendar in a space narrower than a month now narrows its columns instead of overflowing.

- 173eb5d: `GhostCalendar` emits `CalendarDate` for both ends of a range, also when the bound range holds a `CalendarDateTime`. A `GhostCalendarGrid` without a heading, `aria-label` or `aria-labelledby` takes the visible month, such as "June 2024", as its name. An uncontrolled `GhostDatePicker` whose `defaultValue` has the shape of the other mode resets to empty instead of emitting that value.
- f2e772f: Two chart fixes for phones and large text:

  - `GhostLineChart`: a first or last point without a value no longer reaches past the plot, which could make a narrow page scroll sideways.
  - `GhostLineChart` and `GhostBarChart`: a short chart with a fixed domain always has two ticks. When its height leaves no room for two regular ones, an end of the domain is a tick too. It could show one tick, or none.

- b237c56: The line, bar and combo charts warn once in development when they get more values than they are made for: 8 series of 260 points for lines, and 8 of 60 for bars. They still draw every value. The guides state the element count, the render time and the time of a key press at half the supported size, at it and at double.
- 94394b4: Two chart fixes, in `GhostLineChart` and `GhostBarChart`:

  - Axis labels no longer overlap when a reader enlarges the browser's text. The room for ticks, axis titles, direct labels and the readout now follows the font size of the tick labels. A chart whose tick labels are larger than 12 pixels at the default text size gets larger axis areas; charts with 12-pixel labels look the same. The `--ghost-line-chart-*` and `--ghost-bar-chart-*` lengths also accept `rem`. A length you set is used as written, so change it from `px` to `rem` to make it follow the text size.
  - A chart without a `dir` prop now flips at once when the page's `dir` attribute changes. It used to wait for the next resize.

- f440346: Fix two keyboard paths. In a `GhostSelect` whose options were all replaced while it was open, the first arrow key now lands on the first option instead of skipping it. `GhostComboboxInput` and `GhostCommandPaletteInput` leave Shift+Home and Shift+End to the browser, so typed text can be selected.
- f440346: Stop `GhostSelect` and `GhostCombobox` from remembering the label of every option that was ever listed. A long remote search kept them all in memory. The labels of selected options and of `defaultValue` still survive any number of searches, and the last 100 other removed labels are kept.
- 173eb5d: New examples for the MCP server and the docs: a combobox that creates options and has a clear button (`combobox/create-option`), chosen people as removable tags (`combobox/removable-choices`), a capped list over 2,000 records (`combobox/capped-list`), a select with a "none" option and a clear button (`select/optional-choice`), and a command palette with nested pages (`command-palette/nested-pages`). The large command palette example now caps two groups and puts their counts in the group labels.
- 16505d0: Stop `GhostCombobox` and `GhostCommandPalette` from choosing an option that is no longer on the page. An app that replaced its options right after they first rendered, for example from local storage in `onMounted`, kept the old ones in the list: they were counted and Enter could choose them. `GhostSelect` had the same leftover entry, without a visible effect.
- f440346: Keep `aria-controls` pointing at the list when `GhostSelectContent` or `GhostComboboxContent` with its own `id` is re-created while it is open.
- c8b9b2c: Closing a `GhostCollapsible` or `GhostAccordion` panel while focus is inside it, for example with a "Show less" button in the panel, now moves focus to the panel's trigger. Before, the browser dropped it to the page and a keyboard user started again from the top. Focus outside the panel is never moved. `GhostReasoning` and `GhostToolCall` do the same when your app closes them from code.
- be9cbb0: Enter in a `GhostComboboxInput` now submits the form named by the combobox's `form` prop. Before, only the submitted value belonged to that form, and Enter submitted the form around the field.
- ba9c713: The first arrow key in a closed `GhostCombobox` now opens the list and highlights an option, as documented: the first one for `ArrowDown`, the last one for `ArrowUp`. Before, that key only opened the list, and a second press was needed. A test that presses `ArrowDown` twice to reach the first option now lands on the second one.
- 0c48796: A server data table no longer offers to select every matching row while the rows on screen belong to the previous filter. Before, choosing all matches while a new filter was loading, or after that request failed, could pair the new filter with the old total: a "disputed" filter sent with the count of unpaid invoices. `canSelectAllMatching` is now `false` after a filter change until `data` or `rowCount` changes.
- 7cbddd8: `GhostDataTable` keeps focus on a control when its row changes place, for example when live data reorders the rows or a virtual table scrolls past the focused row. Before, focus could fall to the page.

  In a virtual table with `rowHeightMode: 'measured'`, or with open detail rows, `scrollToRow` now ends on the row. Rows that turned out taller than their estimate could push it out of view, and a smooth scroll stopped soon after its start.

- 58e32f9: A disabled part that renders as a router link no longer navigates. `<GhostDropdownMenuItem :as="RouterLink" to="/billing" disabled>` changed the route on click, because `RouterLink` reacts before the part does. The same is fixed for the other menu items, tab triggers, toggle group and segmented control items, select and combobox options, command palette items, the tree trigger, the calendar buttons, and the triggers and close buttons of dialogs, drawers, popovers, menus and fields. A middle click no longer opens the address of a disabled part either.

  The tooltip, hover card and context menu triggers are unchanged: `disabled` turns off the overlay there, and a link still works.

- 94394b4: A `v-model` that starts `undefined` no longer logs `GHOST001` in development
  when the user makes the first choice. This covers every component that can start
  without a value, such as Select, Listbox, Tabs, RadioGroup and CheckboxGroup.
  The warning still appears when your code sets a first value the component did not
  report, or sets a value back to `undefined` where the component does not support
  that. The `allowControlledAdoption` option of `useControllableState` has no
  effect anymore and is deprecated.
- 468a598: The File Upload guide has an example that uploads each file on its own, with progress, cancel and retry.
- 51fd222: A popover, select, tree select, or non-modal dialog or drawer that closes on a press on plain page content now returns focus to its trigger. The browser moved it to the page again. Pressing a day of the previous or next month in a calendar keeps focus on that day when its month opens. With large text on a narrow screen, the month buttons of the themed date picker no longer lie over its close button, and the themed command palette stays on the screen.
- 7790384: Small fixes for forms:

  - `GhostForm` now emits `reset` after its controls have gone back to their defaults. Values that you write in a `@reset` handler stay. Before, a control with `v-model` and no `default-value` replaced them with an empty value.
  - The box of a themed `GhostCheckbox` grows with the text size of the page.
  - A disabled themed `GhostNumberInput` looks disabled, like the other text fields.

- 7154187: `GhostForm` no longer shows a server error on a value the user typed after submitting. The submit event's `setFieldErrors` does nothing once that field has changed, or its list row has moved or been removed. Errors for unchanged fields now also stay when another field is still being checked.
- b237c56: Two new examples, also served by `get_examples`, for apps that already use a form library. `form/vee-validate` shows VeeValidate errors on `GhostField`, and `form/formkit` turns GhostVue controls into FormKit inputs. Both cover focus after a failed submit, server errors and reset. No API changes.
- 850b412: Keep errors, touched state and focus with their list row in a `GhostForm`. Before, they belonged to the index, so moving or removing a row left its error on another one. A row is recognized by its object, so nothing changes for lists of plain strings or for rows that you replace with copies. An error from a save that is still running now follows a row that moved, instead of being dropped.
- bdc34c7: Keep the errors you set with `setFieldErrors` and `setFormErrors` in a `GhostForm` until they are answered. Before, any edit after a submit replaced them, so "This email is taken" disappeared when the user corrected another field first. A field error now stays until a check runs after that field has changed, and a form error until the next submit or `validate()`. If your app relied on any edit clearing them, call `clearErrors()` in your own handler.
- c6f3774: A dialog or drawer that opens at an `initialFocus` element below its visible part now scrolls to that element. Before, focus was on a control out of sight. The page behind does not scroll.
- ebaf293: Fix typing Japanese, Chinese or Korean text in a `GhostInput` whose text the app changes, for example to uppercase or to a maximum length. The field now leaves the text alone while an input method composes it, and shows the app's version once the composition ends. `v-model` still updates with each step.
- c002a0b: Pressing `Tab` on the last control of a long dialog or drawer, or `Shift+Tab` on the first, now scrolls the control that takes focus into view. Focus used to land on a control above or below the visible part.
- c7ac5ec: Long trees mount faster. While a `GhostTree` with many items mounts, it no longer checks every item again for each new one: a tree with 1,000 items takes less than half the script time.
- 514f777: The component data in `@ghostvue/vue/manifest.json` and the MCP server now says how each component behaves in a page: which element it renders and where native attributes land, what it submits in a form and what a reset does, which components it needs around it, when it renders in a portal, and which development warnings it can report.
- 514f777: `@ghostvue/vue/manifest.json` now lists every public composable with its signature, options and result, and both packages list the components they export and the paths to import them from. The options and results of the composables also have descriptions in your editor, and five option and result types you could not import before are exported: `UseGhostBreadcrumbOptions`, `UseGhostFileUploadReturn`, `UseGhostMenubarOptions`, `UseGhostSelectReturn` and `UseGhostSliderOptions`.
- 514f777: The component data in `@ghostvue/vue/manifest.json`, `@ghostvue/themes/manifest.json` and the MCP server now says which components belong together, which headless component a themed one wraps, and what every slot receives. Slots with generic bindings, such as the Board card, the Stepper step and the DataTable default slot, used to look empty, and column slots were not listed at all. The new fields are optional, so older component data stays valid.

  A prop typed by a type parameter now shows what it accepts, such as `boolean` for
  `multiple` on `GhostSelect`, instead of the parameter's name.

- d97fec4: Leave Control and Command with an up or down arrow to the browser on closed dropdown menu and menubar triggers. Alt with an arrow still opens the menu.
- 27742e0: `GhostDataTable` sorts a column that mixes value types in one consistent order. Before, `2`, `10` and `'15'` had no fixed order, so the same rows could sort differently, or move between pages, when the data arrived in another order. Values are now grouped by type first: numbers and bigints, then dates, text, booleans and anything else.

  Two kinds of column change. Numbers with a few strings such as `'n/a'` keep their numeric order, with the strings after them. In a column that mixes numbers with numbers written as text, the text now comes after every number; return a number from the column's `accessorFn` to sort them together. Columns with one type, columns with a `sortFn` and server-sorted tables are unchanged.

- d97fec4: Keep keyboard focus in the parent dialog when a nested dialog that was open on the first render closes. Focus goes to the nested dialog's trigger, or to a control in the parent when that trigger is missing or disabled. Before, it dropped to the page.
- 7154187: `GhostNumberInput` with a `form` attribute now validates, submits on Enter, and resets with that form instead of the form around it.
- 7154187: Shift+Home and Shift+End in a `GhostNumberInput` with `min` or `max` select text instead of changing the value.
- b02373b: Menus, toasts and steppers fit small screens and large text. A submenu with no room on either side now covers its menu instead of leaving the screen. A themed toast in a very narrow space puts its action below the text. A themed horizontal stepper with five or more steps shortens its lines, so five steps fit a 320px screen. The search field of a themed data table shrinks with its toolbar.
- 94c68ab: A drag in `GhostScheduler` and `GhostGantt` follows scrolling of the page and of scrolling containers around the component. Scrolling the page with a wheel or trackpad during a drag used to leave the event or bar behind the pointer by the scrolled distance, and the drop used the position it had fallen back to. The event or bar now stays under the pointer, the drop requests the time or dates there, and scrolling at the edges starts where the edges are after the page has moved.
- 1dff37f: List the styling hooks that were missing from the component manifests: `group` of `GhostContextMenuGroup`, `GhostMenubarGroup` and `GhostSelectGroup`, `label` of `GhostSelectLabel`, `group-inner` of `GhostTreeGroup`, `toolbar-start` of `GhostDataTablePreset`, and the sort and selection parts of `GhostDataTableTable`.
- d97fec4: Keep triggers linked to their panel when the app re-creates content that has its own `id` while it is open. This covers popovers, hover cards, tooltips, dialogs, drawers, the command palette, collapsibles, accordions and menus.
- c6f3774: Lists and dialogs with a height that is not a whole number of pixels no longer stop a few pixels short when they scroll to a far option or field.
- d6b827d: A menu item, `GhostDialogClose`, `GhostDrawerClose` or `GhostPopoverClose` that renders a router link, such as `<GhostDropdownMenuItem :as="RouterLink" to="/billing">`, now closes its menu or dialog when the link is followed. It navigated but stayed open. Calling `event.preventDefault()` in your own `select` or `click` listener still keeps it open.
- ebaf293: Stop reporting `GHOST124` during server rendering for the id of a `<style scoped>` block. Vue passes it to a component's root, for example when a scoped component has a `GhostDialog` as its only root.
- 94394b4: Typing an option name with a space, such as "new york", now works in an open `GhostSelect`. `Space` used to select the focused option in the middle of the name and close the list. It now continues the typed text when an option matches it, and selects otherwise, so pressing a letter and then `Space` is still a quick way to select. Moving focus with the arrow keys, `Home` or `End` starts a new search.
- a42ab86: Two `GhostSlider` fixes:

  - Range thumbs that share a value can be pulled apart in either direction. A press or drag above the shared value moves the high thumb and one below it moves the low thumb. Before, the low thumb took every press, so two thumbs at the same value could get stuck.
  - A slider inside a disabled `<fieldset>` now looks and reads as disabled: its thumbs leave the tab order and get `aria-disabled="true"`, as with the `disabled` prop. It already ignored the pointer and keys there.

- b0f64a2: The pointer glow of `GhostInteractiveSurface`, `GhostCard` and `GhostButton` costs less and leaves smoothly.

  - When the pointer leaves, the glow fades out where it was. It used to jump to the center, and its opacity could bounce back.
  - `--ghost-pointer-x` and `--ghost-pointer-y` keep their last values after the pointer leaves. `--ghost-pointer-nx` and `--ghost-pointer-ny` still return to 0.
  - Moving the pointer moves a painted layer instead of painting the gradient again. The gradient is now on `[data-part='glow']::before`; if you replaced the `background` of `[data-part='glow']`, set it there.
  - A surface listens to scrolling, resizing and tab changes only while the pointer is over it. The glow also follows when the page scrolls under a still pointer.

- 20bc8ca: A submenu now stays open while the mouse moves toward it, however slowly or diagonally, and submenu triggers the pointer passes over on the way do not open. The same holds on the way back to its trigger. This applies to `GhostSubmenu` in `GhostDropdownMenu`, `GhostContextMenu` and `GhostMenubar`. Two timings change: a mouse that stops inside the path switches or closes up to 300 ms later than before, so up to 390 ms instead of 90 ms on another trigger and up to 520 ms instead of 220 ms elsewhere. Off the path, keys, presses, touch and pen behave as before. No API changes.
- 0c48796: Visually hidden text in a table cell no longer makes the page scroll. In a themed `GhostTable` with `contain-horizontal`, a hidden "Actions" header past the visible columns widened the page on a phone. In `GhostDataTableViewport`, hidden text in the rows could make the page as tall as the whole virtual table. Both scroll regions now contain it. A headless `GhostTable` has no stylesheet, so add `position: relative` next to your `overflow-x: auto`.
- 039ebaf: A local `GhostDataTable` now drops a removed row from `selectedRowIds` and `expandedRowIds` when the row leaves the reactive `data` array in place, for example with `splice`. Only a new array did this before, so a bulk action could still receive the id of a deleted row.

  If you refresh rows by emptying the array in place, loading, and then pushing the new rows, the selection is now cleared when the array is emptied, as it is when you assign `[]`. Assign the new array once it has loaded to keep the selection. Tables with `manualPagination` or `manualFiltering` still never drop ids.

- a4c0281: Three fixes in `GhostTagsInput`:

  - Tags that load after the field show up. `const labels = ref<string[]>()` with an array set later left the field empty for good.
  - When your update handler changes an entry, for example to lowercase or to five tags at most, the field clears the entry and announces the tag you kept. Before, the typed text stayed next to the new tag and nothing was announced.
  - Pasting a list with one tag per line adds one tag for each line, also without `delimiters`. Before, the lines became one entry.

- 8f8a7af: Fix typing Japanese, Chinese or Korean text in a `GhostTextarea` whose text the app changes, for example to uppercase or to a maximum length. The field now leaves the text alone while an input method composes it, and shows the app's version once the composition ends. `v-model` still updates with each step.
- 8f8a7af: Fix the height of a `GhostTextarea` with `auto-resize` when the app sets the text, for example when it clears the field after sending. The field was measured before the new text was in it.
- da79f27: `GhostTree` stays reachable with Tab when the application hides its active item in place, for example with `v-show`, `hidden` or `inert`. The Tab stop moves to a visible item and returns when the hidden one is shown again. If the hidden item had focus, focus moves to the next visible item. `focusNode` no longer reports success for an item that cannot take focus.
- e42f467: `GhostSelectTrigger`, `GhostPopoverTrigger`, `GhostDialogTrigger`, `GhostDrawerTrigger` and `GhostCollapsibleTrigger` keep a `tabindex` you pass. They dropped it on their default `<button>` and on a component host, so a grid or toolbar that moves focus itself could not take them out of the Tab order. Tab out of an open popover or select list now also continues from the trigger's place when the trigger is not a Tab stop.
- Updated dependencies [1140a35]
- Updated dependencies [f2e772f]
- Updated dependencies [83bb226]
- Updated dependencies [1140a35]
- Updated dependencies [1140a35]
- Updated dependencies [1140a35]
- Updated dependencies [1140a35]
- Updated dependencies [1140a35]
  - @ghostvue/core@0.9.0

## 0.8.0

### Minor Changes

- 3babad0: 5 more components move from `experimental` to `beta`: their manifests (and the published `manifest.json` collections and docs badges) now declare `status: "beta"`. Beta means the API and spec are approved, documented and checked in CI, and a breaking change now needs a Changeset with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No runtime behavior or type changes.

  Promoted (`@ghostvue/vue`): `GhostFileUpload`, `GhostGantt`, `GhostLineChart`, `GhostQueryBuilder` and `GhostScrollSpy`. The themed `GhostScrollSpy` in `@ghostvue/themes` is promoted with its root.

  Their compound parts (such as `GhostScrollSpyLink`) and the other themed wrappers keep `experimental` in their own manifests until they meet the bar themselves. `GhostBoard` and `GhostScheduler` stay `experimental` for now.

- 195c841: `GhostDataGrid` columns can be aligned and sized without wrapper elements or position selectors.

  - `DataGridColumnDef` has a new optional `align?: 'start' | 'end'` field, exported as `DataGridColumnAlign`. The grid reflects it as `data-align` on that column's header and body cells, and `@ghostvue/themes/recipes/data-grid.css` turns it into `text-align`.
  - Every header and body cell now carries `data-column-id` with the column's `id`, exactly as given. Set a column's width with CSS on its header cell, such as `[data-part='columnheader'][data-column-id='amount'] { inline-size: 8rem }`.
  - `getCellProps` from `useGhostDataGrid` returns both attributes. Custom markup adds them to its own header cells.

  Upgrade note: replace wrapper spans and `:nth-child()` rules with `align` and `[data-column-id]`, which follow the column when the order changes. CSS of your own that already selects `[data-column-id]` now also matches cells inside a grid.

- de42db3: `GhostDataGrid` and `useGhostDataGrid` can reopen a rejected edit from the text the user typed. `DataGridCellError` has a new optional `draftText?: string | undefined` field: while a cell's `cellErrors` entry carries it, opening that cell's editor starts from that text (read once at opening, used as given) instead of the current value, so a typo can be fixed instead of retyped. `Enter` or `Tab` on the untouched reopened text proposes it again, and replacing it with the stored value proposes once, so the application can remove the entry. Entries without `draftText` behave as before.

  Upgrade note: `DataGridEditRequest` also has a `draftText` field. If your app builds entries by spreading the request, such as `{ ...request, message }`, those entries already carry `draftText`, the type check does not flag it, and after this release their editors reopen from the rejected text. To keep reopening from the current value, build entries from `rowId`, `columnId` and `message` only.

- 2274adf: `GhostFileUploadDropzone` accepts `clickToOpen` (default `true`). Set it to `false` to accept drops without opening the file picker on a click, for example when the zone wraps a whole page: links and controls inside keep working, and `GhostFileUploadTrigger` still opens the picker. The zone then carries `data-drop-only`, and the themed zone shows no pointer cursor or hover fill.
- c5189de: New `GhostBarChart` (`experimental`): a headless SVG bar chart that draws stacked columns or stacked rows, and plain bars with one series. It takes the same `points` and `series` as `GhostLineChart`, so one dataset fits both charts.

  - Each value can be reached with the arrow keys, a mouse, touch or a screen reader. With `activatable`, Enter, a click or a table button emits `activate`, and `focusPoint` returns focus after your drill-down.
  - The readout, the cell names and the values table include the total. A missing value says "No data" and marks its total as incomplete, and a point with only zeros draws a line on the baseline.
  - Each series has a fill pattern as well as a color. Set `pattern: 'solid'` on a series to turn it off.

  It has no `@ghostvue/themes` recipe yet. Style it with its `data-part` hooks and the `--ghost-chart-series-0` to `--ghost-chart-series-3` colors; the guide's examples carry a stylesheet to copy.

- e50f3b6: Add `GhostDiff`, a before and after diff view. Pass two texts and it renders a table of lines with added and removed lines marked, a few unchanged lines around each change, and a marker where lines are skipped. It compares the texts without a runtime dependency, reports lines that differ only in their line ending, and takes highlighted markup through the `line` slot. File names and counts keep their reading order on right-to-left pages. `wrap` suits prose, and `contextLines` sets how much of the file stays visible. The themed version ships its recipe in `default.css` and as `recipes/diff.css`.
- a4734b6: Add `GhostIcon`, which draws an icon that your app supplies. Pass SVG path data (`<GhostIcon path="M5 12.5 10 17.5 19 7" />`) or put a component from your icon library in the slot. The icon paints in the surrounding text color and is hidden from screen readers until you give it an `aria-label` or `aria-labelledby`, which exposes it as an image. The themed version matches the size of the text, button, badge or link it sits in. GhostVue still ships no icons of its own.
- 1a7b5b8: `GhostLineChart` can draw horizontal reference lines, such as a limit, with the new optional `referenceLines` prop: `:reference-lines="[{ value: 8, label: 'Capacity' }]"`. Each line is drawn behind the series with its label. It is not data, so it is not focusable and stays out of the legend, the arrow keys, the readout and the table body. Its text is stated once in the plot summary and once in the table caption. The automatic y axis grows to include every line; a line outside a fixed `yDomain` is not drawn, and development builds warn. New exported types: `LineChartReferenceLine` and `LineChartReferenceLineText`.

  Upgrade notes:

  - `LineChartMessages` has a new member, `referenceLineSummary`, which writes that text. The `messages` prop still accepts a partial object. If your app declares a complete object typed as `LineChartMessages`, the type check fails until you add the member. If you translate the messages, add it before you use `referenceLines`, or its text stays in English.
  - `formatValue` is also called for reference line values, without an observation, as it already is for y ticks. If yours treats a missing observation as "this is a tick", it now formats reference lines the same way.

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

- b8abcde: `GhostScheduler`'s Reschedule editor now shows a note when the draft starts outside the visible `range`, for example "Starts Wednesday, June 9 at 10:15 PM, outside the times shown." The note is announced once, politely, when a field commit makes it appear. It never blocks: Save sends the same request as before, and `requestReschedule` decides.

  The text comes from a new `SchedulerMessages` member, `draftOutsideRange(proposed, format)`. The `messages` prop still accepts a partial object, and a partial object without the member shows the English default until you add a translation. An object typed as a complete `SchedulerMessages` gets a type error until it adds the member. Style the note through `data-scheduler-part="draft-outside-range"`.

  A mouse press on Save or Cancel straight from a field is also no longer lost when leaving the field makes a note appear above the buttons.

- df9a400: `GhostScheduler` can now show several resources, such as two rooms, on one timeline. Two optional props are new, and without them nothing changes:

  - `countsAsOverlap(a, b)` narrows which events overlap. The scheduler calls it for events whose times intersect; return `false` when the pair does not count, for example because the events are in different rooms. It decides the timeline lanes and every overlap text and announcement. Events that share time but do not count can get the same lane, so place them apart with your own CSS.
  - `eventAttrs(event)` adds a `class` and `data-*` attributes to each event's timeline row or agenda item, so your CSS can style events by their data. Other names, and the scheduler's own `data-*` names, are dropped with a development warning.

  The types `SchedulerOverlapPredicate` and `SchedulerEventAttrs` are exported from `@ghostvue/vue`.

- 50277a6: `@ghostvue/vue` now re-exports `parseZonedDateTime` and `toZoned` from `@internationalized/date`, with the `ZonedDateTime`, `CalendarDateTime` and `Time` types that the `GhostScheduler` types use. An app can build event times from `@ghostvue/vue` without installing its own copy of `@internationalized/date`. The values come from the same copy that `GhostScheduler` compares them with; a `ZonedDateTime` made by a different copy is read by `compare()` as a clock time without its zone. The Scheduler docs and examples now import them from `@ghostvue/vue`. `@ghostvue/themes` does not mirror them, because `GhostScheduler` has no themed wrapper.
- 579cafe: A long `GhostSelect` list now stays inside the window and opens with the selected option in view.

  - `GhostSelectContent` sets `--ghost-select-available-height` and `--ghost-select-trigger-width` while it is open, so your own CSS can cap the list to the room beside the trigger and match the trigger's width.
  - The list scrolls to the option that has focus when it opens, on the arrow keys, Home, End and typeahead, and when the window shrinks. The page does not scroll.
  - The themed list uses both properties: it is capped to the room on the side it opened on and is at least as wide as the trigger. The built-in selects of `GhostBoard` and `GhostQueryBuilder` get the same.
  - The themed `GhostSelectContent` now defaults to `placement="bottom-start"`, so the list lines up with the trigger's start edge.

  Migration: set `placement="bottom"` on the themed `GhostSelectContent` to center the list on its trigger again.

- 682b51e: One `GhostHoverCard` or `GhostTooltip` can serve many triggers. Give each `GhostHoverCardTrigger` or `GhostTooltipTrigger` in a root a `triggerValue`; the content slot receives the active trigger's `value`, and the root slot receives it as `activeValue` while open. The open card or tooltip moves between the triggers without closing: a tooltip at once, a card after `closeDelay` so the pointer can cross other cells to reach it. A strip with hundreds of linked cells now needs one root instead of one per cell. See the [hover card](https://ghostvue.dev/components/hover-card#shared) and [tooltip](https://ghostvue.dev/components/tooltip#shared) guides.

  A `tabindex` on either trigger now also reaches native buttons and component hosts, which dropped it before. Several triggers in one root without a `triggerValue` log `GHOST160` in development.

### Patch Changes

- 1180c2b: Leave browser and system shortcuts alone in `GhostAccordion`: arrow, Home and End keys pressed on a trigger with Alt, Control or Meta no longer move focus to another trigger.
- c37776f: `GhostButton` now logs the development warning `GHOST161` when it renders without an accessible name, for example an icon-only button with only an `aria-hidden` SVG. The message shows the button's markup and says to add text, `aria-label`, or `GhostVisuallyHidden` text. The themed `GhostButton` gets the same warning. Rendering is unchanged, and production builds strip the check.
- 1e08276: `GhostCalendar` and `GhostDatePicker` no longer hang in December 9999, and January 0001 renders all of its days instead of an empty grid. Keys and the month buttons stop at 0001-01-01 and 9999-12-31, and the padding date before 0001-01-01 is disabled. Month headings and date labels show the real year below 100 with its era ("January 1 AD") instead of a year in the 1900s.
- a102b36: List the styling hooks that the Calendar, DatePicker, ScrollSpy and CommandPalette trigger parts already render in their `@ghostvue/vue` manifests: `data-part` on every Calendar part and `data-state` on `GhostCalendarCell`, `data-part` and `data-state` on `GhostDatePickerInput` and `GhostDatePickerTrigger`, the `close`, `error-summary` and `status` parts on `GhostDatePickerContent`, `data-part` on the ScrollSpy list, item and link with `data-state="active"` on the item and link, and `data-state="closed"` on `GhostCommandPaletteTrigger`. `GhostCalendar`'s `root` part is now described as the visually hidden month announcer it is. The Calendar, Date Picker, Scroll Spy and Command Palette pages now show each hook against the part that renders it. No runtime behavior changes.
- 6509b46: Leave browser and system shortcuts alone in `GhostCalendarGrid`: arrow, Home, End and Page keys pressed with Alt, Control or Meta no longer move the date. `Shift+PageUp` and `Shift+PageDown` still move by a year. The grid also keeps its accessible name when a `GhostCalendarHeading` is replaced by another one.
- e6ce8d6: Three `GhostCalendar` and `GhostDatePicker` fixes:

  - Weeks start on the locale's first day in current browsers. Chromium showed Sunday first for every locale, while `Home` and `End` already used the right day.
  - Holding or quickly repeating a key across a month change no longer drops key presses or scrolls the page.
  - A date picker that has only `minValue` or `maxValue` opens on the month of that date instead of January 2024 with every day disabled.

- c862d4c: `GhostLineChart` now handles data that refreshes while someone is using it:

  - Focus on a button in the values table is no longer lost when the refresh moves or removes that button. It stays on the same value, or moves to the button that takes its place, or to the value in the plot when there is no button.
  - The readout under a resting mouse stays open when the data refreshes.
  - A value of `-0`, such as a negated count of 0, now reads "0" instead of "-0".

- a17ba85: Type a component `as` target on the dialog, drawer and popover close parts, as the triggers already do. `GhostDialogClose`, `GhostDrawerClose` and `GhostPopoverClose`, headless and themed, now check the target's props under `strictTemplates`, so `<GhostDialogClose :as="GhostButton" variant="ghost" size="sm">` type-checks and a value outside `GhostButton`'s unions is an error. The close part's own `disabled` prop still wins over the target's. No runtime behavior changes.

  Compatibility: an element target now admits only that element's attributes, so an attribute that belongs to a button but not to the chosen element (`<GhostDialogClose as="div" type="button">`) becomes a type error, and `href` is now accepted with `as="a"`.

- fc96b73: The `GhostCollapsibleContent` manifest now lists the `content-inner` part, the animation shell the content renders around its slot when it carries `data-themed`. The collapsible page's generated styling hooks table shows it.
- 1c19ecd: Fix the highlight in `GhostCombobox`. It is cleared when its option becomes disabled, so Enter can submit the form again (`GhostCommandPalette` clears it too), and a parent that refuses to open the list no longer leaves an option highlighted. `GhostComboboxInput` and `GhostCommandPaletteInput` also leave Ctrl+Home, Ctrl+End and Command+Up/Down to text editing.
- ff2227c: `GhostComboboxOption` without `textValue` now follows its rendered text when that text changes in place, such as after a locale switch or once an async label resolves. The closed `GhostComboboxInput` shows the option's current label instead of the one it first rendered. An explicit `textValue` still wins.
- dcaddc4: List the styling hooks that the Combobox parts already render in their `@ghostvue/vue` manifests: `data-part` and `data-state` on `GhostComboboxInput`, `GhostComboboxContent` (with its inner `listbox` part) and `GhostComboboxOption` (plus the `data-highlighted` attribute), `data-part` on `GhostComboboxEmpty`, `GhostComboboxGroup` and `GhostComboboxLabel`, and the visually hidden `announcer` live region on `GhostCombobox`. The Combobox page now shows each hook against the part that renders it. No runtime behavior changes.
- 2e8942d: `GhostCombobox` no longer keeps the old label in the input after its value is cleared or replaced. In single mode, when your app sets `modelValue` to `undefined` or to another option, or the user deselects with `allowDeselect`, the input text now follows the value and `update:search` is emitted. Text the user is still typing is left alone.
- 1c19ecd: Call the app's `click` and `keydown` listeners on `GhostComboboxTrigger`. They were dropped without a warning. They run before the trigger's own handling, and `preventDefault()` in one of them stops the list from toggling.
- f6500c1: `GhostCommandPalette` now scrolls its list to the highlighted command when you move with the arrow keys, `Home` or `End`. Before, the highlight could move out of sight in a long list.
- dc63e23: Horizontal arrow keys now follow the computed CSS `direction` in `useRovingFocus`, `GhostTabs`, `GhostSegmentedControl`, `GhostToggleGroup`, `GhostToolbar`, `GhostListbox`, `GhostCalendarGrid`, `GhostTree` and `GhostSlider`. Focus moves in the rendered order when a page is right-to-left through CSS alone or `dir="auto"`, and in a `dir="ltr"` calendar inside a right-to-left document. An explicit `dir` prop or option still wins. `GhostTree`'s `data-dir` also updates when an ancestor's `dir` changes after mount.

  One case changes for apps: where CSS `direction` disagrees with the nearest `dir` attribute, the arrow keys now follow CSS.

- 69bb72a: List the styling hooks that the ContextMenu and HoverCard parts already render in their `@ghostvue/vue` manifests: `data-part` and `data-state="open"` on `GhostContextMenuContent`, `data-part` on `GhostContextMenuLabel`, `GhostContextMenuRadioGroup` and `GhostContextMenuSeparator`, `data-part` and `data-state` on `GhostHoverCardTrigger`, and the `content` part on `GhostHoverCardContent`. The Context Menu and Hover Card pages now show each hook against the part that renders it. No runtime behavior changes.
- e52bb62: Fix lost drafts, focus and Apply in `GhostDataGrid` and `GhostQueryBuilder`.

  - `GhostDataGrid`: selecting text in a cell's editor with the mouse no longer discards the draft when the drag ends on the cell's padding.
  - `GhostDataGrid`: when your app moves focus out of the grid during an update, for example to an undo button after it removes the focused row, the grid no longer takes focus back.
  - `GhostQueryBuilder`: a half-typed value no longer blocks Apply after `readonly` turns on, because its editor and text are gone.

- be901a9: Fix a lost edit in `GhostDataGrid` inside a dialog or another focus trap. When the cell editor was the last stop, `Tab` threw away the typed text instead of proposing it through `editRequest`; `Shift+Tab` did the same from the first stop. Both now propose the text once, as they do outside a dialog.
- ada9a32: Fix sorting, focus and editing edge cases in `GhostDataTable`, `GhostDataGrid` and `GhostQueryBuilder`.

  - `GhostDataTable`: one `NaN` or invalid date in a sorted column no longer leaves the other rows out of order. Without a `sortFn`, these values are placed like missing values, so `sortUndefined` decides where they go (last by default).
  - `GhostDataTable`: when a detail row collapses and your app moves focus somewhere else, the expand button no longer takes it back.
  - `GhostDataGrid`: an open editor keeps its text, selection and focus when its column becomes the row header.
  - `GhostDataGrid`: when a focus trap cancels `Tab`, the editor closes and focus returns to its cell. Before, the editor stayed open but ignored `Enter` and `Escape`.
  - `GhostQueryBuilder`: after a clear, reset, restore or remove, focus stays where your app moved it.
  - `GhostQueryBuilder`: the default heading of a NOT group no longer depends on the browser's language, which could differ from the server-rendered text.

- a244b8c: Stop `GhostDataTableViewport` from logging the GHOST066 "too many data rows mounted" warning in development when `rowHeightMode="measured"` finds rows taller than `rowHeight`. The check now counts the mounted rows against the window they were rendered for. A table that renders rows outside the window still reports GHOST066.
- 0d1cf14: List the styling hooks that the DataTable and Toast parts already render in their `@ghostvue/vue` manifests: the header, search, toolbar, bulk actions, sort, expand, live region and footer parts on `GhostDataTablePreset`, the `sort-button` part on `GhostDataTableTable`, and the `data-type="error"` attribute on `GhostToast`. The Data Table and Toast pages now show each hook against the part that renders it. No runtime behavior changes.
- 6509b46: Clear a rejected date's error in `GhostDatePickerInput` when Enter or Escape is pressed after the text is back to the committed date. Before, the error stayed until the field lost focus, and Enter could not submit the form.
- fec6884: Fix dialogs and drawers that opened behind another one. The dialog that opens last is now on top wherever it is declared, so a confirmation declared before the dialog that opens it no longer opens behind that dialog. This covers every component built on the dialog parts: `GhostDialog`, `GhostDrawer`, `GhostCommandPalette`, `GhostDatePicker` and `GhostNavigationShell`.
- 8768c57: `GhostField` now logs the development warning `GHOST125` when it receives a `label` attribute. `label` is not a `GhostField` prop, so the attribute lands on the root element and leaves the control without an accessible name; the warning says to put the label text in a `GhostFieldLabel` instead. Rendering is unchanged, and production builds strip the warning.
- f6f24e7: A control in `GhostField` stays linked to its hint or error when one `GhostFieldDescription` or `GhostFieldError` replaces another, for example with `v-if` and `v-else`. Before, `aria-describedby` could lose the new part, so screen readers did not announce it.
- 6e7316a: Keep `GhostForm` and `useGhostForm` submitting until all work for the current submit settles. When a submit tracked several promises (more than one `waitUntil`, or `waitUntil` plus a promise returned from `onSubmit`), the first rejection cleared `isSubmitting`, `isPending` and `aria-busy` while the others were still running, so a retry could start a duplicate save. Now the form stays busy and further submits return `{ status: 'ignored' }` until every promise settles; `submit()` then rejects with the first failure. The same applies when the submit handler throws after calling `waitUntil`. Later rejections no longer surface as unhandled promise rejections.
- 5771244: `GhostHoverCard` now returns focus to its trigger when it closes while focus is inside the card, through `Escape`, the `close` slot function or a controlled `open`. Focus fell to the page body before, so the next `Tab` started from the top of the page. The card stays closed after that. An outside press still leaves focus to the pressed element.
- 25d02f0: A tap on a link no longer opens its `GhostHoverCard`. The tap also focuses the link, so the card used to open over the next view when a client-side route kept the link on screen or the next page was slow to load. This covers `as="a"` with an `href` and components that render a link, such as `RouterLink`. Keyboard focus, a mouse and a tap on a button trigger open the card as before.
- 5771244: Fix a `GhostHoverCard` that stayed open in Firefox and Safari after its focused element was removed, for example a button that a click replaces. It now closes after `closeDelay`, as in Chromium.
- 9107e13: `GhostHoverCardTrigger` and `GhostTooltipTrigger` rendered as `as="a"` with an `href` keep their native link semantics: they no longer get `role="button"` or an added `tabindex`, so assistive technology announces a link and `getByRole('link')` finds it. `disabled` on such a trigger stops the card or tooltip only. The link still navigates, so it no longer gets `aria-disabled`. An `a` without an `href` and other non-button tags still get `role="button"`.
- 1c19ecd: Keep focus on the same option in `GhostListbox` when a list update shows it in another row, as with options keyed by index or options that all get a new `key`. Such an update also no longer logs a false GHOST031 warning about duplicate values.
- 65de4eb: Live updates to `GhostBoard`, `GhostScheduler` and `GhostGantt` no longer disturb the user:

  - `GhostBoard` stays where the user scrolled it when new `cards` arrive and the focused card has not moved. Every refresh used to scroll the board, and the page, back to that card.
  - Focus stays on the card or agenda event when its focused **Move to…** or **Reschedule** button goes away because the record became read-only in place, or `requestMove` or `requestReschedule` was unbound. It used to fall to the page.
  - `GhostGantt` announces a rejection that the app adds to a reactive `taskErrors` array in place, such as with `push()`. The message was shown on the row but never announced.

- 6509b46: Fix two keyboard and state gaps in `GhostDropdownMenu`, `GhostContextMenu` and `GhostMenubar`. Arrow keys now continue from the focused item when it becomes disabled while the menu is open, instead of starting from the top. A radio group whose `modelValue` is set back to `undefined` now shows no checked item.
- f85626a: List the styling hooks that the Select, DropdownMenu, Menubar, Submenu and ContextMenu parts already render in their `@ghostvue/vue` manifests: `data-part` and `data-state` on `GhostSelectTrigger`, `GhostSelectContent`, `GhostSelectOption`, `GhostSelectValue`, `GhostDropdownMenuTrigger`, `GhostDropdownMenuContent`, `GhostMenubarTrigger`, `GhostMenubarContent` and `GhostContextMenuTrigger`, `data-state` on `GhostSubmenuTrigger` and `GhostSubmenuContent`, and `data-part` on the DropdownMenu and Menubar group, label, radio group and separator parts. The Select, Dropdown Menu, Menubar, Submenu and Context Menu pages now show each hook against the part that renders it. No runtime behavior changes.
- 31475a9: Fix two gaps in the menu components. `GhostDropdownMenu`, `GhostContextMenu`, `GhostMenubar` and `GhostSubmenu` now leave arrow, Home and End keys pressed with Alt, Control or Command to the browser, so shortcuts such as Alt+Left (back) and Control+Home (top of page) work while a menu item or a menubar trigger has focus. An open dropdown or menubar menu also keeps its accessible name when its trigger is re-created, for example by a changed `key`.
- f6500c1: Typing to find an item in a dropdown menu, context menu or menubar now ignores content marked `aria-hidden="true"`, so an item with a check mark or icon character before its label is found. A space typed as part of a label ("show s") no longer toggles the checkbox item that has focus.
- fec6884: Fix modal dialogs that made each other `inert` when they opened together. With two separate dialogs, or three nested ones, open on the first render, nothing on the page could be used. The innermost one, or the last of separate ones, now stays interactive, and closing it frees the one below.
- 46fa229: Fix lists and calendars that opened behind their own dialog. When a dialog mounted already open, a `GhostSelect`, `GhostDatePicker` or other overlay inside it could land before the dialog in `<body>` and render underneath it on a themed page. This hid the Column and Position lists in the `GhostBoard` Move to… dialog and the calendar in the `GhostScheduler` Reschedule dialog. `GhostPortal` now moves a nested portal after the portal that contains it, and appends to the end of the target each time it is enabled. Portals that move in the same update keep their declared order, so a dialog that the app opens in its own mounted hook stays above its backdrop.
- cefe678: `GhostNumberInput` and `useGhostNumberInput` work with input methods. Enter and the arrow keys no longer commit or step while text is being composed, and full-width digits, signs and separators such as `１２．５` are read as numbers instead of being discarded.
- cefe678: Leave browser, system and text editing shortcuts alone in `GhostNumberInput` and `GhostSlider`: arrow, Home, End and Page keys pressed with Alt, Control or Meta no longer change the value.
- 6010a76: `GhostNumberInput` and `useGhostNumberInput` no longer change a value nobody edited. Tabbing through a field, or pressing Enter in it, used to parse the displayed text back into the model, so `0.126` shown as `13%` became `0.13` (even with `readonly`), and a value the app set during focus was overwritten by the old one.

  Without typed text, focus, blur and Enter now emit nothing, a focused field shows the app's update, and arrow keys and buttons step from the exact value instead of its rounded display. A value outside `min` and `max` is no longer clamped on blur alone; edits and steps still clamp it. Unfinished typing is discarded if the field turns `readonly` or `disabled` before blur.

- 2e8942d: `GhostComboboxOption` and `GhostSelectOption` now follow a `value` that changes in place, as happens in a `v-for` keyed by index or a recycled virtual row. Before, the combobox could highlight nothing and select the option that used to be in that row, and the select's typeahead, disabled state and label used the old value.
- 651b28c: `GhostPagination` keeps keyboard focus in two more cases. When `disabled` is set while a page loads, the control that had focus gets it back once the pagination is enabled again. When `pageCount` shrinks and the focused page button goes away, focus moves to the current page instead of the top of the document. Focus that has moved elsewhere in the meantime is left alone.
- f6500c1: Tabs keep responding after their triggers remount (for example, when a `key` on the tab list changes) or when an index-keyed tab closes. Before, such a tab ignored clicks and lost the link to its panel. `GhostCommandPalette` items in an index-keyed list, and the Tab stop of a remounted `GhostSegmentedControl`, had the same problem and are fixed too.
- f6f24e7: `GhostRadioGroup` keeps its selection when its options are rebuilt in one update, for example when a list loads again with new keys or a list keyed by index is reordered. Before, an uncontrolled group lost the selected value, and a disabled option could become selectable. `unregisterItem` accepts the item's `getElement` function as an optional second argument.
- 1180c2b: Keep the accessible name when a trigger or title is replaced while its panel is open, for example by a new `key` or a `v-if` and `v-else` pair. `GhostPopoverContent`, `GhostHoverCardContent`, `GhostCollapsibleContent` and `GhostAccordionContent` stay labeled by the new trigger. `GhostDialogContent` and `GhostDrawerContent` stay linked to the new title and description. Closing a popover, dialog or drawer with Escape or its close button also returns focus to the new trigger instead of dropping it to the page.
- 25851e8: `GhostScheduler` no longer hangs when its range ends on 9999-12-31, the last date `CalendarDate` can hold.
- 4f22ffa: `GhostScheduler` text reads more cleanly, follows the `locale`'s hour cycle, and shows a rejected reschedule as an error. Default text changes, so update tests that assert on it:

  - `timeZoneLabel` ends with a full stop, so the clock-change and other sentences after it no longer run on: "Times in Central Time (America/Chicago)." (was "Times in Central Time (America/Chicago)").
  - In a 24-hour locale (`h23` or `h24`, such as `en-GB`), every clock the scheduler writes pads the hour: axis labels, event and agenda times, clock-change and skipped-time sentences, editor text and announcements read "00:00" and "09:30" (was "0:00" and "9:30"). 12-hour locales such as `en-US` are unchanged ("9:30 AM").
  - In a 24-hour locale the default Start time prefill is `09:30` (was `9:30 AM`), `timeHint` is "For example, 09:30 or 21:30." (was "For example, 9:30 AM or 21:30.") and `timeUnreadable` is "Enter a time like 09:30 or 21:30." (was "Enter a time like 9:30 AM or 21:30."). The default parser still reads both forms, and 12-hour locales keep the old text.
  - Agenda times leave out the date their day heading already names, also in a multi-day range: "9:00 AM to 10:00 AM, 1 hour" under "Tuesday, June 8" (was "Tuesday, June 8 at 9:00 AM to Tuesday, June 8 at 10:00 AM, 1 hour"). A start on an earlier date, and an end on a later date than the start, keep their dates. Timeline times and announcements are unchanged.
  - The Select toggle shows the short visible text "Select" in both views. Its accessible name is still `selectButton` ("Select Workshop"), now through `aria-label`, and starts with the visible text. New message key `selectButtonLabel` (default "Select") overrides the visible text; existing `selectButton` overrides keep naming the toggle. Tests or styles that read the toggle's text content should read its accessible name instead.
  - The editor's rejection alert (`data-scheduler-part="reschedule-error"`) carries `data-tone="danger"`, so the inline alert recipe shows it in the danger tone. Its text and announcement are unchanged.

- 92b1cc8: Stop `GhostScrollSpy` from logging the GHOST001 controlled/uncontrolled warning in development when `v-model` is bound to an empty ref, with `beforeFirst` set to `'first'` or `'none'`. The root still proposes the first active section itself, and server markup is unchanged. A `modelValue` that a parent sets without applying the root's update still reports GHOST001.
- 9a69ec3: Fix a single `GhostSelect` that kept its previous selection after a controlled `v-model` became `undefined`, for example after a native form reset without a `default-value`. The trigger now shows the placeholder, the named field submits an empty string, and `required` validation fails, matching the parent. A parent that declines the reset keeps its value, and an explicit `default-value` is still restored. Multiple selects are unchanged.
- 1c19ecd: Keep keyboard focus in an open single `GhostSelect` when the focused option is removed: it moves to the next option, then the previous one, then the list. In both single and multiple mode, focus now stays on the same option when a refresh gives every option a new `key`.
- d068db7: An open Select list that was cut to fit now returns to the side of its trigger where all of it fits when the window grows or the page scrolls.
- 2e8942d: `GhostSelect` typeahead now stays on an option while you type more of its label. Typing "be" in a list with Belgium and Benin used to jump to Benin. Repeating one letter now moves through the options that start with it, and a new letter searches on from the focused option, as in `GhostListbox` and the menus.
- a333e23: The published package now includes its `CHANGELOG.md`, so release and migration notes can be read offline in `node_modules/@ghostvue/<package>/CHANGELOG.md`.
- f6f24e7: `GhostSlider` no longer changes its value inside a disabled `fieldset`. Set `disabled` on the slider itself to also mark its thumbs as disabled and remove them from the tab order.
- eea086e: `GhostSlider` without a theme now responds to a press on its filled part. The fill used to block the track underneath it, so a click could raise a value but not lower it, and a click between two range thumbs did nothing.
- 17f0dde: `GhostSlider` keeps every step when its values are large, such as millisecond timestamps. It used to round to 12 significant digits, so an arrow key press on a slider from `1700000000000` with a step of 1 did nothing. Values now round to the number of decimals in `min` and `step`, and fractional steps stay free of floating-point noise.
- 0a0691b: A controlled `GhostSlider` now emits `update:modelValue` once for one track click instead of twice. During a drag it asks for each new value once, also when the parent declines the update.
- cefe678: A controlled `GhostSlider` or `useGhostSlider` no longer writes its value into other hidden inputs inside its root, such as ones in the default slot.
- 2274adf: The `GhostStepper` manifest summaries now say that steps can be clickable or status-only, so the existing `navigation="none"` mode is easier to find in the catalog and through the MCP server. No behavior changes.
- 0c4b17e: List the styling hooks that `GhostTableBody`, `GhostTableCaption`, `GhostTableCell`, `GhostTableFoot`, `GhostTableHead`, `GhostTableRow`, `GhostFieldLabel`, `GhostFieldDescription` and `GhostFieldError` already render in their `@ghostvue/vue` manifests: the `body`, `caption`, `cell`, `foot`, `head`, `row`, `label`, `required-indicator`, `description` and `error` values of `data-part`. The Table and Field pages now show each hook against the part that renders it. No runtime behavior changes.
- cefe678: `GhostTagsInput` now adds a tag when an on-screen keyboard types one of the `delimiters`. Android keyboards do not say which key was pressed, so a typed comma used to stay in the text.
- 651b28c: A toast with a `duration` longer than about 24.8 days now stays for that long. Browser timers cannot wait longer than that in one go, so the toast used to close at once.
- 6509b46: Keep the Tab stop on the pressed `GhostToggleGroupItem` after the items remount, for example when a `key` around them changes.
- 47533c5: Three fixes for state that changes while a component is in use:

  - `GhostTree`: when an item changes its `value`, for example from a temporary ID to the saved one, focus stays where it was and the children of a branch stay reachable with the keyboard. Update `expanded` in the same change to keep the branch open.
  - `GhostFileUpload` ignores files dropped on it inside a disabled `fieldset`. Set `disabled` on the upload itself to also show the dropzone as disabled.
  - `GhostBoard`: a control in a column heading, such as a button that moves the column, keeps focus when the columns are reordered. Focus used to fall to the page.

## 0.7.0

### Minor Changes

- f109764: 18 more components move from `experimental` to `beta`: their manifests (and the published `manifest.json` collection and docs badges) now declare `status: "beta"`. Beta means the API and spec are approved, documented and checked in CI, and a breaking change now needs a Changeset with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No runtime behavior or type changes.

  Promoted (`@ghostvue/vue`): `GhostBreadcrumb`, `GhostCalendar`, `GhostCodeBlock`, `GhostCombobox`, `GhostCommandPalette`, `GhostDataTableViewport`, `GhostDatePicker`, `GhostForm`, `GhostHoverCard`, `GhostListbox`, `GhostPopover`, `GhostPortal`, `GhostRadioCard`, `GhostStepper`, `GhostSubmenu`, `GhostToastProvider`, `GhostTooltipProvider` and `GhostTree`.

  Their compound parts (such as `GhostPopoverContent`) and themed wrappers keep `experimental` in their own manifests until they meet the bar themselves. `GhostBoard`, `GhostFileUpload`, `GhostGantt`, `GhostLineChart`, `GhostQueryBuilder`, `GhostScheduler` and `GhostScrollSpy` stay `experimental` for now.

- 5a15876: 44 components move from `experimental` to `beta`: their manifests (and the published `manifest.json` collections and docs badges) now declare `status: "beta"`. Beta means the API and spec are approved, documented and checked in CI, and a breaking change now needs a Changeset with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No runtime behavior or type changes.

  Promoted (`@ghostvue/vue`): `GhostAccordion`, `GhostAvatar`, `GhostBadge`, `GhostButton`, `GhostCard`, `GhostChatMessage`, `GhostCheckbox`, `GhostCheckboxGroup`, `GhostCollapsible`, `GhostContextMenu`, `GhostDataGrid`, `GhostDataTable`, `GhostDialog`, `GhostDrawer`, `GhostDropdownMenu`, `GhostEmptyState`, `GhostField`, `GhostInlineAlert`, `GhostInput`, `GhostInteractiveSurface`, `GhostKbd`, `GhostLink`, `GhostMenubar`, `GhostNumberInput`, `GhostPagination`, `GhostPresence`, `GhostProgress`, `GhostRadioGroup`, `GhostScrollArea`, `GhostSegmentedControl`, `GhostSelect`, `GhostSeparator`, `GhostSkeleton`, `GhostSlider`, `GhostSpinner`, `GhostSwitch`, `GhostTable`, `GhostTabs`, `GhostTagsInput`, `GhostTextarea`, `GhostToggleGroup`, `GhostToolbar`, `GhostTooltip` and `GhostVisuallyHidden`; also the themed `GhostTagsInput` in `@ghostvue/themes`.

  Compound parts (such as `GhostDialogContent`) and the other themed wrappers keep `experimental` in their own manifests until they record their own evidence. Everything else stays `experimental`.

- c560cee: `GhostBoard` pointer and touch dragging is now on by default: `pointerDrag` defaults to `true`, and `@ghostvue/themes/recipes/board.css` styles the drag hooks. A board without the recipe needs CSS for the hooks (see the board guide's minimal rules), or a drag works but shows nothing on screen. Set `:pointer-drag="false"` to keep a board without dragging; **Move to…** is unchanged.
- 4af865f: `GhostBoard` cards can be dragged with a mouse, pen or touch between and within columns. Dragging is on by default; `:pointer-drag="false"` keeps a board without it. A drop calls `requestMove` once with the same `BoardMoveRequest` as **Move to…**, which stays unchanged as the keyboard and screen reader path. A mouse or pen drag starts after 4 px of movement and a touch drag after a 500 ms hold; links, buttons, form controls and focusable content in the `card` slot keep their own presses, and slot content can opt out with `@pointerdown.stop` plus `user-select: text`. Near an edge of the scroll region a drag auto-scrolls it on both axes.

  The board moves nothing on screen itself. `@ghostvue/themes/recipes/board.css` styles the drag hooks; without that recipe, add CSS for them. Minimal CSS: move the dragged card with `[data-part='card'][data-dragging] { translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y); }`, and draw `data-drop-target`, `data-drop-before` and `data-drop-end` (plus the `data-drop-notice` tone) with pseudo-elements that take no layout space. Movable cards with `pointer-drag` carry inline `touch-action: pan-x pan-y`, `user-select: none` and `-webkit-touch-callout: none`.

- ccb8382: `GhostDataTablePreset` adds an opt-in `#expandIndicator` layout slot with `{ expanded }` props. List `expandIndicator` in `layoutSlots` to replace the expand button's `▸` / `▾` glyph with your own artwork; the preset wraps it in an `aria-hidden` `data-part="expand-indicator"` span, so the button keeps its `rowExpansionLabel` name. Without the opt-in, a column with the id `expandIndicator` keeps its cell slot. The default glyph span now also carries `data-part="expand-glyph"`; its text, `aria-hidden`, and position are unchanged.
- 0d97938: `GhostToggleGroup` and `GhostSegmentedControl` now render `data-orientation="horizontal"` or `data-orientation="vertical"` on the root, always present, and no longer render `aria-orientation`. ARIA does not allow `aria-orientation` on `role="group"`, so a vertical group failed axe (`aria-allowed-attr`, critical). Roles, names, pressed state, and arrow keys are unchanged. The themed recipes now select the vertical layout, the horizontal segment minimum, and both indicator axes on `data-orientation`, and both components have a registered vertical example.

  Migration (breaking for these `experimental` components): CSS that selected `[aria-orientation='vertical']` on a `ghost-toggle-group` or `ghost-segmented-control` root should select `[data-orientation='vertical']`, and `:not([aria-orientation='vertical'])` becomes `[data-orientation='horizontal']`. Upgrade `@ghostvue/vue` and `@ghostvue/themes` together: an older themed stylesheet does not lay out a vertical group rendered by the newer headless component.

- 70393ad: `GhostScheduler`'s built-in Reschedule and Select buttons (the `reschedule-button` and `select-button` parts, in the timeline and the agenda) now carry the `ghost-button` class with `data-tone="neutral"` and `data-size="sm"`, and the editor's Cancel button carries `data-tone="neutral"`, so a `.ghost-theme` page styles them like a small neutral and a neutral themed `GhostButton` without consumer CSS. None of them sets `data-themed`, so pages without a theme scope render as before apart from the added class and attributes. Consumer CSS on the `data-part` and `data-scheduler-part` hooks still wins over the recipes.
- 8f87b97: Add an opt-in `beforeFirst` prop to `GhostScrollSpy` (and the `useGhostScrollSpy` option of the same name) for pages with a hero above the first section. With `before-first="none"`, no link has `aria-current="location"` or `data-state="active"` while the reading line is above the first section: at load, in server-rendered markup when neither `modelValue` nor `defaultValue` is set, and after scrolling back up. `activeId` is `undefined` there, `v-model` receives `undefined`, and `--ghost-scroll-spy-section-progress` stays `0` until the first section becomes active. The default, `'first'`, keeps today's behavior. `resolveScrollSpyActiveIndex` and `resolveScrollSpySegmentProgress` take the same value as an optional trailing argument; with `'none'` the active index is `-1` above the first target. The themed `GhostScrollSpy` forwards the prop, and the new `GhostScrollSpyBeforeFirst` type is exported from `@ghostvue/vue`.
- 21bfaad: Headless `GhostSlider` can now be sized and hidden from ordinary CSS. The root no longer sets `display`, `inline-size` or `block-size` inline (it keeps only `position: relative`, and adds `contain: layout` so the root is its own formatting context), so an `inline-size`, `block-size` or `display` from a consumer class or media query applies without `!important`. The default size now comes from empty, `aria-hidden` boxes inside the root: 12rem by 2.5rem (2.5rem by 12rem when vertical), capped at the root's size. Default-slot content still starts at the top of the root and shares that box.

  **Migration (headless only).** With no consumer CSS, the root is now a `block` box: in block flow a horizontal slider is as wide as its container instead of 12rem, and a vertical slider spans its container's width with the rail centered. It is still 12rem long in a flex row. To keep the previous box, give the root `display: inline-block` or an explicit `inline-size`. CSS you already set on the root without `!important` now takes effect.

  The themed `GhostSlider` in `@ghostvue/themes` renders as before: the recipe now sets `display: inline-block` at zero specificity instead of relying on the headless inline style, so a consumer class can also change or hide it.

### Patch Changes

- 378f661: Fix keyboard focus in `GhostAccordion` around a disabled item whose trigger renders a non-button element (`as="div"`). That trigger has `aria-disabled="true"` and no `tabindex`, so it cannot take focus, but it stayed in the arrow-key sequence: `ArrowDown` / `ArrowUp` / `Home` / `End` stopped in front of it, and the root `focus()` did nothing when it came first. Such triggers are now skipped. The locked open trigger in non-collapsible `type="single"` mode stays in the sequence. The root `blur()` now also removes focus from the trigger or panel content that holds it; it used to blur only the root `div`, which never has focus.
- 1eb5e6a: Fix scoped styles on `GhostAccordionTrigger`. Its root is a heading and `class` lands on the button inside it, but Vue gave the consumer's `<style scoped>` attribute only to the heading, so a scoped `.my-trigger` rule never matched the button. The button now also carries that attribute, as content parts do, so the rule matches. The themed `GhostAccordionTrigger` in `@ghostvue/themes` picks this up through the headless trigger. The heading markup and where `class` lands are unchanged.
- e26d68f: Fix `GhostAvatar` with a whitespace-only `src`. It is now treated like an omitted `src`: the fallback shows with no `data-state`. It used to render `data-state="loading"` on the server and client and stay there, because no image probe ever ran.
- 5558a4f: Fix `GhostCalendarGrid` dropping consumer attributes. A `class`, `style`, `id`, `data-*`, or `aria-describedby` set on the grid now reaches the `role="grid"` element, and the consumer class is merged with `ghost-calendar-grid`. The grid role, part hooks, and the heading label stay component-owned.
- 8641e2f: Fix `GhostCalendar` keyboard focus and month announcements. The grid keeps one tab stop when the visible month does not contain the focused date (after the previous/next buttons, a controlled `visibleMonth` change, or an initial month without `today`). `PageUp` / `PageDown`, with or without `Shift`, now stop at `minValue` / `maxValue` instead of dropping focus. `GhostCalendarHeading` no longer sets `aria-live`, so a month change is announced once. Non-button cells are no longer tab stops while the calendar is disabled.
- bc81c87: Fix how form controls take `GhostFieldControl` slot props and native attributes.

  - `GhostComboboxInput` no longer renders native `required`. Inside a required `GhostField`, a `multiple` combobox blocked form submission even with values selected. The input keeps `aria-required`. If a required field was the only thing that blocked an empty combobox, set `required` and `name` on `GhostCombobox`, whose hidden input owns native validation.
  - `GhostFieldDescription` is visible in server markup. A description placed before the control is also in the control's server `aria-describedby`.
  - `GhostSlider` puts `aria-describedby`, `aria-invalid`, and `aria-required` on its thumbs instead of the root, and no longer renders `invalid` or `required` attributes.
  - `GhostSlider` merges a string `style` instead of dropping it.
  - `GhostSwitch` no longer renders `invalid` or `required` attributes. `required` becomes `aria-required="true"`.
  - `GhostNumberInput` lets your `inputmode` replace the default `decimal`.

- 5367411: Declare `GhostFileUpload`'s keyboard contract on the root manifest (Enter and Space on the trigger and remove buttons, Tab and Shift+Tab across them) and record passed automated keyboard evidence on the root, `GhostFileUploadTrigger` and `GhostFileUploadItemRemove`. A new browser test covers Tab entry, Shift+Tab, and skipping disabled controls. No runtime behavior changes.
- bb22956: Document the remaining public members of `GhostForm`, `GhostBreadcrumb`, `GhostCodeBlock`, `GhostListbox`, `GhostGantt`, `GhostScheduler` and `GhostStepper`. Their exposed methods, slot props and `v-model` bindings now carry TSDoc and manifest descriptions taken from each component's spec, in place of generated placeholder text. No runtime behavior changes.
- 5294afd: Type fix for render functions that pass explicit type arguments to the headless `GhostSelect` and `GhostSlider`. `h(GhostSelect<true>, …)` now requires `multiple: true`, `h(GhostSelect<false, string>, …)` requires a string `defaultValue`, and `h(GhostSlider<true>, …)` requires `range: true`. Without those props the component already emitted a different payload at runtime (strings instead of `string[]`, `undefined` after a native form reset, or a number instead of a tuple) than the handler's type promised, so this rejects code that was already wrong rather than breaking the API. Templates, which infer these type arguments from the same props, and calls without explicit type arguments are unchanged. Types only; the exported value is still the same component at runtime.
- a0610dd: Align component manifests with the shipped markup. No runtime behavior or type changes.

  - Tabs: the renderless `GhostTabs` no longer lists a `root` part; `GhostTabsList`, `GhostTabsTrigger` and `GhostTabsContent` list their `list`, `trigger` and `content` parts and the trigger and panel `active` / `inactive` states. The themed `GhostTabs` manifest documents its props, slot and these hooks, and no longer claims an exposed `element`.
  - `GhostToggleGroup` and `GhostSegmentedControl` no longer list a `disabled` state the root never renders (group disabled is `aria-disabled`). The segmented control's `--ghost-segmented-*` variables are documented on the indicator part, where they are set, along with `data-indicator-visible`.
  - `GhostCard` documents its spotlight hooks as `data-interactive` and `data-interactive-state` (absent without spotlight) instead of `data-state` values.
  - `GhostField` lists the `required-indicator` part and drops the `control` part, which has no element. `GhostCombobox` lists the `closed`, `active` and `disabled` states and `data-highlighted`.
  - The themed `GhostContextMenu` and `GhostMenubar` manifests now describe their props, slots, parts, states and accessibility instead of a placeholder, and the headless `GhostContextMenu` no longer lists a `root` part.
  - The themed `GhostTabs`, `GhostRadioGroup`, `GhostSegmentedControl`, `GhostToggleGroup` and `GhostToolbar` manifests carry the same role, keyboard map and keyboard evidence as the headless components they wrap.
  - `GhostToastViewport` lists the new `toast-viewport/inline-section` example.

- 45d99a5: Fix focus handling in `GhostDropdownMenu`, `GhostContextMenu`, and `GhostMenubar`.

  - `Tab` and `Shift+Tab` from a dropdown or context menu move to the stop after or before the trigger. They used to continue from the end of the page, where the menu is portaled.
  - Pressing a non-focusable area outside a menu returns focus to the trigger instead of losing it to the page body.
  - A `select` handler that moves focus to another control keeps it there.
  - A primary press on a context menu's own trigger closes the menu, and a second right-click keeps keyboard focus in the menu. After a long press, the next right-click opens the menu again.
  - In a menubar with one enabled trigger, `ArrowLeft` and `ArrowRight` no longer move focus out of the open menu. When several menus start open, only the first stays open.
  - Dropdown and menubar menus take their accessible name from their trigger unless you pass `aria-label` or `aria-labelledby`. Context menus still need an `aria-label`.

- 2b2d1b6: Fix `GhostDropdownMenuTrigger` dropping a consumer `tabindex` or `role` on a native `<button>` or component host. A consumer value now wins on every host; without one, button and component hosts still get no added role or tab stop. `UseGhostContextMenuReturn` now types the `openAtPointer`, `pointerPosition`, and `virtualReference` members that `useGhostContextMenu` already returns.
- d7ac582: Complete the styling hooks in the `@ghostvue/vue` manifests for the Accordion, Collapsible, Drawer, Popover, Slider, Switch and RadioGroup families, checked against what each component renders. `GhostAccordionItem`, `GhostAccordionTrigger` and `GhostAccordionContent` now list their `data-part` and `data-state` values. Collapsible and accordion content list `data-animation="off"`. The drawer's `data-side` and `data-dir` are listed as attributes instead of a `side` value of `data-state`, which the drawer never rendered. Popover content lists `data-placement`, and slider thumbs list `data-thumb-index`. No runtime behavior changes.
- 378f661: Fix the `placement` slot prop of the `GhostPagination` `ellipsis` slot. It was assigned by order, so a single gap after the current page (page 1 of 20) reported `start`. It now reports the side of the current page the gap is on: `start` before it, `end` after it. `getPaginationRange` returns the same corrected `placement`.
- c174712: Fix keyboard focus movement for the default `portal: true` on `GhostPopoverContent` and `GhostHoverCardContent`: portaled content now takes the place right after its trigger in the `Tab` order, as inline (`portal=false`) content already did. `Tab` from the last stop of an open popover moves to the control after the trigger instead of leaving the page, `Shift+Tab` from the first stop returns to the trigger, and the popover stays open. Links and buttons inside a default hover card are now reachable with `Tab` from the focused trigger. Menus and `GhostSelect` share the same trigger-neighbor logic and now move focus to that neighbor without `preventScroll`, so an off-screen next control is revealed. No public API changes.
- e56fdc6: `GhostPortal` no longer throws `Cannot read properties of null (reading 'insertBefore')` after mount when a selector `to` matches nothing, or matches an element rendered later in the same tree without `defer`. The content now stays inline and development builds log `GHOST123` with the selector. This also applies to every overlay's `portalTo`.
- e2c7fa3: `GhostCollapsible`, `GhostCombobox`, `GhostCommandPalette`, `GhostContextMenu`, `GhostDatePicker`, `GhostDialog`, `GhostDrawer`, `GhostDropdownMenu`, `GhostHoverCard`, `GhostPopover`, `GhostSelect`, `GhostToastProvider` and `GhostTooltip` render no element, so a `class`, `style` or other attribute passed to them is dropped. In development each now logs one [GHOST124](https://github.com/zprue743/ghostvue/blob/master/docs/warnings.md#ghost124) warning per instance that names the dropped attributes and the parts to put them on, or says to wrap the root in an element, like `GhostTabs` does with GHOST122. Before, most of these roots logged Vue's generic extraneous-attributes warning, and `GhostSelect` and `GhostCombobox` dropped the attributes silently. The same applies to the themed roots, which forward attributes to the headless ones. Production behavior is unchanged.
- 0d97938: Fix the Tab stop of `GhostTabs`, `GhostToggleGroup`, and `GhostSegmentedControl` after a DOM change. When focus had left the list or group, adding or removing an item, or a `disabled`, `aria-disabled`, `hidden`, `inert`, `aria-hidden`, or `style` change inside it, moved the stop back to the last focused item instead of the selected one. `useRovingFocus` now keeps its remembered stop only while focus is inside the container or while that stop still holds `tabindex="0"`, so the reset to the selection holds and a `GhostToolbar` still returns to its last focused item.
- 70393ad: `GhostScheduler`'s `PageUp` and `PageDown` now page by the hour size the timeline is drawn with when `--ghost-scheduler-hour-size` uses a unit other than pixels or a `calc()`. They measure it the way a drag does instead of reading the number at the start of the raw value, which paged `3rem` as 3 pixels and fell back to 48 pixels for a `calc()`. They still page by 48 pixels per hour when the variable does not resolve.
- 6053844: Document every public prop, `v-model` binding, event, slot prop, and template-ref member of `GhostScrollSpy`, `GhostTree`, and `GhostCommandPalette` in their TSDoc, so editor hovers and component manifests describe what each member does. No runtime behavior changes.
- 24223af: Fix `Tab` and `Shift+Tab` from an open `GhostSelect` list. They close the list without selecting and move to the stop after or before the trigger. They used to continue from the end of the page, where the list is portaled, and focus was lost to the page body.
- e56fdc6: `GhostTable` with `containHorizontal` and a `GhostTableCaption` now names its scroll region with `aria-labelledby` in server HTML and in the first client render, instead of only after mount.
- 0946ca7: Themed component manifests in `@ghostvue/themes` (and its published `manifest.json` collection) now carry a `spec` link to the approved headless spec they wrap, and the `@ghostvue/vue` `GhostSegmentedControlIndicator` manifest links the segmented control spec. No component `status`, runtime behavior or type changes.
- 0d97938: Fix two `GhostToolbar` keyboard and naming defects.

  - A fallthrough `aria-label` now names the toolbar when the `label` prop is unset; it used to be dropped, leaving the toolbar unnamed. `label` still wins when both are set, and `useGhostToolbar`'s `rootProps` leaves `aria-label` out instead of binding `undefined`.
  - Arrow, Home, and End now move focus off a native checkbox item (for example a `GhostCheckbox`) and other button-like inputs (`button`, `submit`, `reset`, `image`, `color`, `file`). `useRovingFocus` used to leave those keys to every `<input>`, so arrows could reach a checkbox but not leave it. Text-entry, number, date and time, range, and radio inputs, `<textarea>`, `<select>`, and `contenteditable` keep the keys. This applies to every composite built on `useRovingFocus`.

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
