# @ghostvue/themes

## 0.11.0

### Minor Changes

- 327743d: A themed `GhostButton`, or a `GhostLink` with `appearance="button"`, that has only `aria-disabled="true"` now looks disabled. Use it for an unavailable button that must keep focus; your click handler still has to ignore the press. Loading buttons look as before. The move buttons of `GhostTransfer` follow. Remove your own workaround, such as `data-state="disabled"` on the button or CSS that dims `[aria-disabled='true']`.
- ff9fc23: 34 more components move from `experimental` to `beta`: `GhostAlertDialog`, `GhostAvatarGroup`, `GhostBulletChart`, `GhostCarousel`, `GhostCitation`, `GhostColorPicker`, `GhostColorSwatch`, `GhostComboChart`, `GhostCopyButton`, `GhostDateTimePicker`, `GhostEditable`, `GhostFieldset`, `GhostFloatingActionBar`, `GhostFormErrorSummary`, `GhostIcon`, `GhostInputGroup`, `GhostMention`, `GhostMeter`, `GhostNavigationMenu`, `GhostNavigationShell`, `GhostPasswordInput`, `GhostPieChart`, `GhostPinInput`, `GhostPromptComposer`, `GhostRating`, `GhostReasoning`, `GhostSparkline`, `GhostSplitter`, `GhostTag`, `GhostTimePicker`, `GhostToolCall`, `GhostTour`, `GhostTransfer` and `GhostTreeSelect`. Their parts and themed versions move with them. Nothing changes in how they work. From now on, a breaking change to one of them comes with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No screen reader review was done for this step.

  `GhostScheduler` stays `experimental` because its contract is still changing. `GhostBarChart`, `GhostBoard`, `GhostDiff`, `GhostHeatmap` and `GhostScatterChart` stay `experimental` because their specifications ask for manual checks first.

  The manifest of the themed `GhostSplitter` now lists `unsplit`, which the component already accepted.

- a034661: `defineTheme` takes exact values for 66 more tokens through `overrides`: type sizes, weights and line heights, easings and springs, hover and press strength, slider tracks, glass, the four chart series colors and more. They are checked like the colors before them. `DefineThemeError` has a new `failures` list with every wrong value, or with every pair of colors that is too close and its contrast ratios, so a theme editor can mark each control. Themes that use neither generate the same CSS as before, apart from the darker dialog surface described below.
- d8f4f47: `defineTheme` takes exact button colors: `action.primary.bg`, `action.neutral.bg` and `action.danger.bg` for the fill, and `.fg` for the label. A bright brand color such as `#f97316` can now be the color of a solid button, badge or checked box. The label, hover and active colors follow it, and links and outlines keep a readable shade where the fill is too bright for text. Themes that don't set them look the same.

### Patch Changes

- d43367e: Pages with many elements get their styles faster again. In 0.10.0 a week of 600 Scheduler events took about 8% longer to appear than in 0.9.0, and long tables and data grids up to 5%. A browser now skips the rules of components that a page doesn't have. Nothing looks different.
- 6b413c9: With the Scheduler and Gantt recipes, Cancel in the editor is now a quiet outline button, so Save stands out. It was a solid button, and the brightest thing in the dialog in dark mode. Close, which replaces Cancel in the Scheduler while a request is open, looks the same.
- ce51328: A small `GhostKbd` keeps room around longer keys such as Shift and Enter in compact density. `GhostButton` logs `GHOST295` in development when it gets `as`, `href` or `to`, and names `GhostLink` with `appearance=\"button\"` instead. `GhostInteractiveSurface` accepts a readonly array in `effects`, so a list declared `as const` can be bound.
- 8a5fa6d: Danger text now has at least 4.5:1 in dark dialogs, drawers and the command palette. An outline or ghost `GhostButton` with `tone="danger"` had about 4.3:1 there. The dark value of `elevation.4.bg`, which these surfaces use, is slightly darker: `#2d333b` instead of `#323840` in the default theme. Themes from `defineTheme` get the same change when you generate them again, unless they set `elevation.4.bg` themselves.
- d8f4f47: `defineTheme` makes a theme from every valid status color. A few, such as `warning: '#f0c16f'`, gave light and dark mode the same border color, and the call threw an error that named no input.
- 018f306: Prepared for Vue 3.6: Ghost X-Ray no longer stops with an error when a component sits inside a Vapor component. Checked with Vue 3.6.0-rc.21.
- 75851af: A Scheduler event in a narrow lane can use the space down to its end edge for the last line of its time. In compact density on a small screen, a time such as "8:30 AM to 10:30 AM, 2 hours" no longer loses its last word until the event has focus. Reschedule keeps its place.
- 6b413c9: With the Scheduler recipe, no word of a narrow event is cut off at the side any more. A word that is wider than its lane, such as "Overlaps" beside two other events, now breaks. Titles still end in an ellipsis, and buttons stay whole.
- dc40e48: The component manifests now describe the models, slot props and exposed members that had generated placeholder text.
- Updated dependencies [ff9fc23]
- Updated dependencies [36e66d1]
- Updated dependencies [8ff0573]
- Updated dependencies [2a8a8f8]
- Updated dependencies [ce51328]
- Updated dependencies [9dcb8cd]
- Updated dependencies [6b413c9]
- Updated dependencies [018f306]
- Updated dependencies [dc40e48]
  - @ghostvue/vue@0.11.0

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
- b3750c8: `defineTheme` takes `chartScaleHue` (`--chart-scale-hue` in the script), an OKLCH hue or a color that gives its hue. The five heatmap shades, `--ghost-chart-scale-0` to `-4`, move to that hue and keep their contrast, so a brand in warm colors no longer has blue heatmaps. Without it the generated CSS is unchanged.
- f271700: Warn in development when `GhostInlineAlert` gets content outside its named slots (GHOST290), or has neither a title nor a message (GHOST291). Such an alert showed an empty box without any hint. An alert with `announce="status"` or `"alert"` may still start empty.
- 9481f28: People can link two tasks of a `GhostGantt` by dragging from the start or finish of one to
  another. Pass `startDependency` to turn on the handles. It gets the two tasks and the type of the link,
  which your app adds to `dependencies` or refuses. The handles need a pointer, so also offer
  a form that adds a link. The guide has an example with one. The Gantt recipe styles the
  handles and the dashed line. New type: `GanttDependencyDraft`.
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
- d81d5a8: Style the data table's new column handle, pinned columns and header controls. `GhostDataTableColumnResizer` has a 24px pointer area, 44px for touch, and shows hover, focus and dragging. Pinned cells keep an opaque background in hovered and selected rows, in dark mode and with a sticky header.
- c82c9e4: `defineTheme` takes `print: 'light'` (`--print light` in the script). A theme made with it prints the light palette whatever `data-ghost-mode` is set, so an app with a mode switch no longer prints light text on white paper. Without it the generated CSS is unchanged.
- 4ebe107: `GhostDatePickerContent` and `GhostTimePickerContent` publish the room they have as
  `--ghost-date-picker-available-height` and `--ghost-time-picker-available-height`, so
  that your own CSS can cap them. If you copied the private
  `--_ghost-date-picker-available-height` or `--_ghost-time-picker-available-height`
  from a theme recipe, rename it. Update both packages together.
