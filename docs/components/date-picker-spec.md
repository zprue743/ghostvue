---
schemaVersion: 1.0.0
component: GhostDatePicker
components:
  - GhostDatePicker
  - GhostDatePickerInput
  - GhostDatePickerTrigger
  - GhostDatePickerContent
  - GhostDatePickerCalendar
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'Approved by zprue743 on 2026-11-17 (GHO-207); field and form error flow amendment (FE1–FE4) approved by zprue743 on 2026-12-02. See the Status line in this spec. zprue743 approved the 0.9.0 amendment on 2026-12-25, as written in PR #1138: https://github.com/zprue743/ghostvue/pull/1138. Design approval only. zprue743 approved the 0.9.0 size amendment on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only. zprue743 approved the available height amendment on 2026-12-27, as written in PR #1321: https://github.com/zprue743/ghostvue/pull/1321. Implemented in PR #1326: https://github.com/zprue743/ghostvue/pull/1326. On 2026-12-31 zprue743 approved the amendments for one frame around input and trigger and for a range as one band, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-date-picker.manifest.json
  - packages/vue/manifests/ghost-date-picker-input.manifest.json
  - packages/vue/manifests/ghost-date-picker-trigger.manifest.json
  - packages/vue/manifests/ghost-date-picker-content.manifest.json
  - packages/vue/manifests/ghost-date-picker-calendar.manifest.json
  - packages/themes/manifests/ghost-date-picker.manifest.json
  - packages/themes/manifests/ghost-date-picker-input.manifest.json
  - packages/themes/manifests/ghost-date-picker-trigger.manifest.json
  - packages/themes/manifests/ghost-date-picker-content.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostDatePicker specification

