# Upgrade to 0.10.0

What to change when you move an app from 0.9.0 to 0.10.0. Start with
[Changes that need work](#needs-work), then look over
[Changes you will see](#visible). Update all `@ghostvue/*` packages together.
From 0.8.0, go through [Upgrade to 0.9.0](./upgrade-to-0-9.md) first.

## Changes that need work {#needs-work}

### Type errors

**Unions grew.** An exhaustive `switch` or `Record` needs the new cases.

| Type                                                                                          | New members                                                                        |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [`SchedulerOutcome['status']`](/components/scheduler#request-reschedule)                      | `'canceled'`                                                                       |
| [`SchedulerView`](/components/scheduler#days)                                                 | `'days'`                                                                           |
| [`valuesTable`](/components/line-chart#page-table) of the line, bar, combo and scatter charts | `'none'`                                                                           |
| [`InteractiveEffect`](/components/interactive-surface)                                        | `'edge-light'`, `'tilt'`, `'magnetic'`, `'holographic'`, `'x-ray'`, `'deep-space'` |

**Objects you build yourself** (a complete object or a test double) need new members. A partial `messages` prop needs no change.

| Type                                                                              | New members                                                                                        |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [`SchedulerMessages`](/components/scheduler)                                      | `columnResource`, `dayHeading`, `allDayEvents`, `allDayDates`, `reassigned`, `reassignedElsewhere` |
| [`BoardMessages`](/components/board#lanes)                                        | `laneField`, `chooseLane`, `laneLeft`                                                              |
| [`GhostQueryBuilderMessages`](/components/query-builder#messages)                 | `announceDuplicated`, `announceMoved`, `rootName`                                                  |
| [`GhostDiffMessages`](/components/diff#messages)                                  | `beforeContentHeader`, `afterContentHeader`                                                        |
| [`SchedulerEventSlotProps`](/components/scheduler#resources)                      | `resource`                                                                                         |
| [`DataTableColumnLayoutItem`](/components/data-table#choose-columns)              | `pinned`                                                                                           |
| [`UseGhostDataTableColumnLayoutReturn`](/components/data-table#choose-columns)    | `setColumnWidths`, `setColumnPinned`                                                               |
| [`UseGhostDataGridReturn`](/components/data-grid#use-ghost-data-grid)             | `getHeaderCellProps`, `getHeaderControlTabindex`, `getFooterCellProps`                             |
| [`UseGhostQueryBuilderReturn`](/components/query-builder#use-ghost-query-builder) | `duplicateNode`, `moveNode`                                                                        |
| [`GhostComboboxContext`](/components/combobox)                                    | `getOptionPosition`                                                                                |
| [`GhostXrayToken`](/tooling/x-ray)                                                | `hasFallback`                                                                                      |
| [`GhostSplitterContext`](/components/splitter#unsplit)                            | `isUnsplit`                                                                                        |
| [`GhostTagsInputExposed`](/components/tags-input#api-reference)                   | `blur`                                                                                             |

**A list of effects shared with a card** needs its own type (`@ghostvue/vue`). The `effects` of the headless `GhostCard` still take only Spotlight.

```ts
import type { GhostInteractiveSurfaceProps } from '@ghostvue/vue'

// 0.9.0: const effects: GhostInteractiveSurfaceProps['effects'] = ['spotlight']
const effects: 'spotlight'[] = ['spotlight'] // fits both components
const surfaceOnly: GhostInteractiveSurfaceProps['effects'] = ['tilt']
```

**`$props` of `GhostDiff`** now holds either both texts or [`hunks`](/components/diff#hunks), so `before` and `after` can be `undefined` there. The type `GhostDiffProps` is unchanged: use it for a component of yours that passes two texts.

### Behavior

| Change                                                                                                                                                                                                         | What to do                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| A stored [column layout](/components/data-table#choose-columns) can also have `widths` and `pinned`, once people can resize or pin columns                                                                     | If `onLayoutChange` builds a new object from `order` and `hidden`, copy these two as well. Storing the whole layout needs no change |
| Setting the model of a [`GhostRadioGroup`](/components/radio-group#clearing) to `undefined` clears it (the last radio used to stay checked)                                                                    | Don't set `undefined` if the choice must stay                                                                                       |
| `virtualized` on [`GhostCombobox`](/components/combobox) is deprecated: it logs a warning in development, and the ESLint plugin reports it. It never had an effect                                             | Remove it. For long lists, use [`GhostComboboxVirtualOptions`](/components/combobox#very-long-lists)                                |
| A [`GhostLineChart`](/components/line-chart) with one series has no legend, unless it has `interactiveLegend`                                                                                                  | Name the series in the chart's title. Code and tests that read `[data-part='legend']` have to expect none                           |
| `data-today` returned from [`eventAttrs`](/components/scheduler#event-attrs) of `GhostScheduler` is dropped, with a warning in development. The scheduler now uses that name                                   | Use another name, also in your CSS                                                                                                  |
| An arrow key no longer renders the content of every cell of a [data grid](/components/data-grid) again. A `cell` or `toDraftText` hook that reads a plain variable does not pick up its change at the next key | Make the variable a `ref`                                                                                                           |

### CSS

```css
/* These names were private and started with --_ghost- in 0.9.0 */
.app-date-popup {
  max-height: var(--ghost-date-picker-available-height);
}
.app-time-popup {
  max-height: var(--ghost-time-picker-available-height);
}
.app-tree-popup {
  max-height: var(--ghost-tree-select-available-height);
}
```

If your `max-height` only repeats what the recipe does, delete the rule instead. It wins over the recipe, so the popup would miss the new 8px gap to the window edge.

- **Regenerate the CSS of your own theme** made with [`defineTheme`](/themes/define-theme), both `css` and `paletteCss`. Spinners then keep their pace at a lower `motionIntensity`, secondary text is readable in forced colors (Windows contrast themes), a theme with `interactivity: 'expressive'` gets the lighter Spotlight, and the new surface effects have their sizes. [`checkPaletteSheet`](/themes/define-theme#check-generated-palette-sheets) reports an old `paletteCss` sheet, but cannot check a full `css` sheet.
- **Line chart labels:** the labels of [reference lines](/components/line-chart#reference-lines), bands and marked points are now drawn over the series, with an outline in `Canvas`, the page color. On another background, such as a raised card or a dark page without `color-scheme`, [set the outline color](/components/line-chart#label-outlines), also with the theme recipe. If you copied the styles of an example, copy its two rules for `text[data-reference-index]`.
- **Total rows:** cells of a `GhostTableFoot` inside a themed `GhostDataTable` now have the padding and background of the table's other cells. Remove your own styles for that.
- **Recipes imported one by one:** the new [surface effects](/components/interactive-surface) need `@ghostvue/themes/recipes/interactive-surface.css`. Spotlight does not.
- **Opt-in recipes, such as `recipes/scheduler.css`:** they now win over `default.css` [in any order](/themes/default#opt-in-recipe-order). If your app loads one before `default.css`, the rules it used to lose now apply. Remove your own workarounds.

### Tests and lint

- [Popover](/components/popover#long-popovers) and [hover card](/components/hover-card#long-cards) content has a new custom property and `data-overflow`. Update tests that compare whole markup.
- [`startCreate`](/components/scheduler#start-create) of `GhostScheduler` is called with a second argument, `{ resourceId? }`. Update tests that check its exact arguments, and handlers with a second parameter of their own.
- The `code` element of a [`GhostDiff`](/components/diff) line is a block and ends with a `<br>`.
- [`GhostInlineAlert`](/components/inline-alert) warns in development about content outside its named slots ([GHOST290](/warnings#ghost290)) and about an alert without a title and a message ([GHOST291](/warnings#ghost291)). It used to show an empty box. Tests that fail on console warnings can now find such alerts.
- The ESLint rule [`no-invalid-literals`](/tooling/eslint-plugin#no-invalid-literals) checks more props, such as the `placement` of an overlay, so it can report a wrong value that it skipped before.

## Changes you will see {#visible}

| Change                                                                                                                                                                                                                                                                                 | If you need to act                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Themed [popovers](/components/popover#long-popovers) and hover cards longer than the room beside their trigger scroll. Content that scrolls, also through your own CSS, is a `Tab` stop. Color pickers and collapsed breadcrumbs follow                                                | Remove your own workaround                                                                                                                                      |
| Long lists, menus and pickers end 8px before the window edge                                                                                                                                                                                                                           | Nothing                                                                                                                                                         |
| Spotlight is lighter in the `vibrant` theme and in themes made again with `interactivity: 'expressive'`, so text under it stays readable                                                                                                                                               | Old look: `--ghost-interactive-spotlight-opacity: 0.75`. Check the contrast of your text                                                                        |
| Spinners, loading buttons and progress without a value turn at one pace for every motion intensity above 0. They used to turn faster at a lower one                                                                                                                                    | Nothing                                                                                                                                                         |
| Muted and subtle text uses the normal text color in forced colors (Windows contrast themes), not the disabled gray                                                                                                                                                                     | If your CSS grays out disabled parts with `--ghost-text-muted` or `--ghost-text-subtle`, set `color: GrayText` for them inside `@media (forced-colors: active)` |
| In forced colors, the selected segment of a themed [segmented control](/components/segmented-control) and a pressed themed [button](/components/button) (`aria-pressed`) are filled with the highlight color, and a loading button shows only its spinner                              | Nothing                                                                                                                                                         |
| People can drag in the empty row of an editable [Gantt](/components/gantt#gestures) task without dates to give it its first ones. `editRequest` gets the request that **Edit dates** already sends                                                                                     | Nothing                                                                                                                                                         |
| A [Gantt](/components/gantt) row that gets the focus from a key is no longer hidden under the recipe's sticky header. When an empty chart that has the focus gets rows, the first row takes the focus                                                                                  | Nothing                                                                                                                                                         |
| `Page Down` and `Page Up` in a [data grid](/components/data-grid) no longer skip a row that is hidden under a sticky header                                                                                                                                                            | Nothing                                                                                                                                                         |
| The [Scheduler](/components/scheduler) recipe no longer cuts event buttons in half. A button that does not fit whole is left out until the row has focus                                                                                                                               | Nothing                                                                                                                                                         |
| In the same recipe, the buttons of a wide event stand beside its text. In a lane under `20rem`, a long time ends after a whole line, and with a pending or rejected move the note about an overlap is hidden, until the row has focus. In forced colors, shaded hours keep their hatch | Nothing                                                                                                                                                         |
| A themed [key cap](/components/kbd) with one narrow character, such as `/`, is at least as wide as it is tall                                                                                                                                                                          | Nothing                                                                                                                                                         |
| Line and bar chart legends have more space between a swatch and its name, so on a phone a legend can take one more line                                                                                                                                                                | Nothing                                                                                                                                                         |
| The 9th to 12th series of a line or bar chart with its [theme recipe](/components/line-chart#theme-recipe) have a chart color. They had the text color                                                                                                                                 | Nothing                                                                                                                                                         |
| Bar and combo charts with `interactiveLegend` show the legend button of a single series too (there was none), so a hidden series can be shown again                                                                                                                                    | Update tests that expect no legend                                                                                                                              |
| Lines copied from a [diff](/components/diff) in Firefox and Safari no longer run together                                                                                                                                                                                              | Remove your own workaround                                                                                                                                      |
| A [diff](/components/diff) of two equal texts with `contextLines` set to `Infinity`, or of `hunks` with only unchanged lines, shows the text. Before, only "No changed lines" was left                                                                                                 | For the header alone, pass a finite `contextLines` or an empty `hunks`                                                                                          |
| A [tree select](/components/tree-select) opens with its chosen item in view. Branches that are already open do not grow while it opens                                                                                                                                                 | Nothing                                                                                                                                                         |
| The glow and the lens of an [interactive surface](/components/interactive-surface) follow when the surface changes size under a still pointer                                                                                                                                          | Nothing                                                                                                                                                         |
| The caret of an empty [PIN input](/components/pin-input) blinks in apps built with Vite 5                                                                                                                                                                                              | Nothing                                                                                                                                                         |
| A [scroll area](/components/scroll-area) that returns to the bottom during an animated scroll stays there                                                                                                                                                                              | Nothing                                                                                                                                                         |
| A click on a [data grid](/components/data-grid) cell that is partly out of view no longer scrolls the page                                                                                                                                                                             | Nothing                                                                                                                                                         |
| Subtle text (`--ghost-text-subtle`) on a surface or card with [Spotlight](/components/interactive-surface#text-over-glow) has the muted color, so it stays readable over the glow                                                                                                      | Old color: `--ghost-text-subtle: inherit` on the surface. Check the contrast of your text                                                                       |

## New in 0.10.0 {#new}

- **Long lists:** [combobox](/components/combobox#very-long-lists) and [tree](/components/tree#very-long-trees) with thousands of rows
- **Data table:** [column widths and pins](/components/data-table#column-widths-and-pins), [controls in column headers](/components/data-table#header-filter), [filters with counts](/components/data-table#filter-choices), [nested rows](/components/data-table#nested-rows), [a total row](/components/data-table#total-row)
- **Data grid:** [thousands of rows](/components/data-grid#long-grids), [sort and filter controls in headers](/components/data-grid#header-controls), [column widths and pins](/components/data-grid#column-widths-and-pins), [select, copy, cut and paste ranges of cells](/components/data-grid#ranges), [a total row](/components/data-grid#total-row)
- **Query builder:** [duplicate and move conditions](/components/query-builder#duplicate-move)
- **Diff:** [side by side](/components/diff#side-by-side), [changes from a server](/components/diff#hunks)
- **Scheduler:** [day columns](/components/scheduler#days), [rooms, people and machines](/components/scheduler#resources), [all-day events](/components/scheduler#all-day), an answer for [canceled requests](/components/scheduler#request-reschedule)
- **Board:** [lanes](/components/board#lanes)
- **Gantt:** [charts with thousands of tasks](/components/gantt#long-charts), [your own columns](/components/gantt#columns), [links drawn by dragging](/components/gantt#draw-links), [functions](/components/gantt#planning) that find the tasks a delay moves, the dates of parent tasks, and how many days a task can slip
- **Charts:** theme recipes for the [combo](/components/combo-chart#theme-recipe), [scatter](/components/scatter-chart#theme-recipe), [bullet](/components/bullet-chart#theme-recipe) and [pie chart](/components/pie-chart#theme-recipe), the [heatmap](/components/heatmap#theme-recipe) and the [sparkline](/components/sparkline#theme-recipe), so you no longer need a copy of an example's CSS, [links from the values table](/components/line-chart#value-links), [your page's own table](/components/line-chart#page-table) instead of the built-in one, a values table that starts open (`defaultValuesTableOpen`)
- **Calendar, stepper and shell:** [text in a day's accessible name](/components/calendar#cell-text), [no current step](/components/stepper#running-job), [your own close button](/components/navigation-shell#close-as)
- **Splitter:** [one page instead of two panels](/components/splitter#unsplit) on narrow screens
- **Fields:** `blur()` on the template ref of the [tags input](/components/tags-input#api-reference), and a narrower `v-model` type for a [tree select](/components/tree-select) with a string `default-value`
- **Themes:** [more surface effects](/components/interactive-surface), [print in light colors](/themes/define-theme#print), [heatmap shades in your own hue](/themes/define-theme#chart-scale-hue)