- b2cf376: A parent can clear `GhostRadioGroup` by setting its model to `undefined`. No radio is
  checked then, the form submits nothing and GHOST001 is not reported. Before, the last
  radio stayed checked. This is a visible change for an app that sets `undefined` and
  relied on that.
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
- e31b579: The themed `GhostSplitter` takes `unsplit` too. Its panels stop being scroll areas while it is set, so the page scrolls.
- 433fe63: Spinners, loading buttons and progress without a value now turn at 700ms for every motion intensity above 0, instead of turning faster when an app lowers `--ghost-motion-intensity`. They still stop at 0. The band of an `active` progress bar moves evenly. A theme made with `defineTheme` needs its CSS generated again.
- d58e4c1: The line and bar chart recipes give a link in the values table the size of the button it
  replaces, and keep its underline.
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

### Patch Changes

- ec0ddef: Keep a space between swatches and series names in the line and bar chart recipes in compact density. The other densities get 4px more.
- 6dc5209: End long lists, menus and pickers 8px before the window edge, so they do not look cut off. This covers the select, combobox, mention, tree select, dropdown menu, context menu, menubar, date picker and time picker. The published height properties do not change.
- 3948ce3: Long lists open and update a little faster with the button recipe on the page: the browser
  no longer looks for a loading `GhostButton` around every single element.
- 90020d1: An opt-in recipe, such as `recipes/scheduler.css` or `recipes/data-grid.css`, now looks
  the same whether it loads before or after `default.css`. Before, the file that loaded
  last won, and every import from `@ghostvue/themes` loads `default.css`.

  If your app imports an opt-in recipe first, you see a visible change: the rules it lost
  now apply. For example, the date input and its calendar button in the Scheduler editor
  share one row, a grid cell of a column with `align: 'end'` is right-aligned, and the
  toggle of a board column stays in view.
  `default.css` moved to the layer `ghostvue-theme.default`. Your own CSS outside
  `ghostvue-theme` still wins, and rules that you put directly in `ghostvue-theme` now win
  over `default.css` in any order too.

- 17828ac: The descriptions of `GhostDialogClose`, `GhostDrawerClose` and `GhostPopoverClose`
  now say that the close part has no themed look of its own, and that
  `:as="GhostButton"` gives it one. Nothing renders differently.
- 1d3e61c: In forced colors (contrast themes), muted and subtle text now uses the normal
  text color instead of the disabled gray, so descriptions, hints and table
  headings no longer look disabled. Disabled parts, placeholders and empty field
  values stay gray. This also applies to themes made with `defineTheme`.
- ce138ff: Keep the empty PIN input caret blinking in apps built with Vite 5, whose CSS minifier dropped the animation rule's selector.
- 61347cf: Keep text readable under Spotlight in the `vibrant` theme and in themes made with `interactivity: 'expressive'`. The glow keeps its large size, and its peak opacity goes from 0.75 to 0.32, so it looks lighter. Muted text went down to about 2.5:1 before. To get the old look, set `--ghost-interactive-spotlight-opacity: 0.75` and check the contrast of your text.
- 06154ce: `GhostLineChart` draws the labels of reference lines, bands and marked points over the
  series, with an outline, so they stay readable where a series runs through them. The
  lines and bands stay behind the series. The outline is `Canvas`, and the theme's surface
  color with `recipes/line-chart.css`. If the chart is on another background, such as a
  raised card or a dark page without `color-scheme`, set it in your CSS:
  `.my-chart [data-ghost-line-chart] text[data-reference-index] { stroke: … }`, where
  `.my-chart` is an element around the chart, and set it back to `Canvas` in forced colors.
  If you copied the styles of an example, copy its two new rules for
  `text[data-reference-index]`. In the drawing, these labels now come after the series.
- 5c8f66b: Keep subtle text readable under Spotlight. On a surface or card with Spotlight, `--ghost-text-subtle` now has the color of `--ghost-text-muted`, also at rest. Over the glow it went down to 4.2:1 in the default theme and 3.9:1 in `vibrant` before. To keep the old color, set `--ghost-text-subtle: inherit` on the surface and check its contrast.
- 70026cf: `recipes/scheduler.css` no longer lets a long time hide the Reschedule button of an event
  in a lane under 20rem, or cuts the last line of that time in half. The time ends after a
  whole line and leaves room for a button, if at least two lines of it still show. Focus
  on the event shows all of it.
- e247200: `recipes/scheduler.css` no longer cuts the Reschedule and Select buttons of an event
  in half under a title of one line. In a wide lane the buttons now stand beside the text.
  In a lane under 20rem, a button that does not fit whole below the text is left out until
  the row has focus. In an event with a rejected or pending move, the reason and the time
  now have a line of their own, and in a lane under 20rem the overlap note shows with focus
  only.
- 86f09aa: In forced colors (contrast themes), the selected segment of a themed
  `GhostSegmentedControl` and a pressed themed `GhostButton` (`aria-pressed`) are
  filled with the system highlight color. Before, only the text color told the segment
  apart, and a pressed button looked like the others. A disabled selected segment is filled with the disabled gray.

  A loading `GhostButton` no longer shows its label under the spinner there.

- e247200: A themed `GhostKbd` cap with one narrow character, such as `/`, is now at least as wide
  as it is tall, and its text is centered. Longer keys keep their padding.
- ec0ddef: Keep spinners and progress loops at the default pace in a `defineTheme` theme with a lower `motionIntensity`, which made them faster. Progress bar updates keep the default pace too. Generate your theme's CSS again to get the fix.
- Updated dependencies [4a693cd]
- Updated dependencies [fef54cb]
- Updated dependencies [dcf7bda]
- Updated dependencies [0e5a88d]
- Updated dependencies [221d89b]
- Updated dependencies [4976cfb]
- Updated dependencies [4f7b027]
- Updated dependencies [4f7b027]
- Updated dependencies [1632857]
- Updated dependencies [9481f28]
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
- Updated dependencies [9481f28]
- Updated dependencies [4ebe107]
- Updated dependencies [b2cf376]
- Updated dependencies [06154ce]
- Updated dependencies [9c888d6]
- Updated dependencies [fef54cb]
- Updated dependencies [fef54cb]
- Updated dependencies [fef54cb]
- Updated dependencies [c1b0041]
- Updated dependencies [4210564]
- Updated dependencies [1aafb89]
- Updated dependencies [433fe63]
- Updated dependencies [76b20e9]
- Updated dependencies [e31b579]
- Updated dependencies [b53ae5d]
- Updated dependencies [433fe63]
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

## 0.9.0

### Minor Changes

