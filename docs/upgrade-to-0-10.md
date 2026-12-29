# Upgrade to 0.10.0

What to change when you move an app from 0.9.0 to 0.10.0. Start with
[Changes that need work](#needs-work), then look over
[Changes you will see](#visible). Update all `@ghostvue/*` packages together.
From 0.8.0, go through [Upgrade to 0.9.0](./upgrade-to-0-9.md) first.

## Changes that need work {#needs-work}

### Type errors

**Unions grew.** An exhaustive `switch` or `Record` needs the new cases.

| Type                                                                     | New members                                                                        |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| [`SchedulerOutcome['status']`](/components/scheduler#request-reschedule) | `'canceled'`                                                                       |
| [`SchedulerView`](/components/scheduler#days)                            | `'days'`                                                                           |
| [`InteractiveEffect`](/components/interactive-surface)                   | `'edge-light'`, `'tilt'`, `'magnetic'`, `'holographic'`, `'x-ray'`, `'deep-space'` |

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
| [`UseGhostDataGridReturn`](/components/data-grid#use-ghost-data-grid)             | `getHeaderCellProps`, `getHeaderControlTabindex`                                                   |
| [`UseGhostQueryBuilderReturn`](/components/query-builder#use-ghost-query-builder) | `duplicateNode`, `moveNode`                                                                        |
| [`GhostComboboxContext`](/components/combobox)                                    | `getOptionPosition`                                                                                |

**A list of effects shared with a card** needs its own type (`@ghostvue/vue`). The `effects` of the headless `GhostCard` still take only Spotlight.

```ts
import type { GhostInteractiveSurfaceProps } from '@ghostvue/vue'

// 0.9.0: const effects: GhostInteractiveSurfaceProps['effects'] = ['spotlight']
const effects: 'spotlight'[] = ['spotlight'] // fits both components
const surfaceOnly: GhostInteractiveSurfaceProps['effects'] = ['tilt']
```

**`$props` of `GhostDiff`** now holds either both texts or [`hunks`](/components/diff#hunks), so `before` and `after` can be `undefined` there. The type `GhostDiffProps` is unchanged: use it for a component of yours that passes two texts.

**`eventAttrs` of `GhostScheduler`** can no longer return `data-today`, which the component sets itself. Use another name.

### Behavior

| Change                                                                                                                                      | What to do                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| A stored [column layout](/components/data-table#choose-columns) also has `widths` and `pinned`                                              | If `onLayoutChange` builds a new object from `order` and `hidden`, copy these two as well. Storing the whole layout needs no change |
| Setting the model of a [`GhostRadioGroup`](/components/radio-group#clearing) to `undefined` clears it (the last radio used to stay checked) | Don't set `undefined` if the choice must stay                                                                                       |
| `virtualized` on [`GhostCombobox`](/components/combobox) is deprecated and logs a warning. It never had an effect                           | Remove it. For long lists, use [`GhostComboboxVirtualOptions`](/components/combobox#very-long-lists)                                |
| A [`GhostLineChart`](/components/line-chart) with one series has no legend                                                                  | Name the series in the chart's title. Code and tests that read `[data-part='legend']` have to expect none                           |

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

- **Regenerate the CSS of your own theme** made with [`defineTheme`](/themes/define-theme). Spinners then keep their pace at a lower `motionIntensity`, and secondary text is readable in forced colors. [`checkPaletteSheet`](/themes/define-theme#check-generated-palette-sheets) reports old palette sheets.
- **Total rows:** cells of a `GhostTableFoot` inside a themed `GhostDataTable` now have the padding and background of the table's other cells. Remove your own styles for that.
- **Recipes imported one by one:** the new [surface effects](/components/interactive-surface) need `@ghostvue/themes/recipes/interactive-surface.css`. Spotlight does not.

### Tests

- [Popover](/components/popover#long-popovers) and [hover card](/components/hover-card#long-cards) content has a new custom property and `data-overflow`. Update tests that compare whole markup.
- The `code` element of a [`GhostDiff`](/components/diff) line is a block and ends with a `<br>`.

## Changes you will see {#visible}

| Change                                                                                                                                                                                    | If you need to act                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [Popovers](/components/popover#long-popovers) and hover cards longer than the room beside their trigger scroll, and are then a `Tab` stop. Color pickers and collapsed breadcrumbs follow | Remove your own workaround                                                               |
| Long lists, menus and pickers end 8px before the window edge                                                                                                                              | Nothing                                                                                  |
| Spotlight is lighter in the `vibrant` theme and in themes with `interactivity: 'expressive'`, so text under it stays readable                                                             | Old look: `--ghost-interactive-spotlight-opacity: 0.75`. Check the contrast of your text |
| Spinners, loading buttons and progress without a value turn at one pace for every motion intensity above 0. They used to turn faster at a lower one                                       | Nothing                                                                                  |
| Muted and subtle text uses the normal text color in forced colors, not the disabled gray                                                                                                  | Nothing                                                                                  |
| Line and bar chart legends have more space between a swatch and its name                                                                                                                  | Nothing                                                                                  |
| In bar and combo charts with `interactiveLegend`, the button of a single series stays, so a hidden series can be shown again                                                              | Nothing                                                                                  |
| Lines copied from a [diff](/components/diff) in Firefox and Safari no longer run together                                                                                                 | Remove your own workaround                                                               |
| A [tree select](/components/tree-select) opens with its chosen item in view. Branches that are already open do not grow while it opens                                                    | Nothing                                                                                  |
| The glow and the lens of an [interactive surface](/components/interactive-surface) follow when the surface changes size under a still pointer                                             | Nothing                                                                                  |
| A [scroll area](/components/scroll-area) that returns to the bottom during an animated scroll stays there                                                                                 | Nothing                                                                                  |

## New in 0.10.0 {#new}

- **Long lists:** [combobox](/components/combobox#very-long-lists) and [tree](/components/tree#very-long-trees) with thousands of rows
- **Data table:** [column widths and pins](/components/data-table#column-widths-and-pins), [controls in column headers](/components/data-table#header-filter), [filters with counts](/components/data-table#filter-choices), [nested rows](/components/data-table#nested-rows), [a total row](/components/data-table#total-row)
- **Data grid:** [sort and filter controls in headers](/components/data-grid#header-controls)
- **Query builder:** [duplicate and move conditions](/components/query-builder#duplicate-move)
- **Diff:** [side by side](/components/diff#side-by-side), [changes from a server](/components/diff#hunks)
- **Scheduler:** [day columns](/components/scheduler#days), [rooms, people and machines](/components/scheduler#resources), [all-day events](/components/scheduler#all-day), an answer for [canceled requests](/components/scheduler#request-reschedule)
- **Board and Gantt:** [lanes](/components/board#lanes), [delays, parents and slack](/components/gantt#planning) worked out from links
- **Charts:** [links from the values table](/components/line-chart#value-links), [your page's own table](/components/line-chart#page-table) instead of the built-in one, `defaultValuesTableOpen`
- **Calendar, stepper and shell:** [text in a day's accessible name](/components/calendar#cell-text), [no current step](/components/stepper#running-job), [your own close button](/components/navigation-shell#close-as)
- **Themes:** [more surface effects](/components/interactive-surface), [print in light colors](/themes/define-theme#print)
