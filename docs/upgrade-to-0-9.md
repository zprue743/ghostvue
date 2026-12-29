# Upgrade to 0.9.0

What to change when you move an app from 0.8.0 to 0.9.0. Start with
[Changes that need work](#needs-work), then look over
[Changes you will see](#visible). Update all `@ghostvue/*` packages together.
Coming from 0.7.0 or older? Also read [From 0.7.0 or older](#from-0-7).

## Changes that need work {#needs-work}

### Vue version

Vue 3.5.30 or newer is required: run `npm install vue@^3.5.30`. Nuxt 4.6.0 and
newer already bring it. Older 3.5 releases log warnings, report type errors and
can fail to unmount a dialog that the server rendered open.

### Type errors

**`size` on themed inputs** (`@ghostvue/themes`) now means `sm`, `md` or `lg`, not a width in characters.

```vue
<script setup lang="ts">
import {
  GhostCombobox,
  GhostComboboxInput,
  GhostComboboxTrigger,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostTagsInput,
} from '@ghostvue/themes'
</script>

<template>
  <!-- 0.8.0: :size="20". Remove it, or choose a size on every part. -->
  <GhostCombobox>
    <GhostComboboxInput size="sm" aria-label="Owner" />
    <GhostComboboxTrigger size="sm" />
  </GhostCombobox>
  <GhostDatePicker>
    <GhostDatePickerInput size="sm" aria-label="Due date" />
    <GhostDatePickerTrigger size="sm" />
  </GhostDatePicker>
  <GhostTagsInput size="sm" aria-label="Labels" />
</template>
```

**`InstanceType` no longer works on components that became generic:** the headless `GhostCombobox`, `GhostToggleGroup`, `GhostSegmentedControl`, `GhostAccordion`, `GhostTree`, `GhostCalendar`, `GhostCard` and `GhostDatePicker`, and the parts that now check `as` (tab, toggle group and segmented control items, menu items, options, several triggers and inputs). Themed components keep it, except `GhostSelectOption`, `GhostComboboxOption`, `GhostCommandPaletteTrigger`, `GhostCommandPaletteInput` and `GhostCommandPaletteItem`.

```ts
import { useTemplateRef } from 'vue'
import type {
  GhostComboboxExposed,
  GhostTabsTriggerExposed,
} from '@ghostvue/vue'

// 0.8.0: useTemplateRef<InstanceType<typeof GhostCombobox>>('combo')
const combo = useTemplateRef<GhostComboboxExposed>('combo')
const tab = useTemplateRef<GhostTabsTriggerExposed>('tab')
```

For props, use `Parameters<typeof GhostCombobox>[0]`.

**`v-model` follows the mode** of `GhostTree`, `GhostCalendar` and `GhostDatePicker` (strict templates). Wide types still work.

```ts
import { ref } from 'vue'
import type { CalendarDate } from '@ghostvue/vue'

const paths = ref<string[]>([]) // selection-mode="multiple"; was ref<string>()
const day = ref<CalendarDate | null>() // a cleared date picker emits null
```

**Props of the `as` target are checked** (strict templates).

```vue
<script setup lang="ts">
import { GhostCard } from '@ghostvue/themes'
</script>

<template>
  <!-- 0.8.0: :effects="['spotlight']", which did nothing -->
  <GhostCard interactive="spotlight">Runbook</GhostCard>
</template>
```

**Theme attributes are typed:** `data-ghost-mode`, `data-ghost-density`, `data-elevation` and `data-motion` accept only values the CSS knows, also without strict templates. Remove your own declarations of them.

```vue
<template>
  <!-- 0.8.0 allowed data-ghost-mode="system" data-motion="bounce" -->
  <div data-motion="spring-bouncy">Saved</div>
</template>
```

```ts
const attrs = { 'data-ghost-mode': 'dark' } as const // for v-bind
```

**Unions grew.** An exhaustive `switch` or `Record` needs the new cases.

| Type                                                    | New members                                                   |
| ------------------------------------------------------- | ------------------------------------------------------------- |
| [`GhostCalendarSelectionMode`](/components/calendar)    | `'multiple'`                                                  |
| [`GhostToastType`](/components/toast#status-tones)      | `'success'`, `'warning'`                                      |
| [`GhostToastPauseReason`](/components/toast#swipe)      | `'swipe'`                                                     |
| [`GanttDependencyType`](/components/gantt#dependencies) | `'start-to-start'`, `'finish-to-finish'`, `'start-to-finish'` |

**Objects you build yourself** (a complete object or a test double) need new members. A partial `messages` prop needs no change.

| Type                                                                         | New members                                                                                                         |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [`LineChartMessages`](/components/line-chart)                                | `referenceBandSummary`, `referencePointSummary`, `hiddenSummary`, `allHidden`                                       |
| [`BarChartMessages`](/components/bar-chart)                                  | `referenceLineSummary`, `referenceBandSummary`, `valueWithShare`, `valueWithoutShare`, `hiddenSummary`, `allHidden` |
| [`SchedulerMessages`](/components/scheduler)                                 | `shadedIntervals`, `shadedInterval`, `fieldDuration`, `durationUnreadable`, `resized`, `resizeCanceled`             |
| [`GanttMessages`](/components/gantt#time-scale)                              | `taskDetails`, `quarter`                                                                                            |
| [`BoardMessages`](/components/board)                                         | `columnToggle`, `columnToggleContext`                                                                               |
| [`GhostCodeBlockMessages`](/components/code-block#messages)                  | `highlighted`                                                                                                       |
| [`SchedulerExposed`](/components/scheduler)                                  | `scrollToTime`                                                                                                      |
| [`GhostFormExposed`, `UseGhostFormReturn`](/components/form#validate-fields) | `validateFields`                                                                                                    |
| [`GhostFileUploadExposed`](/components/file-upload)                          | `addFiles`                                                                                                          |
| [`DataGridCellContext`](/components/data-grid)                               | `controlTabindex`                                                                                                   |
| [`GhostDiffLine`](/components/diff)                                          | `counterpart`                                                                                                       |

**Gantt tasks:** [`progress` and `baseline`](/components/gantt#plan) are now read and drawn. Rename a field of yours with either name.

```ts
import type { GanttTask } from '@ghostvue/vue'

// 0.8.0: interface Task extends GanttTask { progress: string }
interface Task extends GanttTask {
  progressLabel: string
}
```

**Prop defaults read from a component object** are now `undefined` for `locale`, `portalTo`, `to` of `GhostPortal`, `as` of `GhostLink` and `GhostBreadcrumbLink`, `novalidate` of `GhostForm`, `totals` of `GhostBarChart`, and the label props of breadcrumb, date picker, navigation shell, number input, pagination and stepper. What renders is the same, but `wrapper.props('locale')` in a test sees `undefined`.

### Behavior

| Change                                                                                                                                                                                                                     | What to do                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| A [toast with an action and a `duration`](/components/toast#timed-actions) now times out (it used to stay)                                                                                                                 | Remove `duration` to keep it                                  |
| [Errors from `setFieldErrors` and `setFormErrors`](/components/form) are no longer cleared by any edit: a field error stays until that field is checked after a change, a form error until the next submit or `validate()` | Call `clearErrors()` if you relied on that                    |
| `label`, `description` and `error` on [`GhostField`](/components/field) are props and show as text                                                                                                                         | Rename a stray attribute                                      |
| Rows removed from `GhostDataTable` data in place (`splice`) leave the [selection](/components/data-table)                                                                                                                  | If you empty the array, load, then push: assign a new array   |
| A [column of mixed types](/components/data-table#mixed-type-sort) sorts numbers, dates, text, booleans, then the rest                                                                                                      | Return a number from `accessorFn` to sort `'15'` with numbers |
| `ArrowUp` and `ArrowDown` move a horizontal [slider](/components/slider), `ArrowLeft` and `ArrowRight` a vertical one                                                                                                      | Remove your own handling                                      |
| The first arrow key in a closed [`GhostCombobox`](/components/combobox) also highlights an option                                                                                                                          | Tests that press it twice to reach the first option: once     |
| Links in console warnings go to the [warnings page](/warnings), not GitHub                                                                                                                                                 | Match on the code                                             |

### CSS

```css
/* The stylesheets no longer declare this variable */
a {
  color: var(
    --ghost-interactive-spotlight-color,
    var(--ghost-action-primary-bg)
  );
}

/* The glow gradient moved: restyle it here, not on [data-part='glow'] */
[data-part='glow']::before {
  background: var(--app-glow);
}

/* A height-limited code block can now overflow vertically or both ways */
[data-overflow='horizontal'],
[data-overflow='both'] {
  scrollbar-width: thin;
}
```

- **Regenerate checked-in palette sheets** from `defineTheme().paletteCss`. [`checkPaletteSheet`](/themes/define-theme#check-generated-palette-sheets) reports old ones.
- **Field borders:** if you set `--ghost-border-default` or the `border.default` override to color them, also set `--ghost-control-border` or the [`control.border` override](/themes/define-theme#override-tokens).

### Tests and tooling

- Select and combobox lists, menus and toasts fade out (a themed toast stays about 120 ms). Wait for them to disappear.
- Default Scheduler texts say "changed" instead of "moved".
- The [ESLint plugin](/tooling/eslint-plugin) `configs.recommended` has four new rules (`no-unknown-events`, `no-invalid-literals`, `require-accessible-name`, `no-deprecated`), and `no-unknown-props` checks native attributes. `eslint --fix` rewrites `loading="false"` and `@keyDown`, which changes what the app does, so review the result.
- The [MCP tool contract](/tooling/mcp-server#compact-answers) is 2.0.0, with short answers by default. A program written for 1.0.0 passes `detail: "full"`. The type `ToolSuccess` has no `summary`.

## Changes you will see {#visible}

| Change                                                                                                                                                                                                             | If you need to act                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Text fields, select triggers and the buttons of date and time pickers have a darker resting border in light mode (new token `control.border`)                                                                      | Old look: `--ghost-control-border: var(--ghost-border-default)`                                                                                        |
| Placeholder text has one softened body text color in every themed field: darker than before in an input in light mode, softer than before in a select                                                              | Other color: set a `color` on `.ghost-input::placeholder` in your CSS                                                                                  |
| A checked themed checkbox is as large as an empty one (it was smaller)                                                                                                                                             | Nothing                                                                                                                                                |
| A disabled themed [`GhostNumberInput`](/components/number-input) looks disabled                                                                                                                                    | Nothing                                                                                                                                                |
| Themed select and combobox triggers show the pointer cursor                                                                                                                                                        | Nothing                                                                                                                                                |
| Themed [`GhostTagsInput`](/components/tags-input#size) is 36px tall, not 48px, with input-sized text; `data-size` moved to its root                                                                                | Move `[data-size]` selectors to the root                                                                                                               |
| Themed [combobox list](/components/combobox#list-size-and-position) is at least as wide as the input and start-aligned                                                                                             | `placement="bottom"` on `GhostComboboxContent` centers it                                                                                              |
| `data-elevation` and `data-material` work on themed [`GhostCard`](/components/card#elevation)                                                                                                                      | Remove one that only sat there                                                                                                                         |
| Radius and duration tokens set on a wrapper reach its components (Chrome and Edge 111, Safari 18, Firefox 151)                                                                                                     | Remove tokens you don't want                                                                                                                           |
| Themed [menus mark](/components/dropdown-menu#marks) checked items and submenu triggers; checkbox and radio labels move in                                                                                         | Own mark: a child with `data-part="item-indicator"` or `"expand-indicator"`. None: `content: none` on the item's `::before` or the trigger's `::after` |
| A streaming themed chat message shows a [bar](/components/chat-message#streaming-caret) after its last character                                                                                                   | Check it against your own caret                                                                                                                        |
| A `role="group"` in [`GhostToolbar`](/components/toolbar) is spaced as a group                                                                                                                                     | Check toolbars with groups                                                                                                                             |
| `data-part="body"` or `"footer"` directly in [dialog](/components/dialog#scrolling-body-and-footer) or drawer content gets the scrolling layout; `data-part="close"` in themed alert `actions` moves to the corner | Rename your own attribute if unrelated                                                                                                                 |
| [Loading buttons](/components/button) hide all their content                                                                                                                                                       | `data-part="loading-indicator"` stays visible                                                                                                          |
| Select, Listbox and Combobox states, soft, outline and ghost button text, and the spotlight on solid buttons are clearer                                                                                           | Nothing                                                                                                                                                |
| New spring motion on switch, checkbox, popover, drawer, dialog, date picker and segmented control                                                                                                                  | Off under reduced motion                                                                                                                               |
| Charts with tick labels over 12px get larger axis areas                                                                                                                                                            | Use `rem` for chart lengths that should follow text size                                                                                               |
| Menu items and close buttons that are router links now close their menu or dialog                                                                                                                                  | `event.preventDefault()` in `select` or `click` keeps it open                                                                                          |
| `GhostForm` emits `reset` after its controls are back at their defaults                                                                                                                                            | Values written in `@reset` now stay                                                                                                                    |
| Popovers, selects and non-modal dialogs closed by a press on plain content return focus to the trigger                                                                                                             | Nothing                                                                                                                                                |
| The arrows of a themed calendar follow `dir` in a production build                                                                                                                                                 | Remove your own workaround                                                                                                                             |
| `Space` in an open select continues a typed name; submenus wait longer for a pointer on its way                                                                                                                    | Nothing                                                                                                                                                |
| [Avatar initials](/components/avatar#initials) skip punctuation; calendars in `fa-IR` or Hebrew calendar locales use Gregorian names                                                                               | Nothing                                                                                                                                                |
| A themed calendar in a space narrower than a month narrows its columns; before, the last days were cut off                                                                                                         | Nothing                                                                                                                                                |
| Radio buttons stay round in themes without rounding, such as `mono`; checkboxes keep square corners with `spacious` density                                                                                        | Nothing                                                                                                                                                |
| Checkbox, radio, switch and pagination show the theme's focus ring only, not the browser's                                                                                                                         | Nothing                                                                                                                                                |

## From 0.7.0 or older {#from-0-7}

There is no separate page for 0.8.0. Apply the changes below as well as the ones
above. The full 0.8.0 notes are in the changelogs of
[`@ghostvue/vue`](https://github.com/zprue743/ghostvue/blob/master/packages/vue/CHANGELOG.md#080),
[`@ghostvue/themes`](https://github.com/zprue743/ghostvue/blob/master/packages/themes/CHANGELOG.md#080)
and
[`@ghostvue/mcp`](https://github.com/zprue743/ghostvue/blob/master/packages/mcp/CHANGELOG.md#080).
Each installed package also has its changelog, with a section for every release,
in `node_modules/@ghostvue/<package>/CHANGELOG.md`. From 0.6.0 or older, also
read the sections for 0.7.0 and for each release before it that you skip.

### 0.8.0 changes that need work {#needs-work-0-8}

| Change                                                                                                                                                                                          | What to do                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| A complete object typed as `LineChartMessages` no longer type-checks                                                                                                                            | Add `referenceLineSummary`                                                                                    |
| A complete object typed as `SchedulerMessages` no longer type-checks                                                                                                                            | Add `draftOutsideRange` and `selectButtonLabel`                                                               |
| `GhostToastTone` also has `'success'` and `'warning'`                                                                                                                                           | Add them to an exhaustive `switch` or `Record`                                                                |
| With `strictTemplates`, the dialog, drawer and popover close parts check the props of their `as` target                                                                                         | Remove attributes the element does not have, such as `type` on `as="div"`                                     |
| Data grid editors reopen from `draftText`, which an edit request also has                                                                                                                       | If you build cell errors by spreading the request, pass `rowId`, `columnId` and `message` only                |
| A themed select trigger has its own chevron                                                                                                                                                     | Mark yours `data-part="expand-indicator"`, or set `content: none` on the trigger's `::after`                  |
| The themed select list lines up with the start of its trigger                                                                                                                                   | `placement="bottom"` on `GhostSelectContent` centers it                                                       |
| [`GhostNumberInput`](/components/number-input) emits nothing on focus, blur or `Enter` without typed text, and no longer clamps on blur alone                                                   | Clamp a value you set yourself, if it can be out of range                                                     |
| The MCP server rejects arguments it does not know, which it used to ignore                                                                                                                      | Remove extra entries from your host's `args`                                                                  |
| A submenu in a menu that scrolls is positioned `fixed`                                                                                                                                          | With `transform`, `filter`, `backdrop-filter` or `contain` on the menu, set `portal` on `GhostSubmenuContent` |
| Arrow keys follow the CSS `direction`, also where a `dir` attribute disagrees                                                                                                                   | Set the `dir` prop to override                                                                                |
| [`GhostScheduler`](/components/scheduler) texts changed: the time zone sentence ends with a full stop, agenda times leave out the date of their day heading, and a 24-hour locale pads the hour | Update tests that assert on these texts                                                                       |

### 0.8.0 changes you will see {#visible-0-8}

- Long menus and select and combobox lists stay inside the window and scroll.
- In light mode, the menu item, listbox option or tree row under the pointer is
  tinted. Disabled menu items and tree rows do not react to the pointer.
- The track of a switch that is off stands out more: darker in light mode,
  lighter in dark mode.
- A themed select list is at least as wide as its trigger.
- The progress track is fainter, and keys in `GhostKbd` have a stronger edge.
- Neutral soft fills in dark mode are blue-grey, not pink-brown. Toned soft fills
  and toast tints in dark mode are mixed differently.
- The row buttons of the board, Gantt, query builder and scheduler recipes are
  outlined instead of solid.
- With `recipes/data-grid.css`, a long cell error wraps, so its row can get
  taller, and the editor takes its cell's text alignment.
- Weeks in calendars and date pickers start on the locale's first day, also in
  Chromium. A date picker with only `minValue` or `maxValue` opens on that month.
- The scheduler's Select button reads "Select". Its accessible name still names
  the event, so tests should find it by that.
- A hover card or tooltip trigger that is a link stays a link, without
  `role="button"`, and a tap on it no longer opens the card.
- `GhostDataTable` sorts `NaN` and invalid dates like missing values.
- The dialog or drawer that opens last is on top, wherever it is declared.
- The scheduler's Reschedule editor notes when a draft starts outside the visible
  range, and shows a rejected save in the danger tone.
- A single `GhostSelect` whose `v-model` becomes `undefined` shows its
  placeholder and submits an empty value. A `GhostCombobox` clears its input text
  and emits `update:search`.
- With `recipes/query-builder.css`, a date condition's calendar button sits on
  the same row as its input.
- An inline toast viewport (`:portal="false"`) stays inside its container.

## New in 0.9.0 {#new}

- **Forms and choices:** [`GhostColorPicker`](/components/color-picker), [`GhostColorSwatch`](/components/color-swatch), [`GhostDateTimePicker`](/components/date-time-picker), [`GhostTimePicker`](/components/time-picker), [`GhostEditable`](/components/editable), [`GhostFieldset`](/components/fieldset), [`GhostFormErrorSummary`](/components/form-error-summary), [`GhostInputGroup`](/components/input-group), [`GhostMention`](/components/mention), [`GhostPasswordInput`](/components/password-input), [`GhostPinInput`](/components/pin-input), [`GhostRating`](/components/rating), [`GhostTransfer`](/components/transfer), [`GhostTreeSelect`](/components/tree-select)
- **Layout, feedback and navigation:** [`GhostAlertDialog`](/components/alert-dialog), [`GhostAvatarGroup`](/components/avatar-group), [`GhostCarousel`](/components/carousel), [`GhostCopyButton`](/components/copy-button), [`GhostFloatingActionBar`](/components/floating-action-bar), [`GhostMeter`](/components/meter), [`GhostNavigationMenu`](/components/navigation-menu), [`GhostSplitter`](/components/splitter), [`GhostTag`](/components/tag), [`GhostTour`](/components/tour), [progress ring](/components/progress), [badge dot](/components/badge)
- **AI chat:** [`GhostPromptComposer`](/components/prompt-composer), [`GhostReasoning`](/components/reasoning), [`GhostToolCall`](/components/tool-call), [`GhostCitation`](/components/citation)
- **Charts:** [`GhostBulletChart`](/components/bullet-chart), [`GhostComboChart`](/components/combo-chart), [`GhostHeatmap`](/components/heatmap), [`GhostPieChart`](/components/pie-chart), [`GhostScatterChart`](/components/scatter-chart), [`GhostSparkline`](/components/sparkline), hidden series, linked charts, image export
- **Data and planning:** grid cell controls and type-to-edit, table column layout and range selection, query relative dates and lists, board column collapse, Gantt time scales and dependency types, scheduler resizing and drawing new times
- **App setup:** [`GhostConfigProvider`](/components/config-provider), [`useGhostHotkeys`](/hotkeys), [auto-import of themed components](/auto-imports), Nuxt `css: 'auto'`, [`@ghostvue/core`](/tooling/core) for server-side rules
- **Development:** [`onGhostDiagnostic`](/tooling/diagnostics), [`@ghostvue/vue/xray`](/tooling/x-ray), [`@ghostvue/vue/devtools`](/tooling/devtools)