- ebaf293: Add `GhostAlertDialog`, a confirmation that runs its own action: `<GhostAlertDialog title="Delete workspace?" description="This cannot be undone." confirm-label="Delete workspace" :action="deleteWorkspace">`. It waits for the promise your action returns, ignores a second press, and can't be closed by the user meanwhile. When the action fails, the dialog stays open, says so and can be retried. Focus starts on Cancel, and `returnFocus` sends it somewhere useful when the action removed the button that opened the dialog. `GhostDialogContent` with `role="alertdialog"` works as before.
- 1acd766: Added an `icon` slot to `GhostInlineAlert`. The icon gets its own column, so long text does not wrap under it, and it is hidden from assistive technology. In the themed alert, a button in `actions` with `data-part="close"` now sits in the top corner.
- ebaf293: Add `GhostAvatarGroup`, a short row of overlapping avatars with a count of the rest: `<GhostAvatarGroup aria-label="Project members" :items="members" :max="4" />`. Screen readers get a list with every shown person's full name and "3 more" instead of initials and "+3". Pass `total` when only some of the people are loaded, and use the `item` and `overflow` slots for links or a popover with everyone else. Adding or removing someone keeps the others in place, so their photos don't load again.
- 1acd766: Added `dot` to the themed `GhostBadge`: a filled circle whose slot text is read but not shown. Added `data-layout="corner"` to `@ghostvue/themes/recipes/layout.css`, which puts a badge, a dot or another small element on the corner of a button or an avatar. `data-layout-corner` picks the top or the bottom corner, and `--ghost-layout-corner-inset` moves it inward.
- b237c56: `GhostBoard` can collapse its columns. With `v-model:collapsedColumns` or `defaultCollapsedColumns`, every column gets a toggle after its heading, and a collapsed column renders only its heading, count and toggle. It stays a destination for Move to… and dragging, nothing expands by itself, and focus that would be on a hidden card goes to the toggle. `messages.columnToggle` and `messages.columnToggleContext` name the toggle. They are new required members of `BoardMessages`: the `messages` prop takes any part of it, but code that builds the whole object has to add them. Without either prop, the markup does not change. The opt-in `recipes/board.css` styles the toggle, makes a collapsed column as narrow as its heading, and shows a drop on its frame. A new `board/columns` example, also served by `get_examples`, collapses columns and changes their order with buttons in the column footer.
- 3eb1d92: `GhostBreadcrumbLink` goes through the `resolveLink` of `GhostConfigProvider`, like `GhostLink`. It applies to a link with a plain `href` and no own `as`, also inside `GhostBreadcrumbEllipsis`; `as="a"` keeps one link native. An ancestor is never marked as the current page unless you set `aria-current` on it. Following a link in the ellipsis list now closes the list and returns focus to the ellipsis.
- 173eb5d: `GhostCalendarMonthSelect` and `GhostCalendarYearSelect` go in the calendar header in place of the heading, so a date many years back is two choices away. Both are native selects, follow `minValue`, `maxValue` and `locale`, and also work inside `GhostDatePickerCalendar`.
- 173eb5d: `GhostCalendar` has `selection-mode="multiple"` for several single dates, such as days off. Activating a day adds or removes it, and `v-model` holds a sorted `CalendarDate[]`. The slot and `useGhostCalendar` report an array in this mode only. `GhostCalendarSelectionMode` gains `'multiple'`, so an exhaustive `switch` or a `Record` over it needs the new case.
- 173eb5d: Add `GhostCarousel`, which shows one slide of a set at a time with buttons and native swiping. Slides out of view cannot take focus, the current one is kept by its value when the list changes, and optional autoplay has a pause button and stops as soon as someone uses the carousel.
- b237c56: `GhostLineChart` and `GhostBarChart` have ready-made stylesheets: `@ghostvue/themes/recipes/line-chart.css` and `@ghostvue/themes/recipes/bar-chart.css`.

  They are opt-in. Import one next to your theme and put the chart inside `.ghost-theme` or `.ghost-themed-scope`. Colors follow the palette and color mode, and your own CSS always wins. `--ghost-line-chart-plot-height` and `--ghost-bar-chart-plot-height` change the height, and `--ghost-bar-chart-rows` gives a horizontal chart the height for its rows.

- b8d75c2: A `GhostChatMessage` with `status="streaming"` now shows a thin bar after its last character, so a reply that pauses does not look finished. It does not blink, moves no text, and is neither read out nor copied. If your app draws its own caret on the bubble's `::after`, check how the two look together. The chat message page has the CSS rule that turns the new one off.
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
- 63ae59f: `defineTheme` now runs in the browser too, for theme editors and live color previews. Import it from `@ghostvue/themes/define/browser`. The same input gives the same theme, and the same errors, as `@ghostvue/themes/define` in Node. Apps that do not import it ship nothing extra.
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
- b40e16c: Text fields and select triggers have a clearer edge in light mode. Their resting border now reads the new token `control.border` (`--ghost-control-border`), which is at least 3:1 on the page in every palette and mode. It was about 1.7:1. Dark mode looks the same.

  This covers input, textarea, select, combobox, number input, date and time picker with their buttons, input group, password input, PIN input, tags input and prompt composer. Hover, focus, invalid and disabled borders are unchanged.

  If your theme sets `--ghost-border-default` or the `border.default` override to color these borders, set `--ghost-control-border` or the new `control.border` override of `defineTheme` too. To keep the old look, set `--ghost-control-border: var(--ghost-border-default)`.

- 173eb5d: Add `GhostFormErrorSummary`, which lists every error of a `GhostForm` after a failed submit, takes focus, and links each entry to its field. A form without a summary still focuses its first invalid control.
- 27df64d: `GhostGantt` shows all four dependency types: `finish-to-start`, `start-to-start`, `finish-to-finish` and `start-to-finish`. The text of each row and the connector name the same two edges. The new `lagDays` on a dependency adds "2 days lag" or "1 day lead" to the text; the chart never checks or moves a date by it.

  `GanttDependencyType` grows from one member to four, so a `switch` or `Record` that must cover every member no longer compiles until you add the others. If you replace the `dependencyBefore` or `dependencyAfter` message, read `dependency.type` before you supply other types. A dependency with an unknown `type` was described as finish-to-start; now it is left out, with a warning in development. Connectors have a `data-type` attribute, and the Gantt recipe draws each type.

- 27df64d: `GhostGantt` can show weeks, months and quarters. Set the new `timeScale` prop (type `GanttTimeScale`) from your own control; the default stays `day`. The bar of the focused row, or the date in the middle, keeps its place when the scale changes. Bars can be dragged by days and weeks; in the month and quarter scales, use Edit dates.

  The root now has a `data-time-scale` attribute, and `messages.quarter` sets the quarter labels. It is a new required member of `GanttMessages`: the `messages` prop takes any part of it, but code that builds the whole object has to add it. The Gantt recipe has a day width for each scale. If you set `--ghost-gantt-day-width`, your width applies at every scale.

- 27df64d: `GhostGantt` shows non-working days, progress and baseline dates.

  - `isNonWorkingDay` answers for one date. The chart shades those days in the day and week scales and counts the working days of each span. Dragging and Edit dates still accept every date.
  - `progress` (0 to 100) and `baseline` on a task are drawn with its bar.
  - The row's description starts with the three as text, such as "3 working days. 40% complete. Baseline June 3 to June 4, 2 days." The new `taskDetails` message (context type `GanttTaskDetailsContext`) replaces it.

  The chart now reads `progress` and `baseline` from your task records. If a record already has a field with one of these names, the chart starts to show it: a `progress` of 0.4 reads as "0% complete". A type that extends `GanttTask` with another type for one of them no longer compiles. Rename your field, or map your records before you pass them.