**Status:** Approved by zprue743 on 2026-11-17 ([GHO-207](https://linear.app/ghost-vue/issue/GHO-207)). Field and form error flow amendment approved by zprue743 on 2026-12-02.
**Parent issue:** [GHO-103](https://linear.app/ghost-vue/issue/GHO-103/component-datepicker).
**Design plan:** [GHO-103 — DatePicker design plan](https://linear.app/ghost-vue/document/gho-103-datepicker-design-plan-b9c1e8db30cb).
**Dependencies:** `GhostCalendar`, `GhostDialog`, and `GhostPopover` positioning/overlay infrastructure (already Done); no new runtime dependency.

> **Amendment (approved 2026-12-02, implemented):** picker errors flow into
> the surrounding `GhostField` and `GhostForm` automatically, and the themed
> root's default slot is typed. The detailed contract is in the
> [field and form error flow amendment](#field-and-form-error-flow-amendment),
> which takes precedence over the other sections where they differ.

> **Amendment (approved 2026-12-25, implemented):** a `commit` function for
> preset buttons, the calendar's month and year choice, and `v-model` types that
> follow the mode. See the [amendment](#date-picker-0-9-0-amendment), which also
> says what stays a recipe and what waits.

> **Amendment (approved 2026-12-26 for `0.9.0`, implemented):** themed `size` and `block`.
> See [Size and width](#date-picker-size-amendment).

> **Amendment (approved 2026-12-27, implemented):** a public name for the height
> the open calendar has. See the
> [Available height amendment](#available-height-amendment).

> **Anchored-modal interpretation:** GHO-103's "built on Popover" requirement is satisfied by reusing `GhostPopover`'s floating positioning and overlay infrastructure (`useFloating`, portal, dismissable layer) on `GhostDialog`/`GhostDialogContent`, while preserving `GhostPopover`'s existing non-modal public contract.

> **Amendment (approved 2026-12-31 for 0.12.0, not implemented yet):** input and trigger in one frame. See
> [Date and time inputs in one frame](/specs/input-group#picker-frame-amendment) in the input group specification.
> [A range as one band](/specs/calendar#range-band-amendment) changes the calendar in the popup and the close mark.

## Purpose and user problems

`GhostDatePicker` provides a headless date-entry and selection family in `@ghostvue/vue` (with optional themed wrappers and token-based CSS in `@ghostvue/themes`) combining ordinary text entry with an anchored **modal** calendar for single-date or inclusive-range selection.

- Users can type or paste dates directly in native text inputs without opening or navigating the calendar, or open the modal calendar via the trigger button.
- Applications get deterministic `CalendarDate` values (`@internationalized/date`), strict ISO form serialization, native constraint-validation alignment, and WAI-ARIA APG Date Picker Dialog accessibility.
- One interaction policy applies across desktop and mobile: a single-date calendar activation commits immediately and requests close; a range commits atomically only after two explicit date activations.
- Invalid or incomplete draft text never replaces the committed model or form value.

## Non-goals

- Time-of-day selection, JavaScript `Date` objects, timestamps, time zones, or date-time values.
- Segmented / locale-driven date-field editors or spinbutton segments.
- Natural-language date parsing (for example, `"next Friday"`).
- Multi-month calendar displays, a built-in list of presets, async parsing, or alternate calendar systems.
- Device-dependent commit rules or automatic mobile bottom sheets in v1.
- Adding a new package or a new runtime dependency.
- Altering `GhostPopover`'s non-modal public contract or nesting Popover and Dialog content.
- Intercepting the entire form's submit lifecycle or inventing a form framework.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostDatePicker` — renderless state/context root and form-value owner.
- `GhostDatePickerInput` — native text input; `part="single"` by default, or `"start"` / `"end"` in range mode.
- `GhostDatePickerTrigger` — native `type="button"` control with dialog relationships and an overridable accessible name.
- `GhostDatePickerContent` — positioned modal content (`role="dialog"`, `aria-modal="true"`), including an accessible Close control by default; default slot holds the calendar and optional help/error content.
- `GhostDatePickerCalendar` — binds existing `GhostCalendar` state and supplies a default header/navigation/grid; optional default slot allows composition with existing Calendar parts.
- `useGhostDatePicker` — composable for picker state, draft lifecycle, validation, and form integration.
- Documented value, callback, error, slot, and exposed-ref types (including `GhostDatePickerRange`, `GhostDatePickerValue`, `GhostDatePickerPart`, `GhostDatePickerTextContext`, `GhostDatePickerParse`, `GhostDatePickerFormat`, `GhostDatePickerValidateRange`, `GhostDatePickerErrorCode`, `GhostDatePickerError`).

Themed exports from `@ghostvue/themes`:

- Optional `GhostDatePicker*` wrappers (`packages/themes/src/ghost-date-picker*.ts`) and scoped token-based CSS using `--ghost-*` tokens. Consumer `class` and `style` bindings are preserved.

### Value and callback types

All public date values are Gregorian date-only `CalendarDate` instances (`@internationalized/date`) in years `0001`–`9999`:

```ts
type GhostDatePickerRange = { start: CalendarDate; end: CalendarDate }
type GhostDatePickerValue = CalendarDate | GhostDatePickerRange | null
type GhostDatePickerPart = 'single' | 'start' | 'end'

interface GhostDatePickerTextContext {
  locale: string
  part: GhostDatePickerPart
}

type GhostDatePickerParse = (
  text: string,
  context: GhostDatePickerTextContext,
) => CalendarDate | null

type GhostDatePickerFormat = (
  date: CalendarDate,
  context: GhostDatePickerTextContext,
) => string

type GhostDatePickerValidateRange = (
  range: GhostDatePickerRange,
) => string | null

type GhostDatePickerErrorCode =
  | 'parse'
  | 'incomplete'
  | 'min'
  | 'max'
  | 'unavailable'
  | 'range-order'
  | 'range-validation'
  | 'required'
  | 'external-invalid'
  | 'configuration'
  | 'uncommitted'

interface GhostDatePickerError {
  code: GhostDatePickerErrorCode
  part: GhostDatePickerPart | 'range'
  message: string
}
```

- `parse` returning `null` indicates invalid nonempty input; empty input is handled before invoking `parse`.
- Callbacks (`parse`, `format`, `validateRange`, `validationMessage`, `isDateDisabled`) must be synchronous and pure; promises are not supported.
- `validateRange` returns a consumer-facing error string or `null`.

### Props and configuration

#### `GhostDatePicker` (root)

| Prop                  | Type                                           | Default        | Contract                                                                                                                                                                                                               |
| --------------------- | ---------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selectionMode`       | `'single' \| 'range'`                          | `'single'`     | Single date vs two-input inclusive range. Fixed for an instance; remount with a new `key` to change modes.                                                                                                             |
| `modelValue`          | `GhostDatePickerValue \| undefined`            | `undefined`    | Controlled mode-appropriate value. `undefined` = uncontrolled; `null` = controlled empty.                                                                                                                              |
| `defaultValue`        | `GhostDatePickerValue`                         | `null`         | Initial uncontrolled value.                                                                                                                                                                                            |
| `open`                | `boolean \| undefined`                         | `undefined`    | Independently controlled open state.                                                                                                                                                                                   |
| `defaultOpen`         | `boolean`                                      | `false`        | Initial uncontrolled open state.                                                                                                                                                                                       |
| `minValue`            | `CalendarDate \| undefined`                    | `undefined`    | Inclusive lower bound, matching `GhostCalendar`.                                                                                                                                                                       |
| `maxValue`            | `CalendarDate \| undefined`                    | `undefined`    | Inclusive upper bound, matching `GhostCalendar`.                                                                                                                                                                       |
| `isDateDisabled`      | `(date: CalendarDate) => boolean`              | `undefined`    | Unavailable endpoint dates, matching `GhostCalendar`.                                                                                                                                                                  |
| `validateRange`       | `GhostDatePickerValidateRange \| undefined`    | `undefined`    | Optional whole-range business validation.                                                                                                                                                                              |
| `locale`              | `string`                                       | `'en-US'`      | Calendar and formatting locale.                                                                                                                                                                                        |
| `weekStartsOn`        | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6 \| undefined` | `undefined`    | Week start override (Sunday = `0`); defaults to locale preference.                                                                                                                                                     |
| `today`               | `CalendarDate \| undefined`                    | `undefined`    | Explicit current date for deterministic SSR, initial visible month fallback, and focus fallback.                                                                                                                       |
| `defaultVisibleMonth` | `CalendarDate \| undefined`                    | `undefined`    | Initial empty-picker month; subsequent month navigation remains internal in v1.                                                                                                                                        |
| `parse`               | `GhostDatePickerParse \| undefined`            | strict ISO     | Synchronous parser; consumer callbacks must round-trip valid displayed dates.                                                                                                                                          |
| `format`              | `GhostDatePickerFormat \| undefined`           | strict ISO     | Synchronous formatter; display formatting never changes ISO form serialization.                                                                                                                                        |
| `disabled`            | `boolean`                                      | `false`        | Blocks all interaction and overrides open visibility.                                                                                                                                                                  |
| `readonly`            | `boolean`                                      | `false`        | Leaves text focusable/selectable, prevents editing/clearing, and overrides open visibility.                                                                                                                            |
| `required`            | `boolean`                                      | `false`        | Native required constraint on empty committed value.                                                                                                                                                                   |
| `invalid`             | `boolean`                                      | `false`        | Consumer-supplied validity (`external-invalid`); combines with internal errors.                                                                                                                                        |
| `name`                | `string \| undefined`                          | `undefined`    | Native form submission name (`name` in single mode; `name[start]` / `name[end]` in range mode).                                                                                                                        |
| `startName`           | `string \| undefined`                          | `undefined`    | Independent override for range start submission name.                                                                                                                                                                  |
| `endName`             | `string \| undefined`                          | `undefined`    | Independent override for range end submission name.                                                                                                                                                                    |
| `form`                | `string \| undefined`                          | `undefined`    | External `<form>` association for hidden submission inputs and reset integration.                                                                                                                                      |
| `formatHint`          | `string`                                       | `'YYYY-MM-DD'` | Linked format description text; consumers using custom callbacks should supply matching instructions.                                                                                                                  |
| `validationMessage`   | `(error: GhostDatePickerError) => string`      | `undefined`    | Optional callback to localize built-in error messages (including `uncommitted` pending-draft validation message).                                                                                                      |
| `messages`            | `Partial<GhostDatePickerMessages>`             | omitted        | Built-in text of the picker, its parts and its errors, by the [messages convention](../standards/public-api.md#convention-messages). `formatHint`, `validationMessage` and the label props of the content win over it. |

#### `GhostDatePickerInput`

- `part`: `'single' | 'start' | 'end'` (default `'single'`).
- Renders a native `<input type="text">` (no `name` attribute on the visible input; hidden inputs own submission).
- Input-local native `name` and `form` attributes cannot override the root's serialization/association contract.
- Input `invalid`, `disabled`, and `required` bindings from `GhostFieldControl` combine with root state. Local disabling does not bypass range validation.
- Range inputs each receive a distinct ID and accessible label; never apply one `GhostFieldControl` ID to both range inputs (compose ranges with a named group and separate `GhostField` instances/IDs for the two endpoints).
- Preserves consumer `class`, `style`, ARIA descriptions, and native input/focus event handlers when merging bindings.

#### `GhostDatePickerTrigger`

- Native `<button type="button">` with `aria-haspopup="dialog"`, `aria-expanded`, and `aria-controls`.
- Accessible name includes the selected date or range; consumer localization is supported through `messages` and native ARIA attributes (`aria-label` / `aria-labelledby`).

#### `GhostDatePickerContent`

- Exposes the existing supported floating placement/collision options and portal target (`placement` default `'bottom-start'`, `flip` and `shift` enabled by default). `offset` defaults to `4`, and to `6` with the theme; see [Popup position](../standards/public-api.md#convention-popup-position).
- Modal semantics (`role="dialog"`, `aria-modal="true"`) are fixed in v1 rather than exposing two interaction models.
- Accepts native ARIA labeling (`aria-label` / `aria-labelledby`) and `closeLabel` (default `'Close date picker'`).
- Includes an accessible Close control by default; default slot holds `GhostDatePickerCalendar` and optional help/error content.

#### `GhostDatePickerCalendar`

- Binds existing `GhostCalendar` state and supplies a default header, month navigation, and grid.
- Optional default slot allows composition with existing `GhostCalendar*` parts without forking calendar arithmetic or keyboard navigation.

### v-model contracts

- **Selection (`modelValue` / `update:modelValue`):**
  - `undefined` means uncontrolled (initial default `null`); `null` is a controlled empty value.
  - Emits proposals on valid commits and reconciles to actual props on the next Vue tick.
  - Equal date/range values do not emit duplicate `update:modelValue` events.
  - An ignored valid proposal restores the parent's value in the display and hidden inputs; an invalid draft remains visible.
  - A materially changed external `modelValue` replaces input drafts and cancels pending calendar range progress without echoing `update:modelValue`.
  - Never mutate consumer-owned `CalendarDate` or range objects.
  - Reject a value of the wrong shape for `selectionMode` as a `configuration` error; never infer `selectionMode` from the value.
- **Open state (`open` / `update:open`):**
  - Independently controllable; defaults to closed (`false`).
  - Effective visibility is `requestedOpen && !disabled && !readonly`.
  - An ignored close proposal leaves the modal active unless `disabled` or `readonly` takes precedence; do not restore focus while the modal remains open.
- **Native form serialization and reset:**
  - Single mode with `name="date"` submits `date=2026-11-17`.
  - Range mode with `name="stay"` submits `stay[start]` and `stay[end]`; `startName` and `endName` override each endpoint independently. Omitting a name omits that corresponding successful control.
  - Valid empty values serialize as empty strings `""`. Disabled controls are omitted from submission; readonly controls submit normally.
  - Hidden inputs serialize only the current committed value in ISO (`YYYY-MM-DD`), never draft text or a proposed controlled value.
  - Uses `useNativeFormReset`: uncontrolled reset restores the captured initial `defaultValue`; controlled reset restores current props without emitting. Reset clears drafts, draft errors, and pending range progress, and requests close. Respects canceled resets (`event.preventDefault()`) and external `form` association.

### Events, callbacks, slots, and exposed methods

- `GhostDatePicker` emits `update:modelValue` and `update:open`.
- `GhostDatePicker` default slot exposes `{ value, open, pending, errors, clear, openCalendar, close }`, where `value` is the committed value, `open` is effective open state, `pending` reflects uncommitted/range-in-progress state, `errors` is `GhostDatePickerError[]`, `clear()` commits `null` (when editable), and `openCalendar()` / `close()` support custom controls.
- `GhostDatePickerInput` template refs expose `{ element, focus(), blur() }`. Native input/focus events remain native fallthrough listeners.

### Additive dependency contracts (Calendar and Dialog)

These shared changes are required parts of the DatePicker design and must ship with regression tests and updated docs/types/manifests:

1. **Calendar (`ghost-calendar.ts`, `use-ghost-calendar.ts`, `GhostCalendar.vue`):**
   - Add an additive `select(date: CalendarDate)` event, backed by `onSelect?: (date: CalendarDate) => void` in `UseGhostCalendarOptions`.
   - Fires exactly once for each accepted activation (including repeat activation of the same date) after existing selection processing. Disabled activations emit nothing.
   - Keep `GhostCalendar`'s existing `update:modelValue` contract unchanged. `GhostDatePicker` owns an explicit range anchor, consumes `select`, controls the Calendar display value, and ignores Calendar's model proposals as a source of committed picker values (ensuring a new range starts cleanly even when the prior range is one day long).
   - Widen only `GhostCalendarProps.modelValue` and `UseGhostCalendarOptions.modelValue` to accept `null` while retaining `undefined` as uncontrolled. Internally preserve `null` through the control-ownership check, then normalize it to `undefined` in existing selection readers, slots, and composable return values. Keep `GhostCalendarValue`, existing emitted payloads, and the existing default-value contract unchanged. `GhostDatePicker` binds `null` when empty.

2. **Dialog and focus scope (`ghost-dialog.ts`, `GhostDialogContent.vue`, `use-focus-scope.ts`):**
   - Add narrowly scoped `GhostDialogContent` props:
     - `focusReady?: boolean` (default `true`)
     - `initialFocus?: () => HTMLElement | null`
     - `returnFocus?: () => HTMLElement | null`
   - `focusReady` gates the first focus-scope activation of each opening after portal placement; once activated, keep the focus trap active until close even if `focusReady` changes.
   - An omitted or invalid `initialFocus` retains the existing autofocus fallback; an omitted or invalid `returnFocus` retains the existing saved-opener behavior.
   - Extend `useFocusScope` (`UseFocusScopeOptions`) with optional reactive initial/return target resolvers; invoke them only in mounted focus lifecycles. Preserve all existing defaults.
   - `GhostDatePicker` supplies `focusReady` after floating positioning and calendar cell rendering, an initial Calendar target (via a narrowly named internal grid/context focus-target accessor on Calendar rather than timers or undocumented DOM nesting), and a return target preferring its enabled trigger then its input.

## State model

Maintain three separate concepts:

1. **Committed model:** current `CalendarDate | GhostDatePickerRange | null`.
2. **Raw input drafts:** exact string(s) currently in `GhostDatePickerInput` (`single` or `start`/`end`).
3. **Pending calendar range anchor:** `CalendarDate | null` held locally while choosing a range in the modal calendar.

| Action                                                | Result                                                                                                                                                                                        |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type or paste in input                                | Preserve exact text; no model update and no caret-moving reformatting. IME composition never commits.                                                                                         |
| `Enter` in an edited input                            | Attempt a commit; call `preventDefault()` to prevent implicit form submission for that keystroke.                                                                                             |
| Blur a single input                                   | Attempt a commit.                                                                                                                                                                             |
| Move focus between range inputs                       | Retain both drafts; defer pair-level errors and commit until `Enter` or focus leaves the input pair.                                                                                          |
| Valid text commit                                     | Publish complete value and format display text. Equal date values do not emit duplicate `update:modelValue`.                                                                                  |
| Invalid or incomplete commit                          | Keep draft text and prior committed value; show and associate an error. Never silently clamp, normalize an impossible date, or swap typed endpoints.                                          |
| Clear single input, or both range inputs              | Commit `null`; `required` validity then applies. Clearing only one range endpoint is `incomplete` and preserves the committed pair.                                                           |
| Activate calendar date in single mode                 | Commit and request close.                                                                                                                                                                     |
| First calendar activation in range mode               | Start a new local range anchor; keep popup open and committed value unchanged.                                                                                                                |
| Second calendar activation in range mode              | Sort the two clicked dates, validate, then atomically commit and request close. Clicking the same day twice commits a one-day range.                                                          |
| Invalid second calendar activation                    | Keep the anchor and popup open; announce the error so another endpoint can be chosen.                                                                                                         |
| `Escape`, Close button, or outside dismissal in modal | Discard calendar-only progress; do not commit. Preserve any typed drafts captured when opening.                                                                                               |
| `Escape` in a closed, edited text field               | Restore text from the committed value and clear draft errors; do not change the model.                                                                                                        |
| Activate Trigger                                      | Attempt normal text commit first, then open even if that fails so the calendar can correct invalid input. Cancellation preserves invalid drafts; successful calendar selection replaces them. |

### Loading, empty, disabled, read-only, and error states

- **Disabled and readonly precedence:**
  - Effective visibility is `requestedOpen && !disabled && !readonly`.
  - Entering `disabled` or `readonly` cancels calendar progress, requests `open = false`, and immediately removes the interactive modal surface even if the parent ignores `update:open`.
  - Re-enabling follows the current controlled `open` prop (a retained `true` reopens).
  - `readonly` leaves text focusable and selectable but prevents editing and clearing. `disabled` blocks all interaction.
- **Configuration and external invalidity:**
  - `minValue > maxValue` is a `configuration` error and disables date selection.
  - Invalid external values or changed constraints do not rewrite the model: display the supplied value where representable, expose an error, and block validation for editable controls.
  - `invalid` prop adds `external-invalid` and combines with internal errors.
  - Changes to `parse`, `format`, or `locale` preserve dirty text and revalidate it on the next commit; pristine text reformats immediately.
- **Range validation policy:**
  - Ranges are inclusive (`start <= end`); equal endpoints are valid.
  - Built-in bounds (`minValue`/`maxValue`) and `isDateDisabled` check both endpoints.
  - **Unavailable dates inside a range are permitted by default**, matching `GhostCalendar`. Consumers needing contiguous availability, maximum stay, or booking rules use `validateRange`. Never scan arbitrarily long ranges on every render or keystroke.
- **Native constraint validation and open-modal `invalid` events:**
  - Keep native validity synchronized on the visible input(s) while typing so invalid/incomplete drafts cannot silently submit the previous hidden value (including via `form.requestSubmit()`).
  - An uncommitted dirty draft uses the `uncommitted` error code (default message `"Confirm this date"`) for native constraint validity until `Enter`/blur; visual error announcements wait for a commit attempt.
  - As with native controls, `novalidate`, `form.submit()`, and direct `FormData` extraction bypass validation; direct `FormData` returns the committed hidden value.
  - Readonly controls follow HTML's native constraint-validation exemption (externally invalid readonly values expose errors but do not block submission). Disabled controls likewise do not validate.
  - While the modal is open, editable inputs are outside its inert boundary: intercept their native `invalid` events with `preventDefault()`, announce the error inside the dialog, and focus an internal error-summary target (`tabindex="-1"`, named, omitted when not needed). The form remains invalid and submission remains blocked without forcing focus into an inert input or requiring the parent to accept a close request. Applies to both `requestSubmit()` and `reportValidity()`.

### Async behavior

Parsing and validation are synchronous. Consumers own remote availability loading and pass updated constraints (`minValue`, `maxValue`, `isDateDisabled`, `disabled`, `invalid`); `GhostDatePicker` revalidates any pending range when constraints change and checks again before committing.

## Consumer data

- All public values are Gregorian date-only `CalendarDate` values in years `0001`–`9999`. JavaScript `Date`, timestamps, time zones, and date-time values are rejected.
- Default strict ISO parsing rejects whitespace, missing zero-padding, impossible dates (e.g. Feb 30, non-leap Feb 29), overflow, and ambiguous localized strings.
- Display formatting never alters ISO form serialization.
- A thrown `parse` callback is treated as an invalid draft (`parse` error); a thrown `format` callback falls back to ISO with a development diagnostic.
- Custom callbacks do not bypass bounds or availability validation and must round-trip valid displayed dates.
- Consumer-owned `CalendarDate` and range objects are never mutated.

## Accessibility contract

### Semantics and relationships

- **Inputs:** Native `<input type="text">` with visible labels and linked format/error descriptions (`aria-describedby`), not `role="combobox"` or `role="spinbutton"`. Range mode uses a named group (`role="group"`) plus distinct Start date and End date labels.
- **Trigger:** Native `<button type="button">` with `aria-haspopup="dialog"`, `aria-expanded`, and `aria-controls`; accessible name includes the selected date or range and is overridable via native ARIA attributes.
- **Content:** Named `role="dialog"`, `aria-modal="true"`, background inert, trapped focus, and a visible Close button (`closeLabel`, default `'Close date picker'`), following the [WAI-ARIA APG Modal Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [Date Picker Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) patterns.
- **Error summary:** Inside the dialog when validation fails while open (`tabindex="-1"`, accessible name, omitted when not needed).

### Keyboard interaction

- **Trigger:** `Enter` / `Space` opens the modal (attempting text commit first).
- **Closed input:** `Enter` attempts commit and prevents implicit form submission; `Escape` in an edited field restores committed text and clears draft errors; native text editing keys are preserved.
- **Modal dialog:** `Tab` / `Shift+Tab` cycle through the dialog with a single grid `Tab` stop; `Escape` closes the top layer and restores focus.
- **Calendar grid:** `ArrowLeft` / `ArrowRight` move days (reversed in RTL); `ArrowUp` / `ArrowDown` move weeks; `Home` / `End` move to week boundaries; `PageUp` / `PageDown` move months; `Shift+PageUp` / `Shift+PageDown` move years; `Enter` / `Space` activate a selectable date. Outside the grid, preserve native text editing keys.

### Focus behavior

- **Initial focus on open:** Focus the selected date (or range start), else explicit `today`, else the first date of the initial visible month, clamped to `minValue`/`maxValue`. Unavailable dates (`isDateDisabled`) remain focusable and unselectable. If no date can receive focus (for example, all dates out of bounds or disabled), focus the Close button.
- **Initial visible month:** Committed date / range start -> `defaultVisibleMonth` -> explicit `today` -> `GhostCalendar`'s deterministic January 2024 fallback. Never read the client clock during SSR.
- **Return focus on close:** Escape, single/range completion, and Close restore focus to the opener (preferring enabled trigger, then input). If the opener has disappeared or is disabled, focus the input if available; otherwise let the ancestor focus scope restore focus. Do not restore focus if a controlled parent ignores close and keeps the dialog open.
- **Outside dismissal:** Pointer activation outside dismisses the modal without activating underlying form controls.

### Assistive technology expectations

- Preserve `GhostCalendar`'s localized month/day labels and month-change live announcements. The trigger names dates by the same rule as the calendar: Gregorian months and days in every locale.
- Add a polite range instruction (e.g., `"Choose an end date"`) after the first range activation and polite validation feedback without duplicate month announcements.
- UI instructions and error strings are consumer-localizable (`messages`, `validationMessage`, `closeLabel`, ARIA attributes); `locale` alone does not promise built-in translations of every English string.

## Rendering and customization

- Headless parts merge consumer `class`, `style`, ARIA attributes, and event handlers without overwriting them.
- `GhostDatePickerCalendar` renders a default `GhostCalendar` header/navigation/grid and accepts an optional default slot for custom `GhostCalendar*` part composition.
- `GhostDatePickerContent` renders `GhostDatePickerCalendar` and an optional error summary; its default slot supports custom help/error content alongside `openCalendar()` and `close()` from the root slot.
- `@ghostvue/themes` provides optional styled wrappers using `--ghost-*` tokens. Sizes follow the shared control scale (`control.size.md` for the inputs and trigger, `control.size.sm` for the close button and calendar parts), which floors to >= 44px touch targets on coarse pointers.

## Environment behavior

### SSR and hydration

- Deterministic SSR-safe IDs (`useGhostId`), no setup-time DOM work, and no client clock reads during SSR (document supplying `today` for ordinary current-month UX).
- Deterministic closed and initially open (`defaultOpen` / `open: true`) SSR and hydration.
- Clean listener and portal/focus-scope cleanup on unmount; supports nested dialogs and portaled content.

### Mobile and touch

- Same commit and modal interaction policy on touch (no automatic mobile sheet in v1).
- Constrain content to the viewport, allow named scroll regions when needed, avoid forcing the software keyboard open on calendar entry, and provide >= 44px themed touch targets on coarse pointers (fine pointers keep the mapped control height, at least 28px).
- Verify zoom, forced colors, and reduced motion.

## Performance

- Synchronous parsing and validation only; no range-scanning loops over arbitrarily long ranges on every render or keystroke.
- Reuses `GhostCalendar`'s single-month (~42 cells) grid without virtualization.

## Composition

- Reuses `@internationalized/date` (`CalendarDate`), `GhostCalendar`, `GhostDialog` / `GhostDialogContent`, `useFloating`, `useFocusScope`, `useNativeFormReset`, `useGhostId`, `useControllableState`, and `GhostFieldControl`.
- Composes `GhostDialogContent` with `useFloating` rather than modifying `GhostPopover` so `GhostPopover` remains non-modal and `GhostDialog` remains the single owner of modal focus trapping, inerting, scroll lock, and dismissable-layer stacking.

## Test plan

- **Unit & state tests (`use-ghost-date-picker.test.ts`, `use-ghost-calendar.test.ts`, `use-focus-scope.test.ts`):**
  - Strict ISO parsing (including leap days), thrown/invalid callbacks, empty/partial/reversed ranges, two clicks on one day, restarting an existing one-day range, selecting an earlier second endpoint, invalid drafts preserving committed model, `validateRange` rejection, changed constraints, controlled parents accepting/ignoring proposals, external updates during editing, IME composition, canceled resets, and `disabled`/`readonly` transitions.
  - Calendar `select` event ordering, repeated-date activation, disabled suppression, controlled-empty `modelValue=null` normalization, and unchanged existing Calendar output behavior.
  - `useFocusScope` readiness/target resolver defaults and regressions.
- **Vue component & SSR tests (`GhostDatePicker.test.ts`, `GhostCalendar.test.ts`, `GhostDialog.test.ts`):**
  - Headless and themed ref/slot/binding preservation, `GhostField` integration (single and named-group range), SSR/hydration for closed and open states, no leaked document listeners, and `GhostDialogContent` unchanged-default regressions.
- **Browser, accessibility, and keyboard tests (`tests/e2e/ghost-date-picker.spec.ts`, `ghost-calendar.spec.ts`, `form-reset.spec.ts`, dialog browser spec):**
  - Press every documented key and assert real focus (`toBeFocused()`) and ARIA state; cover Tab wrap, RTL arrow reversal, nested overlays, outside dismissal without click-through, unavailable/all-disabled grids, trigger removal, range cancellation, and open/closed axe scans.
  - Real `FormData`, invalid submission, `requestSubmit()` and `reportValidity()` with dirty text and while modal is open, ignored controlled close, focusable in-dialog error summary, readonly validation exemption, `disabled`/`readonly` overriding `open=true`, required fields, reset, and custom `name`/`startName`/`endName`/`form` ownership.
  - Zoom, forced colors, reduced motion, and touch target sizing.
- **Type tests:**
  - Reject plain strings, `Date`, date-times, malformed ranges, and asynchronous callbacks; verify Calendar preserves existing output signatures while accepting `modelValue=null`.

## Documentation plan

- `docs/components/date-picker.md`: API reference, accessibility guidance, `today` SSR guidance, `GhostField` range group pattern, and a prominent `validateRange` example rejecting interior unavailable dates.
- Typed runnable examples under `examples/date-picker/`: `basic`, `range`, `controlled`, `validation` / `form-reset`, `custom-format` / `locale`, `rtl`, `nested-dialog`, and `themed`, registered via the repository's example and manifest conventions.
- Update `GhostCalendar` and `GhostDialog` docs, types, and manifests for their additive contracts; update only the DatePicker row in `docs/roadmap.md` during implementation.

## Compatibility and release impact

- Adds `GhostDatePicker*` and `useGhostDatePicker` to `@ghostvue/vue` and `@ghostvue/themes` (minor Changesets for both packages at implementation time).
- Additive, backwards-compatible extensions to `GhostCalendar` (`select` / `onSelect`, `modelValue: ... | null` input) and `GhostDialogContent` / `useFocusScope` (`focusReady`, `initialFocus`, `returnFocus`).
- No new runtime dependency.

## Open architectural questions

None. All architectural and behavioral decisions in [GHO-103 — DatePicker design plan](https://linear.app/ghost-vue/document/gho-103-datepicker-design-plan-b9c1e8db30cb) were approved by zprue743 on 2026-11-17 (GHO-207). Manual assistive-technology review is required before stable release. The
[field and form error flow amendment](#field-and-form-error-flow-amendment),
including FE1–FE4, was approved by zprue743 on 2026-12-02.

## Field and form error flow amendment {#field-and-form-error-flow-amendment}

> [!IMPORTANT]
> **Approved on 2026-12-02 by zprue743.** The maintainer chose automatic flow
> over a documented bridging pattern on 2026-12-01: picker errors flow into the
> surrounding `GhostField` and `GhostForm` without consumer wiring. The rules
> below specify that decision, and the choices marked FE1–FE4 were confirmed
> on 2026-12-02. The implementation shipped with its tests, the
> `date-picker/form` example, and Changesets.

### Problem

- **Two sources, wrong message.** With `validateRange` or `isDateDisabled`, a
  rejected commit keeps the typed text and the previous committed value. A
  `GhostForm` schema sees only the committed value, so a field that visibly
  holds dates announces the form's empty-value message (for example "Choose a
  check-in date"). The picker's reason (for example "Stays are limited to 14
  nights") reaches only the root slot `errors`, so consumers render it beside
  the field by hand.
- **Stale submission.** `GhostForm` sets `novalidate` by default, so the
  picker's native custom validity does not block its submit. A rejected draft
  typed over a valid committed value submits the stale value.
- **Untyped themed slot.** The themed root is a render-function component
  without slot types, so its default slot props resolve to `any` and
  `errors.map((e) => …)` fails under `noImplicitAny`.

### Terms

- **Bridged input:** a `GhostDatePickerInput` rendered inside a `GhostField`.
  Its **host field** is the nearest ancestor `GhostField` of that input. The
  renderless root's position does not matter, so the existing pattern of
  fields inside `GhostDatePicker` works.
- **Flowing errors:** entries of the root slot `errors` routed to a host field
  under [Routing](#fe-routing). Messages are the final strings, already passed
  through `validationMessage`.
- **Form messages:** a named field's messages from schema issues and
  `setFieldErrors`, as `GhostForm` reports them today.

### Routing (FE1) {#fe-routing}

- An error with `part: 'single'`, `'start'`, or `'end'` flows into the host
  field of the input rendering that part.
- An error with `part: 'range'` (`range-order`, `range-validation`, and range
  `required` and `external-invalid`) flows into exactly one field: the host
  field of the `start` input, or of the `end` input when `start` is not
  bridged. The start input comes first in DOM order, so focus after a failed
  submit lands on the field that holds the reason, and only one field
  announces it.
- When both inputs share one host field, that field receives every flowing
  error once.
- Errors keep the order of the slot `errors` list. An error with the same
  `code` and `part` appears once.
- **Not flowing:**
  - Calendar-only errors, such as a rejected second range activation while
    the dialog is open. They describe calendar progress, not the form value,
    and stay announced inside the dialog.
  - Every error of a `disabled` or `readonly` picker, matching the native
    constraint-validation exemption. They stay in the slot and the picker's
    own descriptions.
- **Timing:** flowing errors appear and clear in the same tick as the slot
  `errors`: on a commit attempt (`Enter`, blur, focus leaving the range pair),
  on a validation attempt, and on changed values or constraints. A valid
  commit, `Escape` restoring committed text, a reset, or a changed external
  value removes them. `GhostForm`'s `validateOn` and `revalidateOn` neither
  delay nor hide them, because they describe text the schema cannot see.

### One message per field (FE2)

Picker codes fall into two classes:

| Class            | Codes                                                                                                                 | Describes                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Draft-describing | `parse`, `incomplete`, `min`, `max`, `unavailable`, `range-order`, `range-validation`, `uncommitted`, `configuration` | The text or value on screen    |
| Value-state      | `required`, `external-invalid`                                                                                        | The value the form also checks |

A host field's message list (`GhostField` slot `error` and `errors`,
`GhostFieldError` `message` and `errors`, and for a named field in a form,
`getFieldError(P)` and `getFieldErrors(P)`) is chosen by the first rule that
applies:

1. **Draft-describing picker errors flow into the field:** list those picker
   messages only. Form messages for the field are withheld, not deleted, and
   return once the picker errors clear if they are still current.
2. **The field has form messages:** list the form messages only. Value-state
   picker errors are withheld, because the form owns the copy for an empty or
   invalid value.
3. **Otherwise:** list the value-state picker messages.

| Situation (max-stay example, `required` field)                | Field message                     |
| ------------------------------------------------------------- | --------------------------------- |
| Empty, form submitted                                         | Schema's "Choose a check-in date" |
| 20-night range typed and blurred, rejected by `validateRange` | "Stays are limited to 14 nights"  |
| Same text, form submitted                                     | "Stays are limited to 14 nights"  |
| Text corrected to a valid range and committed                 | None, or the schema's message     |
| `Escape` restores committed empty text                        | Schema's message, if current      |

Announcement:

- The host field's `GhostFieldError` stays the only live region
  (`role="alert"`) for that field. Its default content is the first message, so
  a change is announced once.
- When a host field has a registered `GhostFieldError`, the bridged input does
  not link the picker's own `error-description` for errors routed to that
  field. It relies on the field's error id that `GhostFieldControl` already
  supplies in `aria-describedby`. Without a registered `GhostFieldError`, or
  when the field is explicitly `:invalid="false"`, the input keeps the picker's
  own description as today.
- For a range error routed to the `start` field, the `end` input keeps linking
  the picker's own description. That text is not a live region, so focusing
  the end input still explains the problem without a second announcement.
- While the dialog is open the host field sits in the inert background. The
  in-dialog error summary remains the announced message (existing contract).

Field state:

- A non-empty message list makes the host field invalid: `data-state="invalid"`
  on the root, and `invalid: true` with `aria-invalid="true"` from
  `GhostFieldControl`. The field's `invalid` binding returned to the input only
  combines into `aria-invalid`; it never creates a picker error, so there is no
  feedback loop.
- An explicit boolean `invalid` on `GhostField` still overrides the display:
  `false` hides every message, including picker messages, and `true` forces
  the invalid state.

### Without a form (FE3)

- **Inside a `GhostField` with no ancestor form, or without `name`:** errors
  flow into the field only. The field becomes invalid and `GhostFieldError`
  shows the picker message. Rules 1 and 3 apply; there are no form messages.
- **Outside any `GhostField`:** unchanged. The picker keeps its visually hidden
  error descriptions, `aria-invalid`, slot `errors`, native custom validity, and
  in-dialog summary.

### Form integration (FE4)

For a host field `<GhostField name="P">` under `GhostForm` or a
`useGhostForm` context, picker errors are a layer separate from schema and
imperative errors:

- **Reads:** `getFieldError(P)`, `getFieldErrors(P)`, and the `fieldErrors`
  record follow FE2. `isFieldInvalid(P)`, `isInvalid`, `isValid`, and root
  `data-state="invalid"` count flowing picker errors. `getFieldIssues(P)` and
  `issues` append each flowing picker message as `{ message, path }`, with
  `path` equal to `P.split('.')`, the shape `setFieldErrors` already uses.
  Schema and imperative issues are not removed from `issues`.
- **Submit:** a submit attempt (a native submit event or `submit()`) first
  marks validation as attempted on every enabled, editable picker bridged into
  that form, as the native `invalid` event does today. That reveals
  `uncommitted` and `required` without committing drafts. Schema validation
  then runs as today. If any bridged picker still has flowing errors when
  validation settles, the result is `{ status: 'invalid', issues }` with picker
  issues after schema issues. `invalid` / `onInvalid` fires with `fieldErrors`
  per FE2, `submit` / `onSubmit` does not fire, and `focusInvalidOnSubmit`
  focuses the first `aria-invalid="true"` control in DOM order, which is the
  picker input. This closes the stale-submission gap. Picker state is read when
  validation settles, so an error that appears or clears during an async
  schema check is reflected.
- **Explicit validation:** `validate()` does the same as submit without
  submitting. `validateField(P)` marks only pickers bridged to `P` as attempted
  and includes their issues.
- **Ownership:** `clearErrors()`, `clearErrors(P)`, `setFieldErrors(P, [])`,
  and `setFormErrors()` do not remove picker errors; the picker owns them. An
  explicit `:invalid="false"` on the field hides them but does not unblock
  submit, matching how that override treats schema errors today.
- **Reset:** imperative `reset()` and a native reset clear form state as today
  and clear the validation-attempted state of bridged pickers. A native reset
  also clears drafts (existing contract). Imperative `reset()` does not change
  drafts, so an error that still describes visible text stays shown.
- **Lifecycle:** picker errors follow the field's form registration. Renaming
  the field moves them to the new path; unmounting the input, the field, or the
  picker removes them in the same tick.
- **Internal hook:** the bridge uses non-exported additions to the internal
  field and form contexts. `GhostField`, `GhostForm`, and `useGhostForm` gain no
  public props, events, slots, or exports. Other controls do not adopt the hook
  in this amendment.

### Themed slot typing

- The themed `GhostDatePicker` declares
  `slots: Object as SlotsType<{ default: GhostDatePickerSlotProps }>`, following
  `packages/themes/src/ghost-tags-input.ts`. Its default slot props then match
  the headless root, and `errors` is `GhostDatePickerError[]`. There is no
  runtime change.
- A type test under `packages/themes/type-tests/`, compiled with
  `noImplicitAny`, proves that `errors.map((e) => e.message)` compiles, that
  `e.code` is `GhostDatePickerErrorCode`, and that a wrong slot prop fails with
  `@ts-expect-error`.
- The implementation change lists any other themed wrapper whose slot props
  resolve to `any`. Fixing those is out of scope.

### Contract decisions for review

- **FE1:** a range-scoped error goes to the `start` host field only, not to
  both endpoint fields.
- **FE2:** draft-describing picker errors take precedence over form messages,
  and form messages take precedence over value-state picker errors.
- **FE3:** errors flow into a `GhostField` even without a form.
- **FE4:** picker errors block `GhostForm` submit, are revealed by a submit
  attempt, and cannot be cleared by the form's error APIs. Disabled and
  readonly pickers report nothing.

### Test plan additions

- **Vue component tests:** routing for single mode, range with two fields,
  range with one shared field, and an unbridged start input. Cover each FE2
  rule with the max-stay example, and assert the form's empty-value message is
  absent while rejected text is visible. Assert `aria-describedby` has the
  field error id and not the picker error id, and that exactly one non-empty
  `role="alert"` exists per field. Cover clearing on valid commit, `Escape`,
  and reset; no flow from disabled, readonly, or calendar-only errors;
  explicit `invalid` overrides; field rename and unmount; and fields without a
  form or name.
- **Form tests:** submit with a rejected draft over a valid committed value
  returns `invalid`, emits no `submit`, and focuses the input; `submit()` and
  `requestSubmit()` with an uncommitted draft reveal `uncommitted`;
  `clearErrors` keeps picker errors; issue shape and order; an async schema
  with the picker error changing before validation settles.
- **Browser tests:** a range inside `GhostForm` with a maximum stay. Type a
  rejected range and blur, then assert the field error text and
  `aria-invalid`. Submit and assert `toBeFocused()` on the start input. Run axe
  with the dialog open and closed.
- **Type tests:** the themed slot test above.

### Documentation and release plan

- `docs/components/date-picker.md`: a "Use with GhostForm" section, error
  routing for the range `GhostField` pattern, and a registered example of a
  date range inside `GhostForm` with a maximum stay. Note the flow in the field
  and form pages.
- Changesets for `@ghostvue/vue` (field, form, and picker behavior) and
  `@ghostvue/themes` (slot typing).
- **Compatibility:** standalone pickers are unchanged. A picker inside a
  `GhostField` now marks the field invalid, shows its message in
  `GhostFieldError`, and moves `aria-describedby` from the picker's description
  to the field error. Consumers who render slot `errors` beside the field
  should remove that copy to avoid a duplicate. Inside `GhostForm`, rejected or
  uncommitted drafts now block submit. No public API is added or removed.

## Presets, month and year choice and typed models amendment {#date-picker-0-9-0-amendment}

> [!IMPORTANT] **Approved by @zprue743 on 2026-12-25 for `0.9.0`**, as written in
> [PR #1138](https://github.com/zprue743/ghostvue/pull/1138).
> **Implemented**: the [model types](#date-picker-model-types) with the reset
> that goes with them, [`commit`](#date-picker-commit) and the
> [recipes](#date-picker-recipes). Where a part that ships differs from the
> text above this section, this section replaces it.

### What changes

| Need                                              | Answer                                                          | Cost               |
| ------------------------------------------------- | --------------------------------------------------------------- | ------------------ |
| `v-model` types that follow the mode              | [Fix](#date-picker-model-types), almost types only              | One check on reset |
| Preset buttons such as "Last 7 days"              | [Addition](#date-picker-commit): one slot function, `commit`    | Logic in the root  |
| Jump to a month or a year                         | The [calendar's new parts](/specs/calendar#calendar-month-year) | None in the picker |
| A clear button                                    | [Recipe](#date-picker-recipes), with today's API                | Documentation      |
| Separate day, month and year segments, two months | [Not now](#date-picker-not-now)                                 | None               |

### Model types {#date-picker-model-types}

`update:modelValue` is typed `CalendarDate | GhostDatePickerRange | null` in
both modes today. As for
[`GhostSlider`](/specs/slider#narrowed-model-typing-amendment), the emitted type
follows `selectionMode`:

| `selectionMode`       | Emitted type                   |
| --------------------- | ------------------------------ |
| omitted or `'single'` | `CalendarDate \| null`         |
| `'range'`             | `GhostDatePickerRange \| null` |
| only known at runtime | The union, as today            |

The type is exported as `GhostDatePickerModelValue<Mode>`. `modelValue`,
`defaultValue` and the slot's `value` keep the wide type, because a parent can
still supply a value of the other shape, which the picker reports as a
`configuration` error. A ref that can hold `null` compiles, and a
`shallowRef<CalendarDate>` without `null` does not, because clearing the field
emits `null`.

One path breaks the type today: a form reset of an uncontrolled picker emits a
`defaultValue` of the wrong shape, such as a range in single mode. It emits
`null` instead.

### `commit` for presets {#date-picker-commit}

**Today** a preset button can only assign the model. Three things go wrong:

- A rejected draft survives when the preset equals the current value. With "1 to
  7 January" committed and "junk" typed as the start, a button that assigns 1 to
  7 January leaves "junk" and its error on screen, because the value did not
  change.
- A preset that breaks `maxValue` or `validateRange` replaces a valid value and
  is then marked invalid.
- An uncontrolled picker cannot have presets.

**Contract.** The root slot and `useGhostDatePicker` gain
`commit(value): boolean`. In the slot, `value` is
`GhostDatePickerModelValue<Mode>`. The composable has no mode parameter and
takes `GhostDatePickerValue`; a value of the wrong shape is refused.

- It applies the same rules as choosing in the calendar: shape, bounds,
  `isDateDisabled` for both ends, order and `validateRange`. A range is not
  sorted: a reversed one is a `range-order` error.
- **Accepted:** drafts, their errors and a half-chosen range are cleared, the
  dialog closes if it is open, and `update:modelValue` fires once if the value
  is different. It returns `true`, also when a controlled parent then refuses.
- **Rejected:** it returns `false`. The committed value, drafts, a half-chosen
  range and the dialog stay as they are. With the dialog open, the reason is
  shown and announced where a rejected calendar choice is. With it closed,
  nothing else happens, because the field's own value is still valid and must
  not block its form. The application says why next to its button.
- `commit(null)` empties the field, as `clear()` does, and also closes the
  dialog.
- A `disabled` or `readonly` picker ignores it and returns `false`.

There is no `presets` prop and no list part. Labels, grouping, the layout beside
or above the calendar, and what "this quarter" means belong to the application.

### Recipes {#date-picker-recipes}

**`date-picker/presets`** puts buttons above the calendar:

```vue
<GhostDatePicker
  v-slot="{ commit }"
  v-model="period"
  selection-mode="range"
  :max-value="today"
>
  <!-- inputs and trigger -->
  <GhostDatePickerContent>
    <div role="group" aria-label="Quick ranges">
      <GhostButton
        v-for="preset in presets"
        :key="preset.label"
        @click="commit(preset.range())"
      >
        {{ preset.label }}
      </GhostButton>
    </div>
    <GhostDatePickerCalendar />
  </GhostDatePickerContent>
</GhostDatePicker>
```

- The example contains Today, Last 7 days, Last 30 days and This quarter. Both
  ends count, so "Last 7 days" is `today.subtract({ days: 6 })` to `today`.
  `commit` refuses a range past `maxValue` and does not shorten it, so the
  example ends "This quarter" at the earlier of the quarter's last day and
  today.
- `today` comes from the application, in the time zone it reports in. The picker
  never reads the clock.
- When the dialog opens, focus goes to the calendar as today. The buttons come
  before it in Tab order. They are plain buttons, with no pressed state, because
  the same days can match two presets.

**A clear button** calls the slot's `clear()`, which exists. Outside the dialog
it sits after the trigger, is rendered only while there is a value and the
picker is editable, and moves focus to the input, because it disappears. The
guide shows it with an accessible name such as "Clear dates".

**`date-picker/birthday`** replaces the header with the month and year selects,
sets `maxValue` to today and `minValue` to 120 years earlier.

### Not now {#date-picker-not-now}

- **Segments for day, month and year.** They stay a non-goal. The date picker
  and the approved [time picker](/specs/time-picker) and
  [date-time picker](/specs/date-time-picker) are text fields: one Tab stop
  each, with paste and a phone keyboard. Segments need three stops for each
  date, six for a range, and their own rules for paste, deletion and screen
  readers. A later change to segments would cover all three together.
- **Two months in the dialog.** Seven 44 px columns already fill a 320 px phone.
  A wide page can use the
  [two-calendar recipe](/specs/calendar#calendar-two-months) without a dialog.
- **Several single dates.** They have no form in one or two text fields. Use
  [`GhostCalendar`](/specs/calendar#calendar-multiple).
- **A `presets` prop.** See above.

### Evidence {#date-picker-0-9-0-evidence}

| Invariant                                                                 | Violating example                                                         | Evidence                                                                    |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| The emitted type matches the mode                                         | `shallowRef<CalendarDate \| null>` compiles with a range picker           | Strict-template fixture for both packages, with an expected error per row   |
| An accepted preset leaves no draft and no error                           | "junk" stays in the start field after choosing the current value          | Vue, equal and different value                                              |
| A preset cannot commit what the calendar would refuse                     | "Last 30 days" passes a 14-night limit                                    | Vue, one case for each rule                                                 |
| A refused preset changes nothing                                          | The dialog closes on the old value, or a valid form can no longer be sent | Browser: dialog open with one announcement, and closed followed by a submit |
| A reset never emits a value of the other shape                            | A range `defaultValue` reaches a single picker's handler                  | Vue                                                                         |
| One preset emits at most once                                             | `null` is emitted before the range                                        | Vue                                                                         |
| A preset during a half-chosen range ends it                               | The next day chosen completes the old range                               | Vue                                                                         |
| The four presets have the right ends                                      | On March 1, 2028, "Last 7 days" starts on February 23                     | Unit tests of the example across a leap day, a year end and a quarter end   |
| Focus returns to the trigger after a preset, and to the input after clear | Focus falls to `body`                                                     | Browser, three engines                                                      |
| Pickers without presets behave as before                                  | A slot or context change breaks them                                      | Existing tests, unchanged                                                   |

### Compatibility and release

- Minor for both packages. `commit` and the type are additive. The
  `GhostDatePicker` and `@ghostvue/vue` budgets are close, so the build measures
  and raises only what it needs.
- `InstanceType<typeof GhostDatePicker>` stops resolving for the headless
  export, as it did for `GhostSlider`. The component exposes no members, so
  nothing replaces it. The Changeset says so.
- The "date presets" non-goal then reads: a built-in list of presets.

### Approved choices

1. Presets are the application's own buttons, and `commit` makes them safe.
2. Date entry stays one text field for each date.

## Size and width {#date-picker-size-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210), and implemented. Where the
> text above differs, this section replaces it.
> [Themed sizes and tones](../plans/themed-sizes-and-tones.md) explains which
> controls get a size and which do not.

Themed parts in `@ghostvue/themes`:

| Part                     | Prop    | Type                   | Default | Contract                                                                                         |
| ------------------------ | ------- | ---------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `GhostDatePickerInput`   | `size`  | `'sm' \| 'md' \| 'lg'` | `'md'`  | Height, font size and padding follow `control.size.<size>`. The width still fits a full date.    |
| `GhostDatePickerInput`   | `block` | `boolean`              | `false` | Takes the width that is left in its container instead of the width of a date. Sets `data-block`. |
| `GhostDatePickerTrigger` | `size`  | `'sm' \| 'md' \| 'lg'` | `'md'`  | Height and minimum width follow `control.size.<size>`.                                           |

- Input and trigger are siblings and the root renders no element, so each takes its
  own `size`, as on the [Combobox](/specs/combobox#combobox-size). The calendar in the
  popover keeps its size.
- In a flex row with the trigger, a `block` input gives the trigger its width first
  and shrinks to the rest. On its own line it is 100% wide.
- Two `block` inputs of a range share one line only while both dates fit. In a
  narrower container they wrap onto two lines. The example in the documentation shows
  the flex row that does this.
- The rest follows the select's
  [Control size amendment](/specs/select#control-size-amendment). The types are
  exported as `GhostDatePickerInputSize` and `GhostDatePickerTriggerSize`.
- `GhostTimePickerInput` already has both props. Themed `GhostTimePickerTrigger` gets
  the same `size` here, so that a small or large input has a trigger that fits. It is exported as
  `GhostTimePickerTriggerSize`.
- Without `size`, `<GhostDatePickerInput size="20">` sets the native width in
  characters today. The themed width wins over it, so it has no visible effect, and it
  becomes a type error, as it did on the Combobox.

The cost is about 0.25 kB, script and CSS, gzipped (estimate).

| Must hold                                                                                                                                      | Would break it                                                                              | Evidence                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| At each size and density, input and trigger are as tall as a `GhostInput` of that size, within 0.5px                                           | An `sm` input beside an `md` trigger                                                        | The size parity browser fixture that Select uses, with rows for the date and time pickers |
| With `block`, input and trigger fill a 240px grid cell without overflow, `ltr` and `rtl`, and no date is cut off, for one date and for a range | The input is 100% wide and pushes the trigger out, or two range inputs squeeze `2026-12-26` | Browser test of the bounding boxes and of the scroll width of each input, at each size    |
| The error text of the field and the trigger stay visible with `block`                                                                          | The row clips them                                                                          | The same test inside `GhostField` with an error                                           |
| `YYYY-MM-DD` is not cut off at any size without `block`                                                                                        | `lg` text in an `md` width                                                                  | The existing placeholder width test, at each size                                         |
| Without the props, nothing changes                                                                                                             | A new attribute or width                                                                    | Wrapper unit test and the current screenshots                                             |

## Available height amendment {#available-height-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1321](https://github.com/zprue743/ghostvue/pull/1321). Implemented in [PR #1326](https://github.com/zprue743/ghostvue/pull/1326). It covers `GhostDatePickerContent` and `GhostTimePickerContent`, also inside
> `GhostDateTimePicker`.

**Problem.** Both parts measure how much room they have beside the input, but only
the themed recipe may use it: the custom property has a private name. An app that
styles the picker itself has no way to limit its height. At 375px wide with 200%
text, `examples/date-picker/basic.vue` opens 104px above the top of the window,
with the close button and "Previous month" out of reach, and
`examples/date-picker/range.vue` about 230px above.

**Contract.** The property gets a public name. What it measures does not change.

| Part                     | Public name                            | Private name today                      |
| ------------------------ | -------------------------------------- | --------------------------------------- |
| `GhostDatePickerContent` | `--ghost-date-picker-available-height` | `--_ghost-date-picker-available-height` |
| `GhostTimePickerContent` | `--ghost-time-picker-available-height` | `--_ghost-time-picker-available-height` |

```css
.my-picker-popup {
  max-block-size: var(--ghost-date-picker-available-height);
  overflow: auto;
}
```

- **The private names go away, without an alias.** Names that start with `--_` are
  not public API. `@ghostvue/vue` and `@ghostvue/themes` are released together with
  the same version, so the recipe and the part always agree on the name.
- **Themed pickers** look and scroll as they do now. They read the new name.
- **Keyboard.** Nothing changes, and no Tab stop is added. The date picker is a
  modal dialog that starts with its close button and has the month buttons and the
  days, and it already scrolls the focused one into view. In the time picker focus
  stays in the input, and the arrow keys scroll the list to the active time.
- **`data-overflow`** is not added. Both parts are complete surfaces that an app
  can always give `overflow: auto`.

**Cost.** None: two names change.

**Tests.** Browser tests at 375px with 200% text for `date-picker/basic` and
`date-picker/range`, which gain the CSS above: the surface is inside the window,
and the close button, both month buttons and the last day can be reached by
touch, wheel and keyboard. The same for the list of `time-picker/headless`. Vue
tests that both names are set while open and gone after close. The screenshots of
the themed pickers stay as they are.

**Compatibility.** Minor Changesets for both packages. The guides and the manifests
list the names. An app that copied the private name from the recipe has to rename
it; the Changeset says so.