- 173eb5d: New component: `GhostColorPicker` is a form field for one color. People pick a named swatch, move sliders or a color area, or type a hex value, and your app always gets the same lowercase hex text. It works fully with the keyboard, submits and resets like a `GhostSelect`, can add an opacity slider with `alpha`, and can stay visible without a trigger.
- ebaf293: New component: `GhostColorSwatch`, a small chip that shows one color. It takes a CSS color or a custom property name, so it can follow the theme. With an `aria-label` it is announced as a named image. Without one it is hidden from screen readers, for use beside visible text. The themed swatch comes in three sizes and shows a checkerboard behind transparent colors.
- ebaf293: New component: `GhostEditable` shows a short text, such as a page title, that turns into a text field in place. `Enter` or leaving the field saves, `Escape` restores the text, and focus returns to where it was. With `commitOn="action"` it waits for Save and Cancel buttons instead. `validate` can refuse a draft, and `cancel` reports a draft that was lost, for example because the value changed elsewhere. It fits inside a heading and submits in native forms.
- 173eb5d: New component: `GhostMention` offers suggestions while someone writes in a text field, such as people after `@`, topics after `#` or commands after `/`. Choosing one replaces only the trigger text at the caret, and one undo restores it. `Enter` does not send a chat message while a suggestion is highlighted, and results that arrive late cannot be chosen by key. The field is a `GhostTextarea`, a `GhostInput` or your own component.
- ebaf293: New component: `GhostRating` collects a score on a scale of up to ten steps, or shows one, including an average such as 3.5. Each step is a native radio, so arrow keys, forms, `required` and reset work as in a radio group. `clearable` lets people take a score back, and `readonly` turns the control into one named image that still submits. The themed rating draws stars in three sizes, and the `item` slot takes your own mark.
- 3f0da77: New component: `GhostTag`, a short label with an optional remove button, for applied filters, selected recipients and assigned topics. The button is named after the tag's text, and Enter, Space, Delete and Backspace each ask for one removal, however long the key is held. `GhostTagGroup` puts the tags in a named list and moves keyboard focus to the next tag when the focused one is removed. The themed tag takes the variants and tones of `GhostBadge`.
- ebaf293: New component: `GhostTransfer` assigns items by moving them between two visible lists, such as available and granted permissions. People mark items with the keys of `GhostListbox` and move them with `Enter` or the Add and Remove buttons. Focus stays in place, a screen reader hears the result, and a filter never moves items it hides. The target values work with `v-model`, native forms and `fieldset disabled`.
- 173eb5d: New component: `GhostTreeSelect` is a form field for one choice from a hierarchy, such as a category, a folder or a team. The closed field looks and submits like a `GhostSelect`. The open one has a search field and a tree. A search finds items in closed branches and then puts the tree back as it was. Branches can load their children when they are opened, results can come from a server, and `leaf-only` limits the choice to items without children.
- b237c56: The themes have five shades for a heatmap, `--ghost-chart-scale-0` to `--ghost-chart-scale-4`, each with a text color, such as `--ghost-chart-scale-0-text`. Neighboring shades have a contrast of at least 1.7:1 and text on a shade has at least 4.5:1, in light and dark mode. They are the same in every palette and in themes from `defineTheme`.
- e0c4cd8: `GhostTooltip` and `GhostHoverCard` take `disabled`. It turns off the tooltip or card and leaves its triggers alone, so buttons still click and links still navigate: `<GhostTooltip :disabled="!collapsed">` for a navigation rail that shows its labels when open. Turning it on closes an open one at once, and focus inside a hover card goes back to its trigger.
- ebaf293: Add `GhostInputGroup` and `GhostInputGroupText`, which put a prefix, a unit or a button in the same frame as a text input. The input's description lists the texts before the hint and the error, and pressing a text focuses the input. `GhostInput` is unchanged.
- 59254d5: Add `lazy` to `GhostTabsContent`, `GhostCollapsibleContent` and `GhostAccordionContent`: `<GhostTabsContent value="usage" lazy>`. The panel's content is created when the panel is first selected or opened and kept after that, so a dashboard with a chart on each tab builds only the charts that are looked at. The panel element is always rendered. Without `lazy` nothing changes. The Tabs guide has two new examples: tabs that open and close, and tabs in the address.
- ebaf293: Select and combobox lists now fade out when they close, like popovers and menus. The value, form data, focus and ARIA still change right away. A combobox list keeps the options it showed while it fades, so it no longer changes length when a choice changes the query. A test that expects a list to be hidden right after it closes must wait for it. Without exit motion in your CSS nothing changes.
- 20292f6: Dropdown menus, context menus, menubars and submenus now fade out when they close, like popovers. Focus, events and ARIA still change right away, and a closing menu can no longer be clicked. Moving to the next menu in a menubar, or to a sibling submenu, swaps them without a fade. A test that expects a menu to be gone right after it closes must wait for it. Without exit motion in your CSS nothing changes.
- e0c4cd8: Themed menus look different: in `GhostDropdownMenu`, `GhostContextMenu`, `GhostMenubar` and their submenus, a checked checkbox item now shows a check, a checked radio item a dot, and a submenu trigger a chevron. Labels of checkbox and radio items move in by one icon, checked or not. If your app draws its own mark, put it in a direct child with `data-part="item-indicator"`, or `data-part="expand-indicator"` on a submenu trigger, and the default one goes away. To remove a mark, set `content: none` on the item's `::before` or the submenu trigger's `::after`. If your app already paints that pseudo-element, remove its rule. Headless menus do not change.

  `GhostDropdownMenuItem`, `GhostContextMenuItem` and `GhostMenubarItem` take `tone="danger"` for an item that deletes or cannot be undone. Its text keeps enough contrast while the item is hovered.

- b237c56: `GhostBreadcrumb`, `GhostDatePicker`, `GhostNavigationShell`, `GhostNumberInput`, `GhostPagination` and `GhostStepper` take `messages` for their built-in names and texts, and `GhostConfigProvider` has a key for each of them. Their single-string props, such as `next-label`, still work and win over the same message. A date picker error that is already on screen now follows a new language.
- ebaf293: Add `GhostMeter` and `useGhostMeter` for a measurement inside a known range, such as storage used or a battery level: `<GhostMeter :value="47" :max="50" :low="35" :high="45" :optimum="0" aria-labelledby="storage" />`. `low`, `high` and `optimum` work as on the native `<meter>` and pick the color of the themed bar. `valueText` can be a function, so the announced text can say the real number and the level. A value that can't be measured shows an empty track instead of a wrong `0`. Use `GhostProgress` for tasks that finish.
- b237c56: Add `GhostNavigationMenu`, a row of site links in which some items open a panel with more links. Panels open on hover, click and with the keyboard, the pointer can cross other items on its way to a panel, and links stay links for screen readers. With `orientation="vertical"` it fits a drawer on narrow screens.
- 3eb1d92: `GhostNavigationShell` takes `defaultOpen`, the initial state of its drawer when `open` is omitted. It opens after the shell mounts in the narrow layout and does nothing in the wide one.
- ebaf293: Improve `GhostNumberInput`:

  - Set `out-of-range="keep"` to keep a typed number beyond `min` or `max`, so that your form can explain it. The default still commits the nearest bound.
  - Use the `decrement` and `increment` slots for your own icons in the buttons.
  - Holding a button repeats the step.
  - A step no longer moves a value the wrong way. With `max` at 100 and a value of 150, Increase gave 100; now it does nothing, and Decrease gives 100.

- c6f3774: Themed dialogs and drawers can keep their title and buttons in view while the content scrolls. Put `data-part="body"` on the element that should scroll and `data-part="footer"` on the one that holds the buttons, both as direct children of `GhostDialogContent` or `GhostDrawerContent`. Give the body a role and a name, and `tabindex="0"` when it holds only text. In a window lower than `30rem` the surface scrolls as a whole, as before. If a direct child already has one of these attributes, it gets the new layout; your own rules still win.
- 3eb1d92: `GhostPagination` can show your own icons and can be made of links. The `first`, `previous`, `next` and `last` slots replace the arrow glyphs and keep the accessible names. `getPageHref` takes a page number and returns its address: every control is then a link that opens in a new tab, can be shared and works with Back. Links go through the `resolveLink` of `GhostConfigProvider` where one is set, emit no `update:modelValue`, and mark only the current page. Without these the pager renders the same buttons as before. If your own CSS selects `button` inside the pager, add `a` when you use links.
- ebaf293: Add `GhostPasswordInput`, a password field with a button that shows and hides the text. The value and the caret stay in place, and the text is hidden again before the form's own `submit` listeners run. `useGhostPasswordInput` gives the same behavior for your own markup.
- ebaf293: Add `GhostPinInput`, a field for a sign-in code or PIN that is one native input drawn as a row of cells. Pasting `123-456` and phone autofill fill the whole code, and `complete` fires once when the person fills it. `useGhostPinInput` gives the same behavior for your own markup.
- 1acd766: Added a ring shape for `GhostProgress`. Import `@ghostvue/themes/recipes/progress-ring.css` and set `data-shape="ring"`. `GhostProgress` also has a default slot for text inside such a shape, with `percent`, `value` and `max`, and sets `--ghost-progress-value` on its root for shapes you draw yourself.
- ebaf293: Add `GhostPromptComposer`, `GhostPromptComposerInput`, `GhostPromptComposerSubmit` and `GhostPromptComposerStop`, a chat input that owns one draft of text and files. It sends each draft once, keeps the next draft while a reply is on its way, and shows Stop as a button of its own. Files can be chosen, dropped or pasted, and the existing file upload parts work inside it. The `prompt-composer/mentions` example, also served by `get_examples`, suggests documents and commands while someone writes.
- ebaf293: Add `GhostReasoning`, a disclosure for the short progress summaries an assistant shows while it works. It is open while they stream in, closes when the work is complete, and leaves the open state alone once the reader has opened or closed it. It never hides content that has keyboard focus. `useGhostReasoning` gives custom markup the same rules.
- 173eb5d: `GhostScheduler` gains three optional additions. `shadedIntervals` draws labeled spans behind the events, such as closed hours, lunch or holidays (part `shaded-interval`), and lists them as text after the zone label (part `shaded-list`), visible with the agenda and visually hidden with the timeline. They are display only, so events can still be moved there. New `SchedulerMessages` members: `shadedIntervals` and `shadedInterval`. The exposed `scrollToTime(instant)` puts an instant at the top of the timeline, or its day at the top of the agenda, without scrolling the page or moving focus; an app that implements `SchedulerExposed` itself, for example in a test double, needs the new method. `defaultSelectedEvents` turns selection on without binding `selectedEvents`. A new development warning, GHOST111, reports a shaded interval that does not end after its start. Without the new props, markup does not change. The scheduler recipe draws shaded times as a hatch, in forced colors too.
- 2864a4d: `GhostScheduler` gains the optional `resizable` prop: `true`, or a function that says which editable events can change their length. An allowed event gets an end edge to drag on the timeline (part `end-edge`) and a Duration in minutes field in the editor (`data-scheduler-part="duration-field"`), and its request can change `proposed.end`, so save `proposed.end` when you turn it on. Lengths are elapsed time, so an end dragged across a clock change follows it. A row with an edge carries `data-resizable`, and a row whose end is dragged carries `data-gesture="resize"` beside `data-state="previewing"`; both join the protected `data-*` names that `eventAttrs` cannot set. New `SchedulerMessages` members: `fieldDuration`, `durationUnreadable`, `resized` (announced after an accepted request that kept the start) and `resizeCanceled`. Two English defaults change because they named only a move: `requestFailed` now reads "Workshop was not changed. Try again." and `reviewDraft` "Review your changes and save again." Applications that set their own texts are not affected. Without `resizable`, markup and requests do not change. The scheduler recipe styles the end edge, hides it in blocks shorter than 48 pixels, and draws it in forced colors.
- b237c56: `GhostScheduler` gains `startCreate`. With it, people can draw a time span on an empty part of the timeline, with a mouse, a pen or a touch hold, and the app is called once with the snapped `SchedulerInterval` to open its own form. The scheduler still creates nothing. Drawing needs a pointer, so an app that passes `startCreate` must also have a control, such as a New appointment button, that opens the same form. The span is shown while it is drawn as a new part, `draft-interval`, which the scheduler recipe draws with a dashed outline, in forced colors too. Without the new prop, markup and behavior do not change.
- e378f1d: The highlight of the themed `GhostSegmentedControl` slides and resizes on the gentle spring, and stays inside the track. It moves at once under reduced motion.
- e378f1d: `GhostSlider` and `useGhostSlider` gain keys, value text and an event for finished changes.

  - **Keys (behavior change):** all four arrow keys work in both orientations. `ArrowUp` and `ArrowDown` now move a focused horizontal slider, where they used to scroll the page, and `ArrowLeft` and `ArrowRight` move a vertical one, swapped in right-to-left. The channel sliders of `GhostColorPicker` get all four too.
  - **`formatValue`:** a function from a value to its text. Each thumb reads out the result for its own value, so a price range says "$80" and "$240". The model and the submitted values stay numbers.
  - **`commit`:** sent once when the person finishes a change, on release of the pointer or the key, with the value the slider shows then. `useGhostSlider` takes `onCommit`, and its thumb bindings now also contain `onKeyup` and `onBlur`.

- 173eb5d: Add `GhostSplitter`, `GhostSplitterPanel` and `GhostSplitterHandle`: two panels, side by side or stacked, with a line between them that resizes with a drag or the arrow keys. The primary panel's size is a percent, its limits can be pixels, and it can collapse and come back to its last size.
- 84b3c3a: `startThemeTransition` can change the palette, mode and density in one crossfade: `startThemeTransition(element, { theme: 'calm', mode: 'dark', density: 'compact' })`. A key you leave out keeps its attribute, and `null` removes it. The positional form works as before.

  Two problems are fixed for every caller. Quick calls no longer log an unhandled `AbortError`, and the newest value always wins. If the browser does not start the crossfade within 500 ms, the attributes change without one, where before they could stay on the old theme.

- b0f64a2: All theme attributes are typed on plain elements and on GhostVue components: `data-ghost-theme`, `data-ghost-mode`, `data-ghost-density`, `data-elevation`, `data-motion` and `data-interactive`, next to `data-gradient` and `data-material`. With `vueCompilerOptions.strictTemplates`, templates that use them no longer need a workaround.

  `data-ghost-theme`, `data-gradient`, `data-material` and `data-interactive` accept any string for values you add. The other attributes accept only the values the theme's CSS knows, so `data-ghost-mode="system"` or `data-motion="bounce"` is a type error now, also without `strictTemplates`. A value typed as a plain `string` needs a narrower type too, for example `{ 'data-ghost-mode': 'dark' } as const` for an object you pass to `v-bind`. If you declared one of these attributes yourself, remove your declaration.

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
- b237c56: More parts check the props of the element or component you pass to `as`, headless and themed, when `vueCompilerOptions.strictTemplates` is on. `<GhostDropdownMenuItem :as="RouterLink" to="/billing">` and `<GhostCard as="a" href="/runbook">` type-check without `v-bind`, and a missing or wrong prop of the target is a compile-time error.

  New in this release: the items, checkbox items and radio items of the dropdown menu, context menu and menubar; tab triggers, toggle group items and segmented control items; select, combobox, command palette and listbox options; the select, combobox, tree select, color picker and command palette triggers; the combobox and command palette inputs; the calendar's previous and next buttons; `GhostTreeTrigger`, `GhostScrollSpyLink` and `GhostCard`.

  Nothing changes at runtime. Three things can show up as new type errors:

  - An attribute that the target does not have is rejected, such as `type` on an item with `as="a"`.
  - The headless versions of these components are now generic. For them, replace `InstanceType<typeof GhostTabsTrigger>` with `GhostTabsTriggerExposed` for a template ref, or with `Parameters<typeof GhostTabsTrigger>[0]` for the props. From `@ghostvue/themes`, the same applies to `GhostSelectOption`, `GhostComboboxOption`, `GhostCommandPaletteInput`, `GhostCommandPaletteItem` and `GhostCommandPaletteTrigger`, whose exposed types are in `@ghostvue/vue`. The previous and next buttons of the calendar use `GhostCalendarPartExposed`. The other themed versions are not affected.
  - The themed `GhostCard` no longer lists `effects`, which it always ignored. Use `interactive="spotlight"`.

  A headless part used as the target of another part keeps its required props checked, for example a `GhostToggleGroupItem` without `value` inside a `GhostTooltipTrigger`.

- bfc33b9: The lowest supported Vue version is now 3.5.30. The range was `^3.5.0`, but older 3.5 releases log warnings, report type errors, and can fail to unmount a dialog that the server rendered open. Update Vue together with GhostVue, for example `npm install vue@^3.5.30` or `pnpm add vue@^3.5.30`. A Nuxt app gets Vue from Nuxt: Nuxt 4.6.0 and newer already bring a supported version. [Upgrade to 0.9.0](https://ghostvue.dev/upgrade-to-0-9) lists every change that needs work in an app.
- b0f64a2: A radius or duration token set on a wrapper now reaches the components inside it. Before, `.toolbar { --ghost-action-radius: 999px }` had no effect below the wrapper, because the theme sets these tokens again on every element.

  - The value holds until something nearer sets one: the same token, a different `--ghost-roundness` or `--ghost-motion-intensity`, a `data-ghost-density`, or a nested theme host.
  - Under `prefers-reduced-motion: reduce`, components keep the theme's short durations.
  - It needs container style queries (Chrome and Edge 111, Safari 18, Firefox 151). Older browsers keep the previous behavior.
  - If your CSS already sets one of these tokens on a theme host or a wrapper, it takes effect now. Remove it if you don't want it.
  - A palette sheet generated with `defineTheme().paletteCss` has to be generated again, as `checkPaletteSheet` reports.

### Patch Changes

- cf716aa: Arrow keys, `Home` and `End` in `GhostAccordion` now skip items that your app hides, for example with `v-show`. Before, focus stayed on the header in front of a hidden item. `focus()` on the accordion skips hidden items too.
- 84b3c3a: A loading `GhostButton`, or `GhostLink` with `appearance="button"`, now hides everything in its slot. Before, only text without its own color disappeared, and a colored icon, an image or a badge stayed visible under the loading ring. Your own `data-part="loading-indicator"` element stays visible at any depth. The size and the accessible name of the button do not change.
- ea46d7a: Two calendar and date picker fixes:

  - Dates are named by the days the calendar shows. In a locale with a calendar of its own, such as `fa-IR` or a `-u-ca-hebrew` tag, the month heading, day names and date picker trigger used that calendar's month and day beside a Gregorian grid. They now use Gregorian names. Locales that only count years differently, such as `th-TH`, keep their own year.
  - The themed date picker shows all seven days of the week on narrow touch screens. At 320px the last columns were cut off and had to be scrolled to. Days keep their 44px touch target. A themed calendar in a space narrower than a month now narrows its columns instead of overflowing.

- 173eb5d: Themed checkboxes draw the check mark and the partly selected dash in system
  colors when forced colors are active. Both kept a theme color that could be
  close to the system highlight. In a selected `GhostDataTable` row, checkboxes
  and radios keep those colors, too.
- c379785: Keep radio buttons round in themes without rounding, such as `mono`, where they looked like checkboxes. Checkboxes keep square corners with the `spacious` density, where they looked almost round.
- 173eb5d: New examples for the MCP server and the docs: a combobox that creates options and has a clear button (`combobox/create-option`), chosen people as removable tags (`combobox/removable-choices`), a capped list over 2,000 records (`combobox/capped-list`), a select with a "none" option and a clear button (`select/optional-choice`), and a command palette with nested pages (`command-palette/nested-pages`). The large command palette example now caps two groups and puts their counts in the group labels.
- 62c04d6: Show which Select option is chosen and which one the pointer is on. Both had the same gray fill. The chosen option now has a bar at its start edge, hovered options get the light tint that menus use, and both cues work in dark mode and forced colors. The Combobox trigger now changes on hover, shows the theme's focus ring, and looks disabled when it is, like the input beside it.
- 52d8af7: Show which Listbox options are selected and which one the pointer is on. Both had nearly the same gray fill. Each selected option now has a bar at its start edge, like the Select list, with single and multiple selection and in forced colors. Selected options also change on hover. The Combobox list marks its selected options with the same bar, because the highlighted option has the same fill.
- c8b9b2c: Closing a `GhostCollapsible` or `GhostAccordion` panel while focus is inside it, for example with a "Show less" button in the panel, now moves focus to the panel's trigger. Before, the browser dropped it to the page and a keyboard user started again from the top. Focus outside the panel is never moved. `GhostReasoning` and `GhostToolCall` do the same when your app closes them from code.
- 7cbddd8: `GhostDataTable` keeps focus on a control when its row changes place, for example when live data reorders the rows or a virtual table scrolls past the focused row. Before, focus could fall to the page.

  In a virtual table with `rowHeightMode: 'measured'`, or with open detail rows, `scrollToRow` now ends on the row. Rows that turned out taller than their estimate could push it out of view, and a smooth scroll stopped soon after its start.

- 58e32f9: A disabled part that renders as a router link no longer navigates. `<GhostDropdownMenuItem :as="RouterLink" to="/billing" disabled>` changed the route on click, because `RouterLink` reacts before the part does. The same is fixed for the other menu items, tab triggers, toggle group and segmented control items, select and combobox options, command palette items, the tree trigger, the calendar buttons, and the triggers and close buttons of dialogs, drawers, popovers, menus and fields. A middle click no longer opens the address of a disabled part either.

  The tooltip, hover card and context menu triggers are unchanged: `disabled` turns off the overlay there, and a link still works.

- 7154187: The themed file upload dropzone looks disabled inside a disabled `<fieldset>`.
- 51fd222: A popover, select, tree select, or non-modal dialog or drawer that closes on a press on plain page content now returns focus to its trigger. The browser moved it to the page again. Pressing a day of the previous or next month in a calendar keeps focus on that day when its month opens. With large text on a narrow screen, the month buttons of the themed date picker no longer lie over its close button, and the themed command palette stays on the screen.
- 7790384: Small fixes for forms:

  - `GhostForm` now emits `reset` after its controls have gone back to their defaults. Values that you write in a `@reset` handler stay. Before, a control with `v-model` and no `default-value` replaced them with an empty value.
  - The box of a themed `GhostCheckbox` grows with the text size of the page.
  - A disabled themed `GhostNumberInput` looks disabled, like the other text fields.

- fda0f97: Links in lint messages open the page on [ghostvue.dev](https://ghostvue.dev/tooling/eslint-plugin) instead of a file on GitHub. The themed `GhostSelectTrigger` and `GhostComboboxTrigger` show the pointer cursor, like the date picker trigger. A disabled trigger keeps `not-allowed`.
- 514f777: The component data in `@ghostvue/vue/manifest.json` and the MCP server now says how each component behaves in a page: which element it renders and where native attributes land, what it submits in a form and what a reset does, which components it needs around it, when it renders in a portal, and which development warnings it can report.
- 514f777: `@ghostvue/vue/manifest.json` now lists every public composable with its signature, options and result, and both packages list the components they export and the paths to import them from. The options and results of the composables also have descriptions in your editor, and five option and result types you could not import before are exported: `UseGhostBreadcrumbOptions`, `UseGhostFileUploadReturn`, `UseGhostMenubarOptions`, `UseGhostSelectReturn` and `UseGhostSliderOptions`.
- 514f777: The component data in `@ghostvue/vue/manifest.json`, `@ghostvue/themes/manifest.json` and the MCP server now says which components belong together, which headless component a themed one wraps, and what every slot receives. Slots with generic bindings, such as the Board card, the Stepper step and the DataTable default slot, used to look empty, and column slots were not listed at all. The new fields are optional, so older component data stays valid.

  A prop typed by a type parameter now shows what it accepts, such as `boolean` for
  `multiple` on `GhostSelect`, instead of the parameter's name.

- c002a0b: Separators in a themed dropdown menu have space above and below again, like those in context menus and menubars. The margin no longer depends on the order in which the separator and menu recipe files load.
- c379785: Show the theme's focus ring, and only that one, on checkboxes, radio buttons, switches and pagination. GhostCheckbox, GhostRadioGroupItem and GhostSwitch also showed the browser's ring around their click area. GhostPagination showed only the browser's ring, so `--ghost-focus-ring-*` had no effect on it.
- b02373b: Menus, toasts and steppers fit small screens and large text. A submenu with no room on either side now covers its menu instead of leaving the screen. A themed toast in a very narrow space puts its action below the text. A themed horizontal stepper with five or more steps shortens its lines, so five steps fit a 320px screen. The search field of a themed data table shrinks with its toolbar.
- e0611a7: A `GhostProgress` without a value stays clearly visible for people who prefer reduced motion. The bar no longer fades to 35% opacity. It stays opaque in every tone, and a band pulses over it, as on a bar with `active`.
- ef02f4d: Honor reduced motion in the themed breadcrumb, code block, input, link, radio group, tabs and toggle group. Their color, border and focus ring changes still faded for a moment when the reader had asked for less motion. They now change at once, and the fades are unchanged for everyone else.
- 52d8af7: Keep outline and ghost button text readable on hover and press with your own brand color. The text is the brand color, and each state tints the background with it, so a color such as `#767676` or `#e11d48` fell to between 3.6:1 and 4.2:1, below the 4.5:1 WCAG AA minimum. The text now moves a little toward the surface text color while a button is hovered, pressed, selected or dragged. Nothing changes at rest.
- 62c04d6: Keep soft Button and Badge text readable. The text was the same color as the tint behind it, and hover and press darkened that tint. Pressed danger buttons fell just below the 4.5:1 WCAG AA minimum in the shipped light themes, and a brand color such as `#0f766e` fell to 3.9:1. Soft text is now a little closer to the surface text color, so it is slightly darker in light mode and lighter in dark mode. Success and warning badges don't change.
- d6b827d: A menu item, `GhostDialogClose`, `GhostDrawerClose` or `GhostPopoverClose` that renders a router link, such as `<GhostDropdownMenuItem :as="RouterLink" to="/billing">`, now closes its menu or dialog when the link is followed. It navigated but stayed open. Calling `event.preventDefault()` in your own `select` or `click` listener still keeps it open.
- d6ab63d: The arrows of a themed `GhostCalendar` point the right way in a production build. They now follow the nearest `dir` attribute. Before, Vite's CSS minifier turned their `:dir(rtl)` selectors into a list of languages, so a page with `dir="rtl"` and an English `lang` showed them the wrong way around, and an Arabic page with `dir="ltr"` did too. With `dir="auto"` they keep the direction of the `dir` attribute around it.
- 6c6c9b5: Make the palette stylesheets about 30% smaller once minified, and 7% to 18% smaller once gzipped. A color that differs between light and dark is now declared with both values instead of being repeated in up to eight rules. Every token computes to the same value as before, including in nested light and dark sections, nested themes and print. If you check in `paletteCss` sheets from `defineTheme`, generate them again, because the shared sheet they are stamped for has changed.
- e0611a7: Outline and ghost buttons in the `actions` of a solid `GhostInlineAlert` are now readable with the `accent` and `neutral` tones too. They take the alert's text color for the label, border and focus ring, as they already did for `danger`, `success` and `warning`.
- 9cb22ea: `interactive="spotlight"` is now visible on a solid `GhostButton`. The glow used to have the same color as the primary button, so nothing showed. Each solid tone now has its own glow color in every palette and in light and dark mode: `--ghost-action-primary-spotlight`, `--ghost-action-neutral-spotlight` and `--ghost-action-danger-spotlight`. The label keeps at least 4.5:1 contrast. `defineTheme` picks these colors for your palette, so generate your theme's CSS again to get them. Cards, `GhostInteractiveSurface` and the other button variants look the same.

  A color you set with `--ghost-interactive-spotlight-color` is still used everywhere, unchanged. The stylesheets no longer declare that variable, so if your own CSS reads it, add a fallback: `var(--ghost-interactive-spotlight-color, var(--ghost-action-primary-bg))`.

- 7e1a95d: Pages with many elements are styled faster. The published recipes and `default.css` now write the class of each rule where a browser can sort by it, so it no longer tries about a thousand rules on every element of the page. In a page with the full stylesheet, styling a table of 500 rows or a week with 600 events takes about 40% less time. The rules match the same elements, their specificity stays zero, and `default.css` is 6% smaller after gzip.
- b0f64a2: The pointer glow of `GhostInteractiveSurface`, `GhostCard` and `GhostButton` costs less and leaves smoothly.

  - When the pointer leaves, the glow fades out where it was. It used to jump to the center, and its opacity could bounce back.
  - `--ghost-pointer-x` and `--ghost-pointer-y` keep their last values after the pointer leaves. `--ghost-pointer-nx` and `--ghost-pointer-ny` still return to 0.
  - Moving the pointer moves a painted layer instead of painting the gradient again. The gradient is now on `[data-part='glow']::before`; if you replaced the `background` of `[data-part='glow']`, set it there.
  - A surface listens to scrolling, resizing and tab changes only while the pointer is over it. The glow also follows when the page scrolls under a still pointer.

- bd9416b: Add spring motion to four themed components. The switch thumb settles at its stop, the checkbox box presses in and springs back as the check lands, the mixed bar grows from its center, and popovers and drawers settle into place when they open. Exits and reduced motion are unchanged.
- 17b17a5: Let the themed dialog and date picker settle into place on a spring when they open. The distance, the fade, the exit and reduced motion are unchanged.
- 52d8af7: Keep the themed checkbox the same size when it is checked. The check mark's smaller font size also shrank the box, from 14.7px to 11.6px, so it jumped each time it was toggled.
- cf4cb4d: Move the themed switch thumb without laying out the page on every frame, and stop its hover layer from fading when the reader has asked for reduced motion. The themed checkbox now fades its check in together with the box instead of showing it first.
- 0c48796: Visually hidden text in a table cell no longer makes the page scroll. In a themed `GhostTable` with `contain-horizontal`, a hidden "Actions" header past the visible columns widened the page on a phone. In `GhostDataTableViewport`, hidden text in the rows could make the page as tall as the whole virtual table. Both scroll regions now contain it. A headless `GhostTable` has no stylesheet, so add `position: relative` next to your `overflow-x: auto`.
- 25cf115: `@ghostvue/themes/manifest.json` now lists the palettes and every component stylesheet in the order to load them, with the stylesheets each one needs first. An app that does not load `default.css` can read there that the date picker also needs the calendar and dialog recipes. The theme guide has the same list.
- 7f5af78: The component data for the themed `GhostSelectContent` now gives its real default placement, `bottom-start`. The MCP `get_component` lookup and the reference pages used to show the headless default, `bottom`.
- 64faf40: A themed app can import the table parts, `GhostDataTableViewport`, `GhostForm` with `useGhostForm`, and `GhostTooltipProvider` from `@ghostvue/themes`, next to the themed components they belong with. They are the same components as in `@ghostvue/vue`, so existing imports keep working and both can be mixed. In the themed mode of `@ghostvue/nuxt`, these names now come from `@ghostvue/themes`, and the ESLint plugin and the MCP server know the new imports.
- 46faaab: Lay out groups inside a themed toolbar. Wrap related controls in an element with `role="group"` inside `GhostToolbar`, and the theme now spaces them like the rest of the bar, sets each group apart with a wider gap, and moves a whole group to the next line on a narrow screen. Toolbars without groups look the same as before.
- 52d8af7: Give the hint of an empty field one color in every themed control: body text softened with the page color, at least 4.5:1 and clearly lighter than a value. In GhostInput, GhostTextarea, GhostTagsInput, GhostNumberInput and GhostDatePickerInput the browser's own gray showed before, in every palette and in dark mode. The placeholders of GhostSelect, GhostCombobox and GhostCommandPalette were close to the color of a value.
- Updated dependencies [cf716aa]
- Updated dependencies [ebaf293]
- Updated dependencies [1acd766]
- Updated dependencies [ebaf293]
- Updated dependencies [ebaf293]
- Updated dependencies [94394b4]
- Updated dependencies [b237c56]
- Updated dependencies [b237c56]
- Updated dependencies [b237c56]
- Updated dependencies [ebaf293]
- Updated dependencies [5970d35]
- Updated dependencies [8f8a7af]
- Updated dependencies [3eb1d92]
- Updated dependencies [173eb5d]
- Updated dependencies [ea46d7a]
- Updated dependencies [173eb5d]
- Updated dependencies [173eb5d]
- Updated dependencies [173eb5d]
- Updated dependencies [f2e772f]
- Updated dependencies [b237c56]
- Updated dependencies [5382555]
- Updated dependencies [b237c56]
- Updated dependencies [94394b4]
- Updated dependencies [f440346]
- Updated dependencies [f440346]
- Updated dependencies [173eb5d]
- Updated dependencies [16505d0]
- Updated dependencies [f440346]
- Updated dependencies [ebaf293]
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
- Updated dependencies [468a598]
- Updated dependencies [173eb5d]
- Updated dependencies [51fd222]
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
- Updated dependencies [e0c4cd8]
- Updated dependencies [c6f3774]
- Updated dependencies [ebaf293]
- Updated dependencies [ebaf293]
- Updated dependencies [59254d5]
- Updated dependencies [5382555]
- Updated dependencies [5382555]
- Updated dependencies [5c1f18b]
- Updated dependencies [ebaf293]
- Updated dependencies [c002a0b]
- Updated dependencies [c7ac5ec]
- Updated dependencies [514f777]
- Updated dependencies [514f777]
- Updated dependencies [514f777]
- Updated dependencies [20292f6]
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
- Updated dependencies [3eb1d92]
- Updated dependencies [ebaf293]
- Updated dependencies [b02373b]
- Updated dependencies [ebaf293]
- Updated dependencies [94c68ab]
- Updated dependencies [1acd766]
- Updated dependencies [ebaf293]
- Updated dependencies [ea644e4]
- Updated dependencies [ea644e4]
- Updated dependencies [ea644e4]
- Updated dependencies [1140a35]
- Updated dependencies [ebaf293]
- Updated dependencies [1dff37f]
- Updated dependencies [d97fec4]
- Updated dependencies [c6f3774]
- Updated dependencies [d6b827d]
- Updated dependencies [173eb5d]
- Updated dependencies [2864a4d]
- Updated dependencies [b237c56]
- Updated dependencies [ebaf293]
- Updated dependencies [94394b4]
- Updated dependencies [e378f1d]
- Updated dependencies [a42ab86]
- Updated dependencies [173eb5d]
- Updated dependencies [b0f64a2]
- Updated dependencies [20bc8ca]
- Updated dependencies [0c48796]
- Updated dependencies [039ebaf]
- Updated dependencies [a4c0281]
- Updated dependencies [8f8a7af]
- Updated dependencies [8f8a7af]
- Updated dependencies [9b2fb62]
- Updated dependencies [173eb5d]
- Updated dependencies [173eb5d]
- Updated dependencies [782805f]
- Updated dependencies [ebaf293]
- Updated dependencies [ebaf293]
- Updated dependencies [782805f]
- Updated dependencies [ebaf293]
- Updated dependencies [e378f1d]
- Updated dependencies [ebaf293]
- Updated dependencies [b237c56]
- Updated dependencies [173eb5d]
- Updated dependencies [b237c56]
- Updated dependencies [da79f27]
- Updated dependencies [173eb5d]
- Updated dependencies [e42f467]
- Updated dependencies [b237c56]
- Updated dependencies [bfc33b9]
- Updated dependencies [e305401]
  - @ghostvue/vue@0.9.0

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
