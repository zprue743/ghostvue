---
schemaVersion: 1.0.0
component: GhostSelect
components:
  - GhostSelect
  - GhostSelectTrigger
  - GhostSelectValue
  - GhostSelectContent
  - GhostSelectOption
  - GhostSelectGroup
  - GhostSelectLabel
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'On 2026-11-29, @zprue743 explicitly approved the full GhostSelect contract from PR #512 for implementation in 0.2.0, including the published single-select behavior and the final multiple-select amendments. Approved revision: https://github.com/zprue743/ghostvue/blob/a106429734fdf25c0f54dbdb563d401e881def94/docs/components/select-spec.md. On 2026-12-04 zprue743 approved the narrowed v-model typing amendment with the recommended option for each of Q1–Q3, recorded in PR #775: https://github.com/zprue743/ghostvue/pull/775; types only, no target release yet. On 2026-12-24 zprue743 approved the default open mark amendment with the recommended option for each of Q1–Q3, recorded in PR #989: https://github.com/zprue743/ghostvue/pull/989#discussion_r5047281740. On 2026-12-25 zprue743 approved the list size and position amendment as merged in PR #1017: https://github.com/zprue743/ghostvue/pull/1017. On 2026-12-25 zprue743 approved the clearing, searching and long lists amendment, in the text merged with this record, after an independent review whose blocking findings were applied. Design approval only; not merge approval of any implementation. On 2026-12-30 zprue743 approved the amendment for labels and options before the first opening, as written in PR #1437: https://github.com/zprue743/ghostvue/pull/1437. Design approval only; not merge approval of any implementation. On 2026-12-31 zprue743 approved the option check amendment, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-select.manifest.json
  - packages/vue/manifests/ghost-select-trigger.manifest.json
  - packages/vue/manifests/ghost-select-value.manifest.json
  - packages/vue/manifests/ghost-select-content.manifest.json
  - packages/vue/manifests/ghost-select-option.manifest.json
  - packages/vue/manifests/ghost-select-group.manifest.json
  - packages/vue/manifests/ghost-select-label.manifest.json
  - packages/themes/manifests/ghost-select.manifest.json
  - packages/themes/manifests/ghost-select-trigger.manifest.json
  - packages/themes/manifests/ghost-select-content.manifest.json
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

# GhostSelect specification

**Status:** Approved. This specification covers published single-select
behavior and the multiple-selection contract approved for implementation in
0.2.0.

> [!IMPORTANT]
> **Multiple selection is approved for implementation.** The
> [multiple-selection proposal](#multiple-selection-proposal) defines the
> contract for [#421](https://github.com/zprue743/ghostvue/issues/421). The
> [resolved decisions](#resolved-decisions) record the earlier design review
> and subsequent amendments. Published versions currently support single
> selection. Follow #421 for multiple-selection availability.

> **Amendment (approved 2026-12-03):** a `size` prop on the themed
> `GhostSelectTrigger` is recorded in the
> [Control size amendment](#control-size-amendment). The maintainer
> @zprue743 approved the recommended [contract
> decision](#control-size-contract-decision) (Q1–Q4) on 2026-12-03.

> **Amendment (approved 2026-12-24):** a default chevron on the themed
> `GhostSelectTrigger` is specified in the
> [Default open mark amendment](#default-open-mark-amendment). The maintainer
> @zprue743 approved the recommended [decisions](#default-open-mark-decisions)
> (Q1–Q3) on 2026-12-24.

> **Amendment (approved 2026-12-25):** the open list's height, width, scroll
> position and themed default placement are specified in the
> [List size and position amendment](#list-size-and-position-amendment).

> **Amendment (approved 2026-12-04, implemented for 0.6.0):** a narrower scalar
> `update:modelValue` type for a select with a string `defaultValue` is
> specified in the
> [Narrowed v-model typing amendment](#narrowed-model-typing-amendment).

> **Amendment (approved 2026-12-25, implemented):** `Space` can continue a
> typeahead query. See [Space in a typeahead query](#space-in-typeahead).

> **Amendment (approved 2026-12-25):** patterns for clearing a choice and for long
> lists, with no new API. See
> [Clearing, searching and long lists](#clearing-and-searching-amendment).

> **Amendment (approved 2026-12-30 for 0.12.0, implemented):** a label and a shorter list in the server's HTML. See
> [Labels and options before the first opening](#lazy-options-amendment).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** a check for chosen options when several can be chosen. See
> [Check for several chosen options](#option-check-amendment).

## Purpose and user problems

`GhostSelect` is an accessible single-value select built from the WAI-ARIA APG
[Select-Only Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/)
pattern. It targets DataTable surfaces (page-size choices, categorical filters,
filter operators) and ordinary form fields composed with `GhostField`.

Sighted users get a compact trigger showing the current choice and a positioned
list of options. Keyboard and assistive-technology users get combobox + listbox
semantics, arrow-key roving among options, printable-character typeahead, and
labeled options inside `GhostField`. The control participates in native HTML
forms via a visually hidden submit input and `useNativeFormReset`, consistent with
`GhostSwitch` and `GhostNumberInput`.

## Non-goals

- Tag chips, toggle-all, or range selection. Multiple selection itself is the
  [Multiple selection proposal](#multiple-selection-proposal); until it is
  merged and implemented, `GhostSelect` selects one value.
- Combobox with free text entry, filtering, or async search. Use `GhostInput` or
  a future searchable combobox.
- `GhostDropdownMenu` action-menu semantics (`menu` / `menuitem`).
- Option virtualization or async option loading.
- Replacing native `<select>` globally on mobile. Native OS pickers are
  documented as a consumer progressive-enhancement path (see Environment).
- Changing overlay primitive public APIs or inventing a new styling-hooks
  contract (GHO-38).

## Public API

### Parts and exports

Headless `@ghostvue/vue`:

- `GhostSelect` — root provider, value model, form submit input
- `GhostSelectTrigger` — `role="combobox"` anchor
- `GhostSelectValue` — selected label / placeholder slot
- `GhostSelectContent` — portaled listbox surface
- `GhostSelectOption` — `role="option"` item
- `GhostSelectGroup` — optional `role="group"` wrapper
- `GhostSelectLabel` — group label (`id` for `aria-labelledby`)
- `useGhostSelect` — state, registry, and form helpers
- Types for props, exposed refs, context, and composable options

Themed `@ghostvue/themes`:

- The same part names with default list surface, trigger, and option styles

### Props and configuration

#### `GhostSelect` (root)

| Prop           | Type                                     | Default     | Contract                                                                                                                           |
| -------------- | ---------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `string \| undefined`                    | `undefined` | Controlled selected value. Once defined, a later `undefined` clears the selection (`allowControlledUndefined`).                    |
| `defaultValue` | `string \| undefined`                    | `undefined` | Initial value when uncontrolled; omitted means no selection. Form reset restores the current `defaultValue`.                       |
| `name`         | `string`                                 | `undefined` | Visually hidden input `name` for native submit. When omitted, the control does not submit.                                         |
| `disabled`     | `boolean`                                | `false`     | Disables trigger and options; omits value from submit.                                                                             |
| `required`     | `boolean`                                | `false`     | Native `required` and constraint validation on the submit input when `name` is set (not `type=hidden`).                            |
| `invalid`      | `boolean`                                | `false`     | Sets `aria-invalid` on the trigger for Field integration.                                                                          |
| `open`         | `boolean \| undefined`                   | `undefined` | Controlled listbox open state. Omit for uncontrolled.                                                                              |
| `defaultOpen`  | `boolean`                                | `false`     | Initial open state when `open` is omitted.                                                                                         |
| `placeholder`  | `string`                                 | `undefined` | Placeholder text when nothing is selected (also exposed to assistive tech via trigger `aria-label` composition when no selection). |
| `getLabel`     | `(value: string) => string \| undefined` | `undefined` | Label of a chosen value while no mounted option has it. See [the contract](#lazy-options-contract).                                |

`GhostFieldControl` slot props (`id`, `disabled`, `required`, `aria-describedby`,
`aria-invalid`) spread onto `GhostSelectTrigger` (the single tab stop).

#### `GhostSelectTrigger`

| Prop       | Type                  | Default    | Contract                                                          |
| ---------- | --------------------- | ---------- | ----------------------------------------------------------------- |
| `as`       | `string \| Component` | `'button'` | Focusable combobox host. Native `button` uses `type="button"`.    |
| `disabled` | `boolean`             | `false`    | Disables open/close and selection. Combines with root `disabled`. |

#### `GhostSelectValue`

| Prop | Type | Default | Contract                                                                                                                                                                                                                                                                                                |
| ---- | ---- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| —    | —    | —       | With a selection, renders the default slot; its fallback content is the registered `textValue` of the selected option, else what [`getLabel`](#lazy-options-contract) returns, else the raw value. With no selection, renders the named `placeholder` slot; its fallback content is root `placeholder`. |

#### `GhostSelectContent`

| Prop                          | Type                  | Default                | Contract                                                                                   |
| ----------------------------- | --------------------- | ---------------------- | ------------------------------------------------------------------------------------------ |
| `as`                          | `string \| Component` | `'div'`                | Listbox host.                                                                              |
| `placement`                   | `Placement`           | `'bottom'`             | Passed to `useFloating`.                                                                   |
| `offset`                      | same as Popover       | `undefined`            | Floating offset.                                                                           |
| `flip` / `shift` / `strategy` | same as Popover       | defaults match Popover | Collision handling.                                                                        |
| `portal`                      | `boolean`             | `true`                 | `GhostPortal` when open.                                                                   |
| `portalTo`                    | `GhostPortalTarget`   | `'body'`               | Teleport target.                                                                           |
| `lazy`                        | `boolean`             | `false`                | Creates the options when the list first opens. See [the contract](#lazy-options-contract). |

The themed `GhostSelectContent` defaults to `offset` `6` and
`placement="bottom-start"`. The defaults here are the headless ones. See [Popup
position](../standards/public-api.md#convention-popup-position).

#### `GhostSelectOption`

| Prop        | Type      | Default | Contract                                                         |
| ----------- | --------- | ------- | ---------------------------------------------------------------- |
| `value`     | `string`  | —       | Stable option value; unique within the root.                     |
| `disabled`  | `boolean` | `false` | Skipped by pointer, keyboard, and typeahead.                     |
| `textValue` | `string`  | —       | Typeahead string; defaults to trimmed text content when omitted. |

#### `GhostSelectGroup` / `GhostSelectLabel`

`GhostSelectGroup` renders `role="group"` with `aria-labelledby` referencing the
nearest preceding `GhostSelectLabel` id in the same group subtree.
`GhostSelectLabel` renders a non-interactive label element with `useGhostId`.

### v-model contracts

| Role     | Prop         | Emit                | Uncontrolled initial   |
| -------- | ------------ | ------------------- | ---------------------- |
| Selected | `modelValue` | `update:modelValue` | `defaultValue` or none |
| Open     | `open`       | `update:open`       | `defaultOpen`          |

Both use `useControllableState`. Switching controlled ↔ uncontrolled after setup
is unsupported ([GHOST001](../warnings.md#ghost001)). In single mode, `undefined`
is also the controlled empty value: once `modelValue` has been a string, a later
`undefined` clears the selection and stays controlled
(`allowControlledUndefined`), so a parent that accepts a form reset without a
`defaultValue` shows the placeholder, submits `''`, and fails `required`.

Unregistering an option (conditional rendering, consumer filtering, reordering,
or remounting) only removes it from the keyboard and typeahead registry. It never
changes the selection: an uncontrolled value stays selected, keeps submitting
through the form mirror, and `GhostSelectValue` keeps showing the last registered
label for it. No `update:modelValue` is emitted. The selection changes only
through user selection, native form reset, or the parent's controlled
`modelValue`. This intentionally differs from `GhostRadioGroup`, whose items are
the visible control rather than a filtered suggestion list.

### Events, slots, and exposed methods

- `GhostSelect` default slot holds trigger, value, content, and options.
- `GhostSelectValue` default slot renders only when a value is selected and
  replaces the selected label. The named `placeholder` slot renders only when
  nothing is selected and replaces root `placeholder`.
- Exposed template refs (each part): `{ element: HTMLElement \| null, focus(), blur() }`.
- `GhostSelect` exposed: `element` on hidden input when present, else trigger;
  `focus()` focuses the trigger. In multiple mode `element` is the current
  first form mirror (see [Native forms](#native-forms-reset-and-disabled)).

## State model

| Surface      | Attribute / state                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Trigger      | `data-part="trigger"`, `data-state="open" \| "closed"`                                                                               |
| Content      | `data-part="content"`, `data-state="open" \| "closed"`, `data-placement` while open, `hidden` while closed, both delayed by its exit |
| Option       | `data-part="option"`, `data-state="checked" \| "disabled"`                                                                           |
| Root (Field) | `data-state="invalid" \| "disabled"` when applicable                                                                                 |

Content and its listbox stay mounted while closed (with
[`lazy`](#lazy-options-contract), the options from the first opening on) so options keep registering
their labels, so the value text resolves without opening once options
register on the client. Closed content renders
inline (portal disabled) with `hidden` and `data-state="closed"`; the listbox
inside it carries `aria-hidden="true"` and `inert` and has no `tabindex`. The
move out of the portal and `hidden` wait for its own
[exit motion](/specs/presence#menu-list-exits).
Floating positioning, dismiss listeners, and the focus scope run only while
open, so closed content adds no layers.

## Consumer data

Single-value mode takes no consumer collections. Options are compound
`GhostSelectOption` children identified by a stable string `value`, and the
model is one string the component replaces, never mutates.

The proposed multiple mode adds one consumer-owned collection: the `string[]`
model. [Collection ownership](#collection-ownership-empty-values-and-duplicates)
defines who owns that array, how it is copied, and how duplicates and empty
values are read. Options still are not data-driven: there are no item
accessors, object values, or key callbacks.

## Accessibility contract

### Semantics

- `GhostSelectTrigger`: `role="combobox"`, `aria-haspopup="listbox"`,
  `aria-expanded`, `aria-controls` → listbox id, optional `aria-invalid`,
  `aria-required` when root `required`. A consumer `tabindex` is
  kept on every host, so a widget that manages focus itself can take the
  trigger out of the Tab order.
- `GhostSelectContent`: `role="listbox"` and `aria-labelledby` → trigger id
  unless overridden. While open the listbox container has `tabindex="-1"`.
  While closed it has no `tabindex` and carries `aria-hidden="true"` and
  `inert` (see [State model](#state-model)).
- `GhostSelectOption`: `role="option"`, `aria-selected`, roving `tabindex` via
  `useRovingFocus` (`orientation: vertical`).
- Groups: `role="group"` + `aria-labelledby`.

### Keyboard

| Key                                         | Where            | Behavior                                                                                                      |
| ------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------- |
| `Enter` / `Space` / `ArrowDown` / `ArrowUp` | Trigger (closed) | Opens listbox; focus moves to selected enabled option or first/last enabled option for Up/Down.               |
| `Escape`                                    | Content          | Closes listbox; focus returns to trigger.                                                                     |
| `Tab` / `Shift+Tab`                         | Content          | Closes listbox without selecting; focus moves to the stop after / before the trigger.                         |
| Arrow keys / `Home` / `End`                 | Content          | `useRovingFocus` among enabled options.                                                                       |
| Printable keys                              | Content          | Typeahead: accumulate within ~500ms, match `textValue` prefix, cycle matches; focus moves to match.           |
| `Enter` / `Space`                           | Focused option   | Selects option, closes listbox, focuses trigger. `Space` can [continue a query](#space-in-typeahead) instead. |

Keys that belong to an active IME composition (`isComposing`, or the legacy
`keyCode` 229 that WebKit reports for an IME-processed key after
`compositionend`) are ignored by the open listbox: they do not run typeahead,
move focus, select, or close.

Native `button` trigger: `Space`/`Enter` on the closed trigger opens without
duplicate activation from native button semantics (same guard pattern as
`GhostPopoverTrigger`).

#### Space in a typeahead query {#space-in-typeahead}

While a query is active, `Space` extends it if an enabled option's text starts
with the query plus a space, ignoring case. Focus stays on the focused option if
its text starts with the query plus the space, and otherwise moves to the next
enabled option whose text does. The space is not trimmed for this match. Nothing
is selected, and the 500 ms start again. A query also ends when an arrow key,
`Home`, `End` or a pointer moves focus, when an option is selected or toggled,
and when the list closes. If no option matches, `Space` selects the focused
option, so pressing B and then `Space` still selects quickly. `Enter` always
selects. In multiple mode the same rule decides between extending the query and
toggling. `GhostListbox` differs: there `Space` always belongs to a query that
is not empty.

### Focus

- One tab stop on the trigger while closed.
- On open: focus first selected enabled option, else first enabled option; listbox
  receives `useRovingFocus` with vertical orientation.
- Order: "first", "last", typeahead matching, and roving all follow the
  rendered DOM order of the mounted options, not the order they registered in.
  Keyed reordering, inserting options before existing ones, and filtering then
  restoring a list therefore never change keyboard order relative to what is
  displayed. Unmounted options are not navigable.
- On close: restore focus to trigger unless an outside focusable was clicked
  (`useDismissableLayer` + `useFocusScope` `trapped: false`, matching Popover).
- If the focused option unmounts while the list is open, focus moves as in
  multiple mode (S3): the next enabled option, else the previous, else the
  listbox. An option that returns in the same update under a new `key` keeps
  focus, in both modes. From the listbox, the first arrow key lands on the
  list's tab stop (its first enabled option) instead of stepping past it.
- `Tab` / `Shift+Tab` from the open list behave as if the list were not in the
  document: focus moves to the tabbable stop after / before the trigger (or to
  the trigger when there is none). A portaled list sits at the end of
  `<body>`, so the browser's own tab order would otherwise leave the page.
- `visibility: hidden` on content until `useFloating().isPositioned` is true.
- The option that takes focus is scrolled into view inside the list, never by
  scrolling the page. See the
  [List size and position amendment](#list-size-and-position-amendment).

## Rendering and customization

Stable hooks: `data-part`, `data-state`, `data-placement` on content, class
`ghost-select-content` on themed content. Options carry `data-part="option"`.
Themed CSS uses existing `--ghost-*` tokens only. Content merges consumer
`class` (string, array, or object) and `style` with `ghost-select-content` and
its floating position styles, portaled or inline.

Themed `GhostSelectTrigger` follows the
[form control width rule](../themes/default.md#form-control-widths): content
width by default, stretched by a `GhostField` or grid cell, and full width with
its `block` prop (`data-block`). The
[default open mark](#default-open-mark-amendment) adds a chevron to the themed
trigger's `::after`.

## Environment behavior

### SSR and hydration

- `useGhostId` for trigger, listbox, and option ids.
- Closed select: SSR outputs the trigger, the closed content rendered inline
  (`hidden`, `data-state="closed"`) with its listbox (`aria-hidden="true"`,
  `inert`) and options, and the submit input when `name` is set
  (`overlay-ssr.test.ts` asserts the closed `role="listbox"`).
- Trigger text in SSR: `GhostSelectOption` registers its label only in client
  lifecycle callbacks, and `GhostSelectValue` serializes before the option
  subtree, so the server-rendered trigger shows the raw value. A default-closed
  select with value `a` and option label `Apple` renders `a` on the server.
  After hydration the mounted options register and the trigger text becomes
  `Apple` without an emit or a model change. Labels resolve without opening
  once options register on the client. [`getLabel`](#lazy-options-contract)
  gives the server the label too, and `lazy` leaves the options out.
- `defaultOpen: true` may render listbox through deferred `GhostPortal` without
  touching `window`/`document` in setup; browser listeners attach in `onMounted`
  (`overlay-ssr.test.ts` pattern).

### Portal, positioning, dismissal

Reuses `GhostPortal`, `useFloating`, `useDismissableLayer`, and
`useFocusScope` exactly as `GhostPopoverContent` does. Content defaults:
`placement: bottom`, `flip: true`, `shift: true`, `portal: true`, `portalTo: body`.
The themed content defaults to `placement: bottom-start`
([List size and position amendment](#list-size-and-position-amendment)).

### Native fallback and mobile

**Decision (v1):** No automatic responsive swap to native `<select>`. Custom
listbox is the sole headless implementation so semantics and styling stay
consistent. Consumers who need OS pickers on specific breakpoints may render a
native `<select>` beside or instead of `GhostSelect`, or hide the custom control
with CSS and show native — outside this package.

**Mobile / touch:** Opening uses the same pointer path as click (`useDismissableLayer`
capture `pointerdown`). Themed options use minimum block size from
`--ghost-control-min-height` (or space tokens) for touch targets. Virtual keyboard
does not interact with the listbox (no text field).

## Performance

Floating observers and dismiss listeners run only while the listbox is open; content
stays mounted while closed so option labels remain registered.

Option registration, unregistration, and disabled / `textValue` updates do
constant work each (one insertion-ordered record map plus the label cache; the
cache keeps every label in use and the last 100 others), so
mounting, filtering, restoring, or reordering _n_ options costs O(_n_)
bookkeeping, and each option's own state re-evaluates only when that option
changes. Registry state stays synchronous after every call. Measure with
`pnpm bench:registry` (`tests/bench/select-combobox-registry.bench.ts`, not part
of `pnpm verify`).

## Composition

- `useControllableState` — value and open
- `useGhostId` — ids
- `useNativeFormReset` + visually hidden `input[type="text"]` — submit, `required`,
  and reset (`aria-hidden` so axe ignores the mirror; the combobox trigger is the
  accessible control)
- `useFloating`, `GhostPortal`, `useDismissableLayer`, `useFocusScope` — overlay
- `useRovingFocus` — option keyboard navigation
- Local typeahead helper in `useGhostSelect` (no new package dependency)

## Test plan

- **Vue unit tests:** v-model, uncontrolled/defaultValue, disabled options,
  controlled emit ignore, open/close, typeahead, roving keys, required submit
  input constraint validation, form reset, Field aria wiring, value survives
  close, defaultValue label while closed, SSR hydration, value + label +
  FormData survive option unmount/reorder/remount without emits, first/last open
  focus and typeahead in DOM order after keyed reorder, insertion, filter +
  restore; IME-owned keys (`isComposing`, `keyCode` 229) skip typeahead, roving,
  selection, and Escape, and typeahead resumes afterwards; with Austria, New
  Mexico and New York, typing "new y" focuses New York and selects nothing, "a"
  then `Space` selects Austria, `Space` more than 500 ms after "new" selects New
  Mexico, a disabled match does not extend the query, with "A Team" and "Apple"
  "a" then `Space` stays on "A Team", "new" then `ArrowDown` then `Space`
  selects New York, and the same cases toggle in multiple mode
- **SSR:** `overlay-ssr.test.ts` closed/open; `expectSsrHydration` integration;
  a distinct trigger-text assertion on the trigger element itself, not
  anywhere in the HTML: with a default-closed value `a` and option label
  `Apple`, the server string shows the raw value `a`, and after hydrating that
  markup and awaiting option registration it shows `Apple`. Hydration and
  registration emit no `update:modelValue`.
- **E2E + axe:** open/select/close keyboard paths, form submit, docs example,
  real focus / typeahead / selection in rendered order after list changes,
  WebKit-style `keyCode` 229 keys ignored in the listbox
  (`tests/e2e/ime-composition.spec.ts`)
- **Keyboard evidence:** `tests/e2e/ghost-select-keyboard.spec.ts`
  (`@cross-browser`) presses every documented key with real focus, including
  where `Tab` and `Shift+Tab` land; the manifest maps each key to it.
- **Manual:** Manual IME validation (automation cannot drive a real input method editor):
  with a Japanese, Chinese, or Korean IME on macOS Safari, macOS Chrome, Windows
  Chrome/Edge, and Firefox, compose text, move through candidates with the arrow
  keys, confirm with `Enter`, and cancel with `Escape`; the widget state must not
  change until the composition is committed, and the first keys after commit must
  behave normally.
- **Visual:** `examples/select/themed` baselines via `pnpm test:visual:docker`
- **Type:** consumer compile fixture
- **Multiple (proposed):** the additional cases, including single-select type and
  keyboard regressions, are listed in [Multiple selection test plan](#multiple-selection-test-plan).

## Documentation plan

`docs/components/select.md`, examples `basic`, `field`, `form`, `themed`,
playground section, sidebar + roadmap status, manifests via `pnpm manifests:write`.
The proposed multiple mode adds the pages and examples in
[Multiple selection documentation plan](#multiple-selection-documentation-plan).

## Compatibility and release impact

Additive minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

The proposed multiple mode is additive: `multiple` defaults to `false`, and the
single-value props, emits, keyboard map, and FormData shape stay as published.
[Multiple selection compatibility](#multiple-selection-compatibility) lists the
exported types it touches.

## Multiple selection proposal

> [!NOTE]
> Proposal for [#415](https://github.com/zprue743/ghostvue/issues/415). It is
> implemented. Each maintainer decision is tagged with its ID (S1–S7, signed off
> as proposed; see
> [Resolved decisions](#resolved-decisions)). Where a rule is not tagged, this
> spec proposes it as the natural extension of the published single-value
> contract or of `GhostCombobox` `multiple`.

### Purpose and non-goals

Filters, label pickers, and notification settings often need several values
from a list too long to keep on screen. `GhostCheckboxGroup`
([#463](https://github.com/zprue743/ghostvue/issues/463)) covers choices that
stay visible. `GhostCombobox` `multiple` covers lists users search by typing.
A multiple `GhostSelect` covers the case in between: a compact trigger, a
popup listbox without a text field, and one `string[]` model that submits with
the form like a native `<select multiple>`.

Out of scope for this proposal:

- Removable tag chips inside the trigger, a "select all" option, or option
  limits (`min` / `max`). Consumers build these from the model and the
  `GhostSelectValue` slot. Rules such as "choose at most three" belong to
  `GhostForm` ([#414](https://github.com/zprue743/ghostvue/issues/414)) or the
  consumer.
- APG range and select-all keys (`Shift+Arrow`, `Shift+Space`,
  `Ctrl+Shift+Home` / `End`, `Ctrl+A`) (S3).
- Object values, item accessors, or data-driven options. Option values stay
  strings.
- Changing `GhostCombobox` `multiple` behavior. Differences between the two
  are noted where they matter.

### Scalar and multiple examples

The published scalar select and the proposed multiple select use the same
parts. Only the root changes.

**Scalar (published, unchanged)**

```vue
<script setup lang="ts">
import { ref } from 'vue'

// Emitted as `string | undefined`.
const region = ref<string | undefined>()
</script>

<template>
  <GhostSelect v-model="region" name="region" placeholder="Choose a region">
    <GhostSelectTrigger aria-label="Region">
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption value="us-east">US East</GhostSelectOption>
      <GhostSelectOption value="eu-west">EU West</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>
</template>
```

**Multiple (proposed)**

```vue
<script setup lang="ts">
import { ref } from 'vue'

// Emitted as a new `string[]` on every change; never `undefined`.
const labels = ref<string[]>(['bug'])
</script>

<template>
  <GhostSelect v-model="labels" multiple name="labels" placeholder="Add labels">
    <GhostSelectTrigger aria-label="Labels">
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption value="bug">Bug</GhostSelectOption>
      <GhostSelectOption value="docs">Docs</GhostSelectOption>
      <GhostSelectOption value="triage">Needs triage</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>
</template>
```

**Uncontrolled with `defaultValue`**

```vue
<!-- Scalar: Multiple = false, defaultValue is `string | undefined` -->
<GhostSelect name="region" default-value="us-east">…</GhostSelect>

<!-- Multiple: Multiple = true, defaultValue is `readonly string[]` -->
<GhostSelect
  name="labels"
  multiple
  :default-value="['bug', 'docs']"
>…</GhostSelect>
```

#### Type inference

`GhostSelect` becomes a generic component,
`<script setup lang="ts" generic="Multiple extends boolean = false">` (S1, S6),
following `GhostDataTable`'s `generic="TData"`. The bare `multiple` attribute
passes the literal `true`, so `Multiple` is inferred from the template.
Proposed exported helpers:

```ts
/** Value accepted by `modelValue` / `defaultValue` for a root. */
export type GhostSelectValueInput<Multiple extends boolean = false> =
  Multiple extends true ? readonly string[] : string

/** Value emitted by `update:modelValue`. */
export type GhostSelectModelValue<Multiple extends boolean = false> =
  Multiple extends true ? string[] : string | undefined
```

| Template                                                 | `Multiple` | `modelValue` / `defaultValue` accepted     | `update:modelValue` payload       |
| -------------------------------------------------------- | ---------- | ------------------------------------------ | --------------------------------- |
| `<GhostSelect v-model="region">`                         | `false`    | `string \| undefined`                      | `string \| undefined` (unchanged) |
| `<GhostSelect default-value="us-east">`                  | `false`    | `string \| undefined`                      | `string \| undefined` (unchanged) |
| `<GhostSelect multiple v-model="labels">`                | `true`     | `readonly string[] \| undefined`           | `string[]`                        |
| `<GhostSelect multiple :default-value="['bug']">`        | `true`     | `readonly string[] \| undefined`           | `string[]`                        |
| `<GhostSelect :multiple="isMulti">` (`isMulti: boolean`) | `boolean`  | `string \| readonly string[] \| undefined` | `string \| string[] \| undefined` |

Rejected at compile time (type regression fixtures):

- `<GhostSelect v-model="labels">` with `labels: Ref<string[]>` and no
  `multiple`: the array is not a `string`.
- `<GhostSelect :default-value="['bug']">` without `multiple`.
- `<GhostSelect multiple default-value="bug">` and
  `<GhostSelect multiple v-model="region">` with `region: Ref<string | undefined>`.
- `<GhostSelect multiple :default-value="[1, 2]">`: members are strings.

A wide `boolean` flag compiles to the union and is documented as discouraged;
the value shape is still fixed at setup (S7). Inference from the bare
`multiple` attribute was verified against the repo's `vue-tsc` (3.3.14): a
prototype root declared with `generic="Multiple extends boolean = false"` and
these prop and emit types infers `Multiple = true` from `multiple`, every
accepted row above compiles, and every rejected form fails with `TS2322`.
S1 is therefore locked. If a later toolchain change breaks this inference,
implementation stops and the regression goes back to the maintainer for new
sign-off. It does not switch to a separate root or to an untyped
`string | string[]` model like `GhostCombobox`'s.

### Public API additions

#### `GhostSelect` (root)

| Prop           | Type                                           | Default     | Contract                                                                                                                                   |
| -------------- | ---------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `multiple`     | `Multiple` (`boolean`)                         | `false`     | Selects the multiple model. Read once at setup (S7).                                                                                       |
| `modelValue`   | `GhostSelectValueInput<Multiple> \| undefined` | `undefined` | Multiple: controlled `readonly string[]`. `undefined` is uncontrolled. `[]` is the controlled empty value.                                 |
| `defaultValue` | `GhostSelectValueInput<Multiple> \| undefined` | `undefined` | Multiple: uncontrolled seed, copied at setup and again at form reset. Omitted means `[]`.                                                  |
| `messages`     | `GhostSelectMessages`                          | `undefined` | Adds `listSeparator?: string` (default `', '`) for the default multiple value text (S4). `required` keeps its default `'Select a value.'`. |

`name`, `form`, `disabled`, `required`, `invalid`, `open`, `defaultOpen`, and
`placeholder` keep their single-mode meaning; the differences are in
[Native forms](#native-forms-reset-and-disabled). No part gains a prop.

#### `GhostSelectValue` slots (S4)

| Slot          | Props (both modes)                                         | Rendered when                   |
| ------------- | ---------------------------------------------------------- | ------------------------------- |
| `default`     | `{ values: readonly string[]; labels: readonly string[] }` | At least one value is selected. |
| `placeholder` | none                                                       | Nothing is selected.            |

`values` is `selectedValues`: the model in model order with duplicates
removed, keeping the first occurrence, so a controlled `['bug', 'bug']` gives
`values: ['bug']` and `labels: ['Bug']`, like the default value text and the
form mirrors. `labels[i]` is the label for `values[i]`. Single mode passes one-element arrays, so the props are additive:
an existing `<GhostSelectValue>` default slot that ignores props renders as
before.

#### `useGhostSelect` (S6)

`useGhostSelect<Multiple extends boolean = false>(options)` gains
`multiple?: MaybeRefOrGetter<Multiple>`. Calls without it keep today's
`selectedValue: Ref<string | undefined>` type. In multiple mode
`useGhostSelect<true>` returns `selectedValue: Readonly<Ref<readonly string[]>>`,
so code cannot type-check an in-place `push`, `splice`, or `sort` of the
parent's array, or an assignment to `.value`. Additions:

- `multiple: ComputedRef<boolean>` on the composable result.
- **Discriminated context (S6 revision).** `GhostSelectContext` is a union
  keyed by a plain, setup-fixed `multiple` literal (S7), not a ref, so
  TypeScript can narrow on it:

  ```ts
  interface GhostSelectSingleContext extends GhostSelectContextBase {
    readonly multiple: false
    selectedValue: Ref<string | undefined>
  }
  interface GhostSelectMultipleContext extends GhostSelectContextBase {
    readonly multiple: true
    selectedValue: Readonly<Ref<readonly string[]>>
    replaceSelection: (values: readonly string[]) => void
  }
  type GhostSelectContext =
    GhostSelectSingleContext | GhostSelectMultipleContext
  ```

  `GhostSelectContextBase` holds every other existing field plus
  `selectedValues`. Reads work without narrowing (`ctx.selectedValue.value`
  is `string | readonly string[] | undefined`). Writes are mode-safe:
  under a multiple root `selectedValue.value = 'bug'` (or any assignment)
  fails with `TS2540` because the ref is readonly, and under a narrowed
  single root `selectedValue.value = ['bug']` fails with `TS2322`. An
  unnarrowed assignment also fails, since `value` is readonly in one branch,
  so a single-mode write has to narrow on `ctx.multiple === false` first.

- `selectedValues: ComputedRef<readonly string[]>`: the selection in model
  order with duplicates removed; `[]` or one value in single mode. Value text,
  `aria-selected`, and the form mirrors read this.
- `select(value)`: single mode sets the value and closes (unchanged). Multiple
  mode toggles membership and leaves `open` alone, matching
  `GhostCombobox`'s `select`.
- **Write path.** In single mode, context consumers change the selection
  through `select(value)` or, after narrowing, by assigning
  `selectedValue.value` (unchanged). In multiple mode they use
  `select(value)` (toggle) or `replaceSelection(values)`, which replaces the
  whole selection. `replaceSelection` copies the given array into a new,
  duplicate-free `string[]` before it stores or emits it, so passing the
  received array, a frozen array, or any readonly array never aliases it and
  the emitted array stays receiver-owned (see
  [Collection ownership](#collection-ownership-empty-values-and-duplicates)).
  The component never mutates the array it reads.
- `formInputProps` stays the single-mode object. A new
  `formInputs: ComputedRef<GhostSelectFormInputProps[]>` lists one mirror per
  value in multiple mode, or one unnamed reset anchor when `name` is set and
  the selection is empty (see [Native forms](#native-forms-reset-and-disabled)).

### Collection ownership, empty values, and duplicates

- **Ownership.** In controlled mode the parent owns the array. The component
  reads it and never mutates it (no `push`, `splice`, or sort). Every user
  change emits a new array. A frozen controlled array works. In uncontrolled
  mode the component copies `defaultValue` at setup and at reset, so later
  in-place mutation of the seed array is not observed until the next reset.
- **Emitted arrays** are new, mutable `string[]` instances owned by the
  receiver. The component never emits the array it received.
- **Context reads are readonly.** `GhostSelectContext.selectedValue` and
  `selectedValues` expose the current array as `readonly string[]`, which can
  be the parent's controlled array itself, so the context offers no typed path
  to mutate it in place or assign it. Writes go through `select(value)` or
  `replaceSelection(values)`, which copies (see
  [`useGhostSelect`](#useghostselect-s6)).
- **Empty value.** `[]`. Multiple mode never emits `undefined`. A controlled
  parent that passes `undefined` makes the root uncontrolled (GHOST001 covers
  switching); pass `[]` to clear it. Single mode has no other empty value, so
  there a later `undefined` clears the selection.
- **`''` as an option value** is unsupported in both modes. Single mode already
  treats `''` as "no selection" for `required`, and its keyboard path ignores
  an option whose `data-value` is empty. Multiple mode treats a `''` member in a
  controlled model like any unknown value: it is retained and rendered as text,
  but no option can toggle it.
- **Duplicates in the model** (a controlled `['bug', 'bug']`) are read as one
  membership. `selectedValues`, value text, and the form mirrors use the first
  occurrence. The component does not emit to normalize them. The first user
  toggle of that value removes every occurrence, and every emitted array is
  duplicate-free.
- **Duplicate option values** stay a consumer error, as in single mode
  (`value` must be unique within the root).

### Selection ordering (S2)

The model is kept in **selection order**:

1. Selecting a value appends it: `['bug']` then `Docs` gives `['bug', 'docs']`.
2. Deselecting removes it and keeps the rest in place: toggling `Bug` off gives
   `['docs']`.
3. Reselecting appends again: `['docs', 'bug']`.
4. Option reordering, insertion, filtering, and remounting never reorder the
   model.

`defaultValue` and a controlled `modelValue` keep the order the parent gave.
Value text, `GhostSelectValue` slot props, and FormData all use model order.
Keyboard order is unrelated: it follows rendered DOM order, as in single mode.

The alternative (S2) is rendered option order, which is what native
`<select multiple>` submits and what Vue's `v-model` on a native multiple
select produces.

### State model

| State         | Owner                                      | Changes when                                                                 |
| ------------- | ------------------------------------------ | ---------------------------------------------------------------------------- |
| Selected set  | `modelValue` (controlled) or internal copy | User toggles an option, native form reset, or the parent's controlled value. |
| Open          | `open` (controlled) or internal            | Trigger, `Escape`, `Tab`, outside pointer. Toggling never changes `open`.    |
| Active option | DOM focus inside the listbox               | Arrow keys, `Home` / `End`, typeahead, pointer, open-time focus.             |

**Active versus selected.** The active option is the one that holds DOM focus
(roving `tabindex` through `useRovingFocus`, as today; no
`aria-activedescendant`). Selected options are the model members, shown with
`aria-selected="true"` and `data-state="checked"`. The two are independent:
moving focus never selects, and toggling never moves focus. Styling the
active option uses `:focus-visible`; no new styling hook is added.

Each toggle emits `update:modelValue` once, immediately, with the full new
array. There is no "commit on close". A controlled parent that rejects a
change (keeps its array) keeps its value, and `aria-selected` follows the
parent's array.

#### Options that disappear or reorder

The single-value rule extends to every member:

- Unregistering an option (conditional rendering, filtering, keyed reorder,
  remount) never removes its value from the model, never emits, and keeps
  submitting it.
- `GhostSelectValue` keeps the last registered `textValue` for a member whose
  option has unmounted. A member that never had an option (for example a
  controlled value from the server) renders as the raw value string, as single
  mode does today. So does an unselected option that left the list more than
  100 removed options ago. Selected and `defaultValue` labels are never dropped.
- When the option mounts again it shows `aria-selected="true"` without an
  emit.
- Reordering options changes keyboard order only. Model order, value text, and
  FormData stay the same (S2).
- If the focused option unmounts while the listbox is open, focus moves to the
  next enabled option in rendered order, else the previous, else the listbox
  container (`tabindex="-1"`), so `Escape` and `Tab` still work (S3).

#### Disabled options and root

- A disabled option cannot be toggled by pointer, keyboard, or typeahead. If
  it is already selected it stays selected, keeps `aria-selected="true"`, and
  keeps submitting (S5).
- Root `disabled` disables the trigger and every option. The value text still
  renders. All form mirrors, including the empty reset anchor, are
  `disabled`, so nothing submits.

### Accessibility contract (multiple)

#### Semantics

| Element              | Single mode (published)                                                        | Multiple mode (proposed)                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `GhostSelectTrigger` | `role="combobox"`, `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` | Same attributes. No `aria-multiselectable` on the combobox (not a supported state there).                                  |
| Listbox              | `role="listbox"`, `aria-labelledby` → trigger                                  | Adds `aria-multiselectable="true"` whenever the listbox renders, open or closed (hidden).                                  |
| `GhostSelectOption`  | `aria-selected="true"` on the value, `"false"` on the rest                     | `aria-selected="true"` on every member and `"false"` on every other option, so screen readers announce "not selected" too. |
| Disabled option      | `aria-disabled="true"`                                                         | Same; selected and disabled reads both states.                                                                             |

The trigger's text content is its value as announced by screen readers: the
value text below when something is selected, otherwise the placeholder. The
accessible name still comes from the Field label or `aria-label`, never from
the value.

#### Keyboard

Trigger keys are unchanged. Listbox keys in multiple mode:

| Key                                         | Where            | Single mode (published, regression-tested)             | Multiple mode (proposed)                                                                                                                |
| ------------------------------------------- | ---------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `Enter` / `Space` / `ArrowDown` / `ArrowUp` | Trigger (closed) | Opens; focus to selected or first/last enabled option. | Same. Focus goes to the first selected enabled option in rendered order, else first (or last for `ArrowUp`) enabled option.             |
| `Space`                                     | Focused option   | Selects, closes, focuses trigger.                      | Toggles the option. List stays open; focus stays on the option. Can [continue a query](#space-in-typeahead) instead, as in single mode. |
| `Enter`                                     | Focused option   | Selects, closes, focuses trigger.                      | Toggles, like `Space` (S3).                                                                                                             |
| Arrow keys / `Home` / `End`                 | Listbox          | Moves focus among enabled options.                     | Same; never changes selection.                                                                                                          |
| Printable keys                              | Listbox          | Typeahead moves focus.                                 | Same; never changes selection.                                                                                                          |
| `Escape`                                    | Listbox          | Closes; focus to trigger.                              | Same. Selection made while open is kept.                                                                                                |
| `Tab` / `Shift+Tab`                         | Listbox          | Closes; default tab navigation.                        | Same.                                                                                                                                   |

IME-owned keys (`isComposing`, `keyCode` 229) are ignored exactly as in single
mode, including the toggle keys. `Space` and `Enter` on a toggle call
`preventDefault` so the page does not scroll and the native button trigger is
not re-activated.

#### Pointer, open, and close

- Clicking an enabled option toggles it, keeps the list open, and moves focus
  to that option so keyboard use continues from there.
- Clicking the trigger while open closes the list and keeps focus on the
  trigger. An outside pointer closes and restores focus as in single mode:
  to the trigger, unless another control was pressed. Neither changes the
  selection.
- Controlled `open` stays parent-owned; toggling never emits `update:open`.

#### Assistive technology expectations

`aria-multiselectable` makes screen readers announce a multi-select list on
entry. Toggling changes `aria-selected` on the focused option, which NVDA and
VoiceOver announce as "selected" / "not selected", so no live region is added.
On close, focus returns to the trigger and its text reads the new value list.
AT verification (NVDA + Firefox, VoiceOver + Safari) follows the existing
assistive-technology review before the manifest can move to `stable`.

### Value and placeholder rendering

| Model                                      | Default `GhostSelectValue` text (S4)        | `data-state` on value part |
| ------------------------------------------ | ------------------------------------------- | -------------------------- |
| `[]`                                       | `placeholder` slot, else root `placeholder` | none                       |
| `['bug']`                                  | `Bug`                                       | `checked`                  |
| `['docs', 'bug']`                          | `Docs, Bug` (model order, `listSeparator`)  | `checked`                  |
| `['bug', 'gone']`, `gone` never registered | `Bug, gone` (raw value fallback)            | `checked`                  |

The default text is plain text, so long lists are truncated by consumer or
themed CSS (the themed trigger already ends long text with an ellipsis). The
scoped default slot covers summaries such as "3 labels" or chips that are not
interactive. Interactive chips with remove buttons inside the trigger are out
of scope because the trigger is a `button`.

### Native forms, reset, and disabled

With `name` set, multiple mode renders one visually hidden
`input[type="text"]` per distinct member, in model order, all sharing `name`
and `form`. Values containing commas therefore need no encoding (the same rule
as `GhostCombobox` `multiple`). When the selection is empty, exactly one
mirror stays rendered without `name`: the **reset anchor**. It keeps `form`,
`disabled`, and (when `required`) the validity attributes, so it holds the
control's form association without adding a FormData entry. With `name` set
there is therefore always at least one mirror.

```vue
<form ref="form">
  <GhostSelect multiple name="labels" :default-value="['bug', 'docs']">
    …options: bug, docs, triage…
  </GhostSelect>
  <GhostSelect name="region" default-value="us-east">…</GhostSelect>
</form>
```

```ts
new FormData(form).getAll('labels') // ['bug', 'docs']
// User toggles "Needs triage" on, then "Bug" off.
new FormData(form).getAll('labels') // ['docs', 'triage']
// User toggles every option off.
new FormData(form).getAll('labels') // []
form.reset() // update:modelValue(['bug', 'docs']), a new array
new FormData(form).getAll('labels') // ['bug', 'docs']

// Scalar select in the same form (published behavior, unchanged):
new FormData(form).getAll('region') // ['us-east']; [''] when nothing is selected
```

The root `form` prop associates the control with a form it is not inside:

```vue
<form id="filters" ref="filters"></form>
<!-- Elsewhere in the page, outside <form id="filters"> -->
<GhostSelect multiple name="tags" form="filters" :default-value="['bug']">
  …options: bug, docs…
</GhostSelect>
```

```ts
// User toggles "Bug" off; only the unnamed reset anchor remains.
new FormData(filters).getAll('tags') // []
filters.reset() // update:modelValue(['bug'])
new FormData(filters).getAll('tags') // ['bug']
```

- **Empty.** An empty multiple select submits nothing, so `getAll(name)` is
  `[]`, as with native `<select multiple>`: the only rendered mirror is the
  unnamed reset anchor, and unnamed controls are not submitted. This differs
  from `GhostCombobox` `multiple`, which submits one empty mirror (`['']`);
  the combobox is not changed by this proposal.
- **Required.** Validity is decided by membership, not order: a `required`
  multiple select is satisfied when the selection has at least one member
  other than `''`, matching single mode, which treats `''` as no selection.
  `required` goes on one mirror: the first mirror whose value is not `''`,
  or, when there is none, the first mirror (the reset anchor when the
  selection is empty, or the first `''` member mirror for a model such as
  `['']`). Custom validity follows the collection, as
  `useGhostSelect.syncFormValidity` does in single mode: when no member other
  than `''` exists, the required-bearing mirror gets
  `setCustomValidity(messages.required)` and its empty value also fails
  `valueMissing`, so it blocks submit and focuses the trigger. Otherwise the
  required-bearing mirror's custom validity is cleared with
  `setCustomValidity('')`, so a satisfied collection has no `customError`.
  Every other mirror also has its custom validity cleared each time validity
  syncs, including a mirror that stays mounted while the required-bearing
  role moves away from it: going from `['']` to `['', 'bug']` clears the
  stale message on the still-mounted `''` mirror. The anchor adds no FormData entry.
  So `['bug']`, `['', 'bug']`, and `['bug', '']` are all valid, and `[]` and
  `['']` are invalid with `messages.required`.
- **Reset.** Native form reset restores a copy of the current `defaultValue`
  (or `[]`) and emits `update:modelValue` only when membership or order
  differs from the current value, matching single mode's no-op on an equal
  value.
- **Reset with an external `form`.** `useNativeFormReset` matches a `reset`
  event against the owner form of the element it is given, reading
  `element.form`. Single mode passes the mirror and falls back to the trigger
  only when no mirror renders (`GhostSelect.vue`). The trigger does not carry
  the root `form` prop, so its owner is only its ancestor `<form>`. Multiple
  mode passes the first mirror, which with `name` set is always present (a
  member mirror or the reset anchor). Its `form` attribute therefore keeps
  the association after the user clears every value, and an external
  `form.reset()` restores a nonempty `defaultValue`. When the anchor is
  replaced by a member mirror or the reverse, the listener reads the current
  first mirror at event time, so no reset is lost across the swap. The anchor
  is still `disabled` under root `disabled`; a disabled input keeps its
  `form` owner, so reset still applies.
- **Without `name`.** No mirror renders and the trigger is the reset target,
  as in single mode today: reset follows the trigger's ancestor `<form>`, and
  the root `form` prop has no effect.
- **Exposed `element`.** `GhostSelect`'s exposed `element` is the same element
  `useNativeFormReset` uses: the current first mirror (the first member
  mirror in model order, or the reset anchor when the selection is empty),
  else the trigger when `name` is not set. It is read when accessed, so it
  follows the first mirror as the selection changes: with `['bug', 'docs']`
  it is the `bug` mirror, after toggling `bug` off it is the `docs` mirror,
  and after clearing every value it is the reset anchor. It is never a later
  mirror and never the trigger while `name` is set.
- **Root `disabled`.** Every mirror is disabled: `getAll(name)` is `[]`, the
  value text still renders.
- **`<fieldset disabled>` ancestor.** Native rules exclude the mirrors from
  submission and disable the native `button` trigger, the same as single mode.
- **Disabled selected option.** Keeps submitting (S5).

### Environment behavior (multiple)

A closed SSR render outputs the trigger, one mirror per member (or the
unnamed reset anchor when empty) when `name` is set, so the server markup
submits the same entries as the hydrated control, and, as in single mode, the
hidden listbox (`hidden` content, `aria-hidden="true"`, `inert`) with its
options (see [State model](#state-model)). Options register their labels only
in client lifecycle callbacks, and `GhostSelectValue` serializes before the
option subtree, so the server-rendered trigger text uses the raw value for
each member: a default-closed `['bug']` renders `bug`. After hydration the
mounted options register and the trigger text becomes the label `Bug` without
an emit or a model change. The rendered listbox carries
`aria-multiselectable="true"` and `aria-selected` on every option (`"true"` on
members, `"false"` on the rest) in either state; an open SSR render
(`defaultOpen: true`) shows the same listbox without `hidden`. Hydration must
not emit in either case. Touch uses the same pointer
path as click; options keep the themed minimum block size.

### Performance

Membership checks read a `Set` derived from the model once per model change,
so `isSelected` stays O(1) per option and a toggle costs O(_n_) in the number
of members (one new array). The registry and its O(1) bookkeeping are
unchanged. The `pnpm bench:registry` benchmark gains a multiple-mode case with
3000 options and 500 members.

### Composition

Reuses everything single mode uses (`useControllableState`, `useGhostId`,
`useNativeFormReset`, `useFloating`, `GhostPortal`, `useDismissableLayer`,
`useFocusScope`, `useRovingFocus`, the typeahead helper) plus:

- The multiple-mirror pattern from `useGhostCombobox`, changed so the empty
  mirror has no `name` and is kept whether or not the select is `required`
  (the reset anchor).
- The generic setup overload pattern from the themed `GhostDataTable`
  wrapper for the themed `GhostSelect` (S6). Its runtime `update:modelValue`
  validator must also accept `string[]`.

No new package, dependency, or shared primitive.

### Multiple selection test plan

- **Vue unit tests (multiple):** toggle on and off by click, `Space`, and
  `Enter`; list stays open and focus stays on the option; selection order
  (append, remove in place, reselect appends); emitted arrays are new and
  duplicate-free; a frozen controlled array is never mutated; controlled
  parent rejecting a toggle keeps `aria-selected` on its value; duplicates in
  a controlled model read as one member without an emit; passing a frozen
  array, or the parent's own array, to the context's `replaceSelection` emits
  a new, duplicate-free array and leaves the passed array unchanged;
  `[]` vs `undefined`; `defaultValue` copied at setup and reset; reset emits only when different;
  options unmounting, reordering, inserting, and remounting keep model, value
  text, and FormData without emits; focused option unmount moves focus (S3);
  disabled selected option stays selected and submits (S5); root `disabled`;
  `required` with the unnamed empty mirror; `required` with a controlled
  `['', 'bug']` and with `['bug', '']` is valid in both orders (`required` is
  on the `bug` mirror), and `['']` is invalid; a required `['bug']` passes
  `checkValidity()` with `validity.customError` false on every mirror, and
  toggling the last nonempty member off sets `messages.required` on the
  anchor, while toggling one back on clears it; a required controlled `['']`
  updated to `['', 'bug']` passes `checkValidity()` with
  `validity.customError` false on the still-mounted `''` mirror; optional empty select with `name`
  renders exactly one unnamed reset anchor carrying `form`; external-form
  reset: with the root `form` prop pointing at a form the select is not
  inside and a nonempty `defaultValue`, clear every option, assert
  `getAll(name)` is `[]` and the anchor has no `name`, call that form's
  `reset()`, await the reset deferral, and assert the default is restored
  (one emit, new array) and `getAll(name)` equals it; a `reset` on the
  ancestor form of the trigger does not reset an externally associated
  select; exposed `element`: with `name` and `['bug', 'docs']` it is the
  `bug` mirror, after toggling `bug` off it is the `docs` mirror, after
  clearing every value it is the unnamed reset anchor, after toggling `bug`
  back on it is the `bug` mirror, and without `name` it is the trigger;
  IME keys ignored for toggles;
  `GhostSelectValue` slot props and `listSeparator`; a controlled
  `['bug', 'bug']` passes slot props `values: ['bug']` and `labels: ['Bug']`
  and renders the default text `Bug` once, without an emit.
- **Single-select regressions (must pass unchanged):** every existing
  `GhostSelect.test.ts`, `select-combobox-*.test.ts`, and `ghost-select*.test.ts`
  case; plus explicit assertions that single `Space` / `Enter` still select,
  close, and focus the trigger; the listbox has no `aria-multiselectable`;
  unselected options keep `aria-selected="false"`; empty single still submits
  `['']`; `GhostSelectValue` default slot without props renders unchanged;
  with no selection only the named `placeholder` slot renders (else root
  `placeholder`), and the default slot renders only after a selection; the
  closed listbox has no `tabindex` and the open listbox has `tabindex="-1"`.
- **Type tests:** new `packages/vue/type-tests/GhostSelectConsumer.ts` and
  `.vue` covering every row of the [type inference](#type-inference) table,
  and `packages/vue/type-tests-negative` cases for each rejected form. The
  single-mode cases (`v-model` with `Ref<string | undefined>`,
  `default-value="…"`, `update:modelValue` payload `string | undefined`) are
  the regression fixture for existing consumers. Same cases against the
  `@ghostvue/themes` wrapper. Context type cases (S6 revision): after
  narrowing on `ctx.multiple`, a multiple context rejects
  `selectedValue.value = 'bug'` and any other assignment (`TS2540`) and
  `selectedValue.value.push(…)` (`TS2339`). A single context rejects
  `selectedValue.value = ['bug']` (`TS2322`). An unnarrowed assignment is
  rejected, and `ctx.replaceSelection` is rejected before narrowing to
  multiple. Accepted: unnarrowed reads as
  `string | readonly string[] | undefined`, `select(value)`,
  `replaceSelection(frozenArray)` on a multiple context, and
  `selectedValue.value = 'a'` or `undefined` on a narrowed single context.
- **SSR, closed:** a default-closed multiple select with
  `defaultValue: ['bug']` renders the hidden listbox (`role="listbox"` inside
  `hidden` content, `aria-hidden="true"`, `aria-multiselectable="true"`) and
  one mirror per member; with an empty value it renders the unnamed reset
  anchor instead. The trigger text is asserted on the trigger element itself,
  not anywhere in the HTML: in the server string it is the raw value `bug`.
  After hydrating that markup and awaiting option registration, the trigger
  text is the label `Bug`. Hydration and registration emit nothing.
- **SSR, open:** with `defaultOpen: true`, the rendered listbox has
  `aria-multiselectable="true"`, members have `aria-selected="true"`, and
  other options have `aria-selected="false"`; the mirrors match the closed
  case. Hydration emits nothing.
- **Browser (Playwright):** in a multiple playground section, press every
  documented key and assert real focus (`toBeFocused()`), `aria-selected`,
  `aria-expanded`, and that the list stays open after toggles; pointer
  toggles; `FormData.getAll(name)` after toggles, after clearing, and after
  `form.reset()`; the same sequence for a select associated through the root
  `form` prop with a form it is not inside (clear every option by pointer,
  `getAll(name)` is `[]`, call that form's `reset()`, the nonempty default is
  restored in the trigger text and `getAll(name)`); axe with the list open and closed. The existing
  `tests/e2e/select.spec.ts` single-select tests run unchanged as the keyboard
  regression suite.
- **Visual:** themed multiple trigger with zero, one, and many values (long
  list ellipsis) via `pnpm test:visual:docker`.
- **Manual / AT:** NVDA + Firefox and VoiceOver + Safari announce the
  multi-select list, "selected" / "not selected" on toggle, and the value list
  on the trigger after close.

### Multiple selection documentation plan

- `docs/components/select.md`: a "Multiple selection" section with a themed
  example (`examples/select/multiple-labels.vue`) and a form example showing
  `FormData.getAll` and reset (`examples/select/multiple-form.vue`), both
  listed in the manifest.
- Guidance on choosing between multiple `GhostSelect`, `GhostCombobox`
  `multiple`, and `GhostCheckboxGroup`.
- Generated API tables via `pnpm manifests:write` and `pnpm docs:api:write`
  (`multiple` prop, `GhostSelectValue` slot props, emit payload).
- Playground section with test ids for the browser tests.

### Multiple selection compatibility

- **Additive at runtime.** `multiple` defaults to `false`; single-mode props,
  emits, keyboard behavior, FormData, and markup do not change.
- **Exported types (S6).** `GhostSelect` becomes generic with
  `Multiple = false` as the default, so existing single consumers infer the
  same types; the type regression fixture proves it. `GhostSelectMessages`
  gains an optional field. `GhostSelectContext` becomes a union
  discriminated by `multiple` (S6 revision). This is a type-level change for
  consumers who use the context directly: reads of `selectedValue.value`
  widen to `string | readonly string[] | undefined`, and single-mode writes
  must narrow on `ctx.multiple === false` first. S6 approved changing the
  context for `0.2.0` over a separate field.
- **Themed wrapper.** Gains `multiple` and the generic overload; its emit
  validator widens.
- **Changesets.** Minor for `@ghostvue/vue` and `@ghostvue/themes` in the
  implementation PR. This docs-only spec PR needs none.

## Resolved decisions

The single-value contract has no open questions. For the multiple mode, the
maintainer signed off on the proposed choice for each of S1–S7 at commit
`6e84b32` (`6e84b3241edb0b4a0e096537950c295c266c8b81`). The repo admin
`zprue743` recorded the sign-off on 2026-11-28 in
[PR #512](https://github.com/zprue743/ghostvue/pull/512#issuecomment-7242866297).
This is design sign-off only. It is not merge approval or release inclusion.
The table keeps each rejected alternative for the record.

| ID  | Decision                        | Approved choice                                                                                                                                                                                                                                                                                                                                 | Rejected alternative                                                                                                          |
| --- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| S1  | API shape                       | `multiple` boolean on the existing `GhostSelect` root. The root becomes generic over `Multiple extends boolean = false`, so the flag selects the model type.                                                                                                                                                                                    | A separate `GhostMultiSelect` root that shares the parts. Simpler types, but a second root to document and theme.             |
| S2  | Value order                     | Selection order. Selecting appends; deselecting removes in place. FormData uses the same order. Matches `GhostCombobox` `multiple` and Vue's checkbox array `v-model`.                                                                                                                                                                          | Rendered option order, like native `<select multiple>` and Vue's `vModelSelect`. Order then changes when options reorder.     |
| S3  | Keyboard and focus              | `Enter` and `Space` both toggle the focused option and keep the list open. `Shift+Arrow`, `Shift+Space`, and `Ctrl+A` are not handled. If the focused option unmounts, focus moves to the next enabled option, then the previous, then the listbox.                                                                                             | `Enter` closes the list instead of toggling, or v1 adds the APG range and select-all keys.                                    |
| S4  | Value rendering                 | `GhostSelectValue` joins option labels in model order with `', '` (`messages.listSeparator` overrides it). New scoped slot props `{ values, labels }` cover custom summaries.                                                                                                                                                                   | A count summary such as "3 selected", with a `messages.selectedCount` callback.                                               |
| S5  | Disabled selected options       | A selected option that is `disabled` stays selected and keeps submitting. `disabled` blocks user toggling only, as it already does in single mode and in `GhostCombobox`.                                                                                                                                                                       | Exclude it from FormData, like a disabled native `<option>`. The model and the submitted values would then differ.            |
| S6  | Exported type surface           | Generic `useGhostSelect<Multiple>` and `GhostSelect` props. `GhostSelectContext` widens `selectedValue` to `string \| readonly string[] \| undefined` and adds `multiple` and `selectedValues`. The themed root gets a generic setup overload. Revised after sign-off into a union discriminated by `multiple` (see S6 context revision below). | Keep `GhostSelectContext.selectedValue` single-only and add a separate `selectedValues` field, at the cost of two value refs. |
| S7  | Changing `multiple` after mount | Unsupported. The value keeps its original shape, and development builds log a new `GHOST0xx` warning (code assigned at implementation).                                                                                                                                                                                                         | Reactive switching that converts `'a'` to `['a']` and keeps the first member on the way back, with an emit.                   |

### Post-sign-off amendments

After the S1–S7 sign-off, the maintainer `zprue743` asked for review
findings to be applied in
[PR #512](https://github.com/zprue743/ghostvue/pull/512#discussion_r4727892464)
(follow-ups linked below). They were applied at those requests. They narrow
the form, SSR, and context-type contracts and do not change any signed-off
decision. They are not a new approval. The order-independent required and
S1/S6 entries apply Codex review findings that had no maintainer handoff;
they clarify the signed-off choices and change none of them. The one
exception is the **S6 context revision**, which changes the S6 context shape.
It has its own design sign-off from the maintainer, linked in that entry.

- **Closed SSR listbox** (`512-closed-ssr-listbox`, review comments
  [4728404849](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728404849)
  and, revised,
  [4728514797](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728514797)).
  The [State model](#state-model) now matches `GhostSelectContent`: the
  closed listbox stays mounted and hidden so options register, replacing the
  earlier `v-if="open"` sentence. `aria-multiselectable` is required on the
  rendered listbox open or closed, and the closed SSR case checks the hidden
  listbox and the form mirrors or anchor (see
  [Environment behavior (multiple)](#environment-behavior-multiple)).
- **SSR trigger label** (`512-ssr-trigger-label`, review comment
  [4728578876](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728578876)).
  Options register labels only on the client, so the server-rendered trigger
  shows the raw value (`bug`) and shows the label (`Bug`) only after client
  registration. The closed SSR case asserts the trigger text separately in
  both phases, with no emit.
- **Scalar SSR trigger** (`512-scalar-ssr-trigger`, review comment
  [4728761826](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728761826)).
  The single-mode [SSR and hydration](#ssr-and-hydration) guarantee now
  matches current behavior: the server-rendered trigger shows the raw value
  (`a`) and shows the label (`Apple`) only after client option registration.
  The single-mode SSR test asserts the trigger text separately in both
  phases, with no model emit.
- **Readonly context value** (`512-readonly-context`, review comment
  [4728761984](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728761984)).
  S6's widened `GhostSelectContext.selectedValue` keeps the array branch
  `readonly` (`string | readonly string[] | undefined`), so the parent's array
  is never mutated through the context and emitted arrays stay
  receiver-owned (see [`useGhostSelect`](#useghostselect-s6)). The S6 context
  revision below replaces this entry's multiple-mode setter with
  `replaceSelection`.
- **Order-independent required validity** (Codex review comment
  [4728793138](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728793138)).
  `required` is satisfied by any member other than `''`, and the required
  attributes go on the first mirror with a nonempty value, so a controlled
  `['', 'bug']` and `['bug', '']` validate the same way. The custom
  `messages.required` is set only when no such member exists and is cleared
  otherwise, so a satisfied collection has no `customError` (Codex review
  comment
  [4728944288](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728944288)).
  Every mirror other than the required-bearing one has its custom validity
  cleared, so a mirror that stays mounted when that role moves keeps no stale
  message (Codex review comment
  [4728962235](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728962235)); see
  [Native forms](#native-forms-reset-and-disabled)).
- **S6 context revision** (maintainer decision, review comment
  [4729125899](https://github.com/zprue743/ghostvue/pull/512#discussion_r4729125899),
  on Codex finding
  [4728944293](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728944293)).
  `zprue743` chose option 2 at `a24d616`: `GhostSelectContext` is a union
  discriminated by `multiple`. The single branch has a scalar `selectedValue`.
  The multiple branch has a readonly-array `selectedValue` and
  `replaceSelection`, so TypeScript rejects wrong-shape writes. This is
  design sign-off for the S6 revision only. It does not authorize merging.
  The narrowing was checked with `vue-tsc` 3.3.14 on a prototype of these
  types (not committed). Under a multiple root, assigning `'bug'` (or any
  value) fails with `TS2540`. Under a narrowed single root, assigning an
  array fails with `TS2322`. An unnarrowed assignment fails with `TS2540`.
  Reads, `select`, `replaceSelection`, and narrowed single writes compile.
  See [`useGhostSelect`](#useghostselect-s6).
- **Normalized value slot props** (Codex review comment
  [4728962234](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728962234)).
  `GhostSelectValue` slot `values` are the duplicate-free `selectedValues`,
  matching how duplicates count as one member elsewhere (see
  [`GhostSelectValue` slots](#ghostselectvalue-slots-s4)).
- **S1 and S6 locked** (Codex review comment
  [4728793134](https://github.com/zprue743/ghostvue/pull/512#discussion_r4728793134)).
  The spec no longer offers the rejected separate-root or separate-field
  alternatives as fallbacks. Inference from the bare `multiple` attribute was
  checked with `vue-tsc` 3.3.14 (see [Type inference](#type-inference)); a
  later regression goes back for new sign-off. The approved choices are
  unchanged.
- **Closed listbox `tabindex`** (Codex review comment
  [4729149831](https://github.com/zprue743/ghostvue/pull/512#discussion_r4729149831)).
  The [Semantics](#semantics) bullet now requires `tabindex="-1"` on the
  listbox only while open, matching `GhostSelectContent` and the
  [State model](#state-model), which says the closed listbox has none.
- **`GhostSelectValue` slot contract** (Codex review comment
  [4729149834](https://github.com/zprue743/ghostvue/pull/512#discussion_r4729149834)).
  The published [`GhostSelectValue`](#ghostselectvalue) row and slot bullet
  now match the current component: the default slot renders only with a
  selection and the named `placeholder` slot only without one. This corrects
  the earlier wording, which said the default slot was the placeholder, and
  agrees with the [S4 slot table](#ghostselectvalue-slots-s4).
- **Exposed root `element`** (Codex review comment
  [4729149838](https://github.com/zprue743/ghostvue/pull/512#discussion_r4729149838)).
  In multiple mode `GhostSelect`'s exposed `element` is the current first
  mirror (a member mirror or the reset anchor), the same element used for
  form reset, else the trigger without `name`. A unit test covers the
  transitions (see [Native forms](#native-forms-reset-and-disabled)).
- **External-form reset** (`512-external-form-reset`). With `name` set, an
  empty multiple select keeps one unnamed mirror (the reset anchor) whether or
  not it is `required`, so the root `form` prop keeps the reset association
  after the user clears every value (see
  [Native forms](#native-forms-reset-and-disabled)).

## Control size amendment {#control-size-amendment}

> [!IMPORTANT]
> **Approved 2026-12-03 by @zprue743.** This amendment adds a `size` prop to
> the themed `GhostSelectTrigger`. The [contract
> decision](#control-size-contract-decision) records the chosen options.
> **Target release:** `0.4.0`.

### Why a size option

The themed trigger is one medium control tall (`control.size.md.min`). In a
toolbar of `size="sm"` buttons and inputs it is taller than its neighbours.
`<GhostSelectTrigger size="sm">` compiles without a type error today and is
ignored, because `size` falls through as an attribute.

The same gap exists on
[`GhostSegmentedControl`](/specs/segmented-control#control-size-amendment),
[`GhostToggleGroup`](/specs/toggle-group#control-size-amendment) and
[`GhostTabsList`](/specs/tabs#control-size-amendment). Each spec carries a
matching amendment, so all four follow `GhostButton` and `GhostInput`, which
already take `size: 'sm' | 'md' | 'lg'`.

### Public API

Themed `GhostSelectTrigger` in `@ghostvue/themes` only:

| Prop   | Type                   | Default | Contract                                                                                                                                       |
| ------ | ---------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'`  | Trigger height, minimum width, label size and padding follow `control.size.<size>`, matching a `GhostButton` or `GhostInput` of the same size. |

- The union is exported as `GhostSelectTriggerSize`, following `GhostButtonSize`
  and `GhostInputSize`.
- The wrapper renders `data-size="sm"` or `data-size="lg"` on the trigger and
  omits it for `md`, as `GhostButton` and `GhostInput` do. The wrapper consumes
  `size`, so it never reaches the DOM as a `size` attribute.
- `data-size` on the trigger is the styling hook. A headless
  `GhostSelectTrigger` inside `.ghost-theme` that sets `data-size` itself gets
  the same sizing, as with `GhostButton`.
- `GhostSelect`, `GhostSelectContent` and options take no `size`. The open
  listbox keeps its current option sizing. Select width stays out of scope here.
- Headless `@ghostvue/vue` does not change: no prop, type or manifest change.

### Sizing contract

For each size, `S` below means `control.size.<size>`.

- **Height.** Each trigger has `min-block-size: S.min`, so it matches a
  `GhostInput` or `GhostButton` with the same `size` in the same density.
  `min-inline-size` also reads `S.min`, so an empty trigger stays at least
  square.
- **Label and padding.** Font size is `S.font`; block and inline padding are
  `S.padding.block` and `S.padding.inline`.
- **Tokens only.** No recipe sets its own height, padding or pixel value.
  Densities change `S.*` and the control follows.
- **Coarse pointers.** The generated tokens set `sm`, `md` and `lg` to the same
  44px minimum under `(pointer: coarse)` in every density, so `sm` never shrinks
  a touch target.
- **Device scale factor 2.** The trigger has no subtracted minimum and measured
  36px at both 1x and 2x on the playground example `select/themed`. The parity
  case still runs at 2x.

### Accessibility

Roles, names, states, keyboard and focus do not change. The trigger is the
activation target and carries the full control height, so `sm` in compact
density (28px) stays above the 24px WCAG 2.2 target-size minimum (2.5.8). Coarse
pointers keep the 44px minimum.

### Implementation acceptance cases {#control-size-acceptance-cases}

1. **Size parity (browser).** A playground fixture renders one row per density
   (`compact`, `comfortable`, `spacious`). Each row holds `GhostButton`,
   `GhostInput` and a `GhostSelect` with its trigger at `sm`, `md` and `lg`. At
   every size and density, the trigger's border-box block size equals the
   `GhostInput` of the same size (difference under 0.5px). One fixture serves
   all four amended components.
2. **Device scale factor 2.** The parity comparison also runs in Chromium at
   `deviceScaleFactor: 2`.
3. **Listbox unchanged.** Opening an `sm` or `lg` select renders options at the
   same size as with `md`.
4. **Default unchanged.** Omitting `size` renders no `data-size`. The
   `select/themed` example renders as it does today.
5. **Coarse pointer.** With `isMobile` and `hasTouch`, every activation target
   is at least 44px tall at every size.
6. **Wrapper (unit).** `size="sm"` and `size="lg"` render the matching
   `data-size`; `md` and an omitted `size` render none. No `size` attribute
   reaches the DOM. A type test rejects `size="xl"` on `GhostSelectTrigger`.
7. **Manifests and API tables.** `pnpm manifests:write` records the prop in
   `packages/themes/manifests/ghost-select.manifest.json`, and
   `pnpm docs:api:write` updates the generated API table.

### Documentation plan

- A **Size** section in `docs/components/select.md` with one runnable example
  showing a select at `size="sm"` beside a small `GhostButton` and `GhostInput`.
- Generated API tables and the themed manifest list the prop.
- A `@ghostvue/themes` Changeset.

### Compatibility

Additive. The default stays `md`. Today a `size` attribute on the themed trigger
falls through to the host. On the default `button` host it has no effect. When
`as` is a component that declares its own `size` prop, that component receives
it today; after the change the wrapper consumes `size` (see Q3). Minor Changeset
for `@ghostvue/themes`.

### Contract decision {#control-size-contract-decision}

Recorded 2026-12-03. @zprue743 took the recommended option for each question,
and Q1, Q2 and Q4 have the same answer in all four amended specs. Each
question lists the chosen option first and the rejected alternative after it.

1. **Q1 — Where `size` lives.** Chosen: on `GhostSelectTrigger`, the part
   that sits in the toolbar. Rejected: on `GhostSelect`, passed to the
   trigger through the existing select context.
2. **Q2 — Themed only.** Chosen: `size` belongs to the themed wrappers, as
   for `GhostButton` and `GhostInput`. Headless components stay unstyled and
   `data-size` is the styling hook. Rejected: add `size` to the headless
   props as a data attribute only.
3. **Q3 — A component `as` host.** Chosen: the wrapper consumes `size` and
   does not forward it to a component `as` host; the Changeset says so.
   Rejected: also forward `size` when `as` is a component, so a host that
   declares `size` keeps receiving it.
4. **Q4 — Release and delivery.** Chosen: `0.4.0`, with all four components
   in one implementation change so they share the parity fixture. Rejected:
   one change per component, in the order segmented control, toggle group,
   select trigger, tabs.

## Narrowed v-model typing amendment {#narrowed-model-typing-amendment}

> [!IMPORTANT]
> **Approved 2026-12-04, implemented for 0.6.0.** The maintainer approved
> the recommended option for each of
> [Q1–Q3](#narrowed-model-typing-decisions) in
> [PR #775](https://github.com/zprue743/ghostvue/pull/775). This amendment narrows the scalar
> `update:modelValue` payload from `string | undefined` to `string` when the
> select cannot emit `undefined`, so that `v-model` on a `string` ref
> compiles under `vueCompilerOptions.strictTemplates`. Only public types
> change, not runtime behavior. See [Implementation notes](#narrowed-model-typing-implementation-notes)
> for where the shipped types differ from the text below. The
> [Slider amendment](/specs/slider#narrowed-model-typing-amendment) is
> approved alongside it, and the two share the strict-templates fixture
> described in the
> [TypeScript standard](../standards/typescript.md#stricttemplates).

### Problem

A scalar `GhostSelect`, headless or themed, emits `string | undefined`. A
select that always holds a value, bound to `ref<string>`, is a common shape,
and under strict templates it fails. The `ModelUnions.vue` fixture in
`packages/themes/type-tests-strict/` reports, on the current `master`:

```text
ModelUnions.vue(20,33): error TS2322: Type 'string | undefined' is not assignable to type 'string'.
  Type 'undefined' is not assignable to type 'string'.
ModelUnions.vue(21,25): error TS2322: Type 'string | undefined' is not assignable to type 'string'.
```

Line 20 is the headless select and line 21 the themed one. The repo's own
reset test, "restores defaultValue on native form reset" in
`GhostSelect.test.ts`, works around the same union with `next ?? ''`.

### Where `undefined` comes from

GhostSelect has no clear button, so the question is which paths can emit
`undefined`. In scalar mode `use-ghost-select.ts` has three writes to the
selection:

- `select(value)` from an option, which always writes the option's string.
- Native form reset (`applyFormReset`), which writes `defaultValue` when it is
  a string and `undefined` otherwise. This runs in controlled mode too.
- The writable `selectedValue` ref on the single-mode context. Only the
  library's own parts can reach it: `GhostSelectContext` is an exported type,
  but `ghostSelectContextKey` is not exported.

Unregistering an option never changes the selection
([v-model contracts](#v-model-contracts)). So the only path to `undefined` is a
form reset of a select whose `defaultValue` is not a string. A select with a
string `defaultValue` never emits `undefined`, whether it is controlled or
not. That is the condition this amendment types. "Cannot be cleared" here means
"has a string reset target", since the user has no other way to clear it.

### Options considered

| Option                                                                                      | Strict `v-model` on `ref<string>`         | Cost and risk                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **A. Second type parameter keyed on a string `defaultValue`** (recommended)                 | Compiles when `default-value` is a string | No new prop and no runtime change. The template states the reset target, which a form needs anyway. The fixture's select lines gain `default-value`.                                                                                       |
| B. New boolean prop, such as `clearable` (default `true`), as the discriminator             | Compiles with `:clearable="false"`        | Needs new runtime behavior: with `false` and no string `defaultValue`, form reset has to restore something other than "no selection". That departs from native `<select>` reset, and the name suggests a clear button that does not exist. |
| C. Infer the payload from the `modelValue` type (`generic="T extends string \| undefined"`) | Compiles with no template change          | Unsound. A form reset with no `defaultValue` writes `undefined` into a `ref<string>`.                                                                                                                                                      |
| D. Use `required` as the discriminator                                                      | Compiles with `required`                  | Unsound. `required` only adds constraint validation, and a form reset still clears the select.                                                                                                                                             |
| E. Change runtime so that a reset with no `defaultValue` keeps a controlled value           | Compiles with no template change          | Behavior change that breaks reset parity with native controls and `GhostInput`, and a published contract ("form reset restores the current `defaultValue`").                                                                               |
| F. Keep the union and document `ref<string \| undefined>`                                   | Fails                                     | No change, but the strict-templates gap stays.                                                                                                                                                                                             |

### Proposed contract

- **Headless SFC.** `GhostSelect.vue` gains a second type parameter:
  `generic="Multiple extends boolean = false, Seed extends GhostSelectValueInput<Multiple> | undefined = undefined"`.
  `Seed` is the type of `defaultValue`. Its default, `undefined`, applies when
  `defaultValue` is omitted.
- **`defaultValue` type.** In the props passed to the SFC, `defaultValue` is
  typed `defaultValue?: Seed`, without `| undefined`. A draft prototype showed
  that with `Seed | undefined`, TypeScript drops `undefined` from a bound
  `string | undefined` value and infers `string`, which would narrow
  unsoundly. The `withDefaults` entry for `defaultValue` is dropped, since an
  omitted optional prop is `undefined` at runtime anyway.
- **Helper types**, extended with defaults so that existing uses keep their
  meaning:

  ```ts
  /** Value emitted by `update:modelValue` for a {@link GhostSelect} root. */
  export type GhostSelectModelValue<
    Multiple extends boolean = false,
    Seed = undefined,
  > = Multiple extends true
    ? string[]
    : Seed extends string
      ? string
      : string | undefined

  /** Props accepted by {@link GhostSelect}. */
  export interface GhostSelectProps<
    Multiple extends boolean = false,
    Seed extends GhostSelectValueInput<Multiple> | undefined =
      GhostSelectValueInput<Multiple> | undefined,
  > {
    // … unchanged members …
    defaultValue?: Seed
  }
  ```

  The conditional distributes, so a `string | undefined` seed gives
  `string | undefined`.

- **Emit.** `'update:modelValue': [value: GhostSelectModelValue<Multiple, Seed>]`.
  The one cast this needs, from the composable's payload to the narrowed one,
  sits at the emit call with a comment naming the reset invariant above.
- **Contract wording.** The `defaultValue` row in
  [Props and configuration](#props-and-configuration) adds that, in controlled
  mode too, `defaultValue` is the form reset target. The runtime already
  works this way and the reset test above covers it.
- **Unchanged.** `modelValue` keeps accepting `string | undefined`.
  `useGhostSelect`, `UseGhostSelectOptions` (its `onValueChange` stays wide),
  `GhostSelectValueInput`, the context types, `GhostSelectExposed`, and all
  multiple-mode types.
- **Themed wrapper.** The themed `GhostSelect` already has a generic setup
  signature and a hand-written construct signature for `Multiple`. Both gain
  `Seed` in the same way.

| Template (scalar)                                                              | `Seed`                | `update:modelValue` payload       |
| ------------------------------------------------------------------------------ | --------------------- | --------------------------------- |
| `<GhostSelect v-model="region">`                                               | `undefined`           | `string \| undefined` (unchanged) |
| `<GhostSelect v-model="region" default-value="us-east">`                       | `'us-east'`           | `string`                          |
| `<GhostSelect default-value="us-east">`                                        | `'us-east'`           | `string`                          |
| `<GhostSelect v-model="region" :default-value="seed">` (`string \| undefined`) | `string \| undefined` | `string \| undefined` (unchanged) |
| `<GhostSelect multiple v-model="labels">`                                      | n/a                   | `string[]` (unchanged)            |

Rejected at compile time under strict templates, with `region: Ref<string>`:

- `<GhostSelect v-model="region">`: a reset can still clear it.
- `<GhostSelect v-model="region" :default-value="seed">` with
  `seed: string | undefined`.

A prototype of this contract on the headless and themed roots was checked
with the repo's `vue-tsc` (3.3.14) while drafting. Every row above behaved as
listed, and `multiple` bindings to `ref<string[]>` still compiled. The
prototype was not kept.

### Backwards compatibility

- A `ref<string | undefined>` bound with `v-model` compiles in every row, as
  today. So do handlers typed `(value: string | undefined) => void`.
- `h(GhostSelect<false>, …)`, `GhostSelectProps<true>`, and
  `GhostSelectModelValue<false>` keep compiling and keep their meaning, since
  the new parameter has a default.
- Multiple mode and the `boolean` `multiple` union are unchanged.
- `InstanceType` is unaffected: the headless root is already a generic SFC,
  and the themed root keeps its construct signature.
- Runtime behavior, DOM, and form submission do not change.

### Accessibility

None. Roles, names, keyboard behavior, focus, and form validation are
unchanged.

### Implementation acceptance cases {#narrowed-model-typing-acceptance-cases}

These cases gate the implementation, not this amendment.

1. The two select lines of `ModelUnions.vue` gain `default-value="us-east"`
   (see [Q2](#narrowed-model-typing-decisions)) and then pass. `KNOWN_GAPS` in
   `scripts/strict-templates-baseline.mjs` drops by two, and
   `docs/standards/typescript.md#stricttemplates` records the new counts.
2. Under strict templates, for both the headless and the themed root: every
   row in the table compiles with a matching ref type, a
   `ref<string | undefined>` compiles in every row, and both rejected forms
   fail with `TS2322` (negative type tests).
3. The existing `GhostSelectConsumer` type tests in both packages pass
   unchanged, including the explicit `GhostSelect<false>` instantiation and
   every `multiple` row.
4. A Vue test locks the invariant the type relies on: a controlled select
   with a string `defaultValue` emits that string, never `undefined`, on
   form reset. The existing reset test drops its `next ?? ''` workaround.
5. `pnpm manifests:write` and `pnpm docs:api:write` run, and the manifest
   description for `defaultValue` mentions the narrowing.
6. `AllComponents.ts` still passes for both roots.
7. A Changeset for `@ghostvue/vue` and `@ghostvue/themes` describes the
   narrower payload as a type-only change.

### Implementation notes {#narrowed-model-typing-implementation-notes}

- **`Seed` defaults to the wide input type.** The SFC and the themed root
  default `Seed` to `GhostSelectValueInput<Multiple> | undefined`, not to
  `undefined`. With an
  `undefined` default, an explicit `GhostSelect<false>` (as in
  `h(GhostSelect<false>, { defaultValue: 'b' })`) fixed `Seed` to `undefined`
  and rejected every string `defaultValue`, which broke acceptance case 3 and
  existing tests. In a template with `default-value` omitted, inference falls
  back to the same default, and the payload is `string | undefined` either
  way. An explicit `GhostSelect<false, string>` opts into the `string`
  payload, as the form-reset test does.

### Documentation plan

- `docs/components/select.md` explains, in a sentence, that a string
  `default-value` makes the `v-model` type `string`, and why.
- Examples whose ref is never meant to be empty may switch to `ref<string>`
  with `default-value`. Examples that start empty keep
  `ref<string | undefined>`.

### Decisions for the maintainer {#narrowed-model-typing-decisions}

**Resolved 2026-12-04.** The maintainer approved the recommended option for
each question. The alternatives stay listed as the record of what was
considered.

1. **Q1 — Discriminator.** Recommended: A, a type parameter keyed on a string
   `defaultValue`. Alternatives: B (a new boolean prop with new reset
   behavior) or F (keep the union).
2. **Q2 — Fixture.** Recommended: add `default-value` to the select lines of
   `ModelUnions.vue`, because a sound narrowing needs something in the
   template that rules out a reset to `undefined`. Alternative: keep the
   fixture as written, which only C or E can satisfy (C is unsound and E
   changes runtime behavior).
3. **Q3 — Release.** Recommended: one implementation change with the Slider
   amendment, with minor Changesets for both packages, in a release the
   maintainer picks. Alternative: ship each component on its own.

## Default open mark amendment (approved) {#default-open-mark-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-24**, with the recommended option for
> each of [Q1–Q3](#default-open-mark-decisions). The approval is recorded in
> [PR #989](https://github.com/zprue743/ghostvue/pull/989#discussion_r5047281740),
> which merged the amendment text and its implementation. This amendment adds
> a default open mark to the themed `GhostSelectTrigger` in
> `@ghostvue/themes`, under [ADR 0013](../adr/0013-icon-strategy.md) rules 2
> and 3. Rule 6 makes a new default mark a contract change, which this
> approval covers. It follows the
> [accordion disclosure mark](/specs/accordion#default-disclosure-mark-amendment)
> and uses the same technique.

### Why a default mark

Consumer feedback: a themed trigger that holds only a `GhostSelectValue`
looks like a text box. Nothing shows that it opens a list, so every consumer
adds their own chevron to make a themed select look finished, and the
built-in triggers of `GhostBoard` and `GhostQueryBuilder` have no way to add
one. ADR 0013 rule 2 allows a themed wrapper to ship a small, replaceable
default when the component looks broken without one. Headless
`@ghostvue/vue` still renders no mark.

### Contract

- **Where it applies.** Wherever the trigger recipe applies:
  `.ghost-theme .ghost-select-trigger`,
  `.ghost-themed-scope .ghost-select-trigger`, and
  `.ghost-select-trigger[data-themed]`. The themed wrapper adds the class and
  `data-themed`. The built-in triggers of `GhostBoard` and `GhostQueryBuilder`
  carry the class without `data-themed`, so they get the mark under a theme
  host, exactly as they get the rest of the recipe. A headless
  `GhostSelectTrigger` renders no `ghost-select-trigger` class, so it stays
  unmarked even inside a theme host. Unlike the accordion header, the select
  trigger has no nested structure a headless select could recreate, so the
  class alone is a safe opt-in.
- **How it is painted.** The trigger's `::after` with `content: ''`, so it
  adds no text. It is an `--ghost-action-icon-size` square (`1.1em`) filled
  with `background: currentColor` and cut to the accordion's down chevron with
  `clip-path: polygon()`. No SVG, no new token, and no per-component color:
  the trigger's text color, disabled color, and theme mode all apply. The
  mark does not use the muted placeholder color, because the placeholder is
  the value part's color, not the trigger's.
- **Placement.** `flex: none` and `margin-inline-start: auto` inside the
  existing `inline-flex` trigger, after any consumer children, so the mark
  sits at the inline end in LTR and on the left in RTL. A down chevron is
  symmetric, so RTL needs no glyph override. It stays inside the button, so
  the hit target, minimum size, and focus ring do not change.
- **Size and density.** `1.1em` follows the trigger's font size, which reads
  `control.size.<size>.font`, so the mark scales with `size` and density.
- **State.** The mark is static. A select chevron says the control opens a
  list; the open listbox and `aria-expanded` already show the state, and a
  native `<select>` does not turn its arrow either.
- **Forced colors.** Under `@media (forced-colors: active)` the `::after` sets
  `forced-color-adjust: none` and paints `ButtonText`, or `GrayText` when the
  trigger is `:disabled` or `[aria-disabled='true']`, matching the trigger's
  existing forced-colors disabled color.

### Replacing or removing the mark

- **Replace.** A decorative direct child of the trigger marked
  `data-part="expand-indicator"` turns the default off for that trigger:
  `:not(:has(> [data-part='expand-indicator']))`. The consumer marks its own
  artwork `aria-hidden="true"` (and `focusable="false"` on SVG), as ADR 0013
  rule 5 requires.
- **Why `expand-indicator` and not `icon`.** `data-part="icon"` is
  `GhostButton`'s sizing hook for leading and trailing artwork. A select
  trigger often carries a leading icon (a status dot, a flag) next to the
  value; keyed to `icon`, that icon would silently remove the chevron.
  `expand-indicator` is specific to "this control opens something", and it
  is already the replacement hook on the themed accordion trigger, so one
  name covers both themed default marks. The trigger has `aria-expanded`,
  so the name describes it accurately.
- **Remove.** The rule has zero specificity in `@layer ghostvue-theme`, so any
  consumer rule that sets `content: none` on the trigger's `::after` removes
  it without `!important`. No prop is added for this.

### Accessibility

- The mark is decorative and has no text (`content: ''`). The combobox's
  accessible name still comes from its label (`aria-labelledby`,
  `aria-label`, or the field label). A text glyph in `content` is not
  allowed: generated content can contribute to a name from content.
- `aria-expanded` on the trigger still carries the state. Roles, keyboard,
  and focus do not change.
- The mark uses the trigger text color, which already meets text contrast,
  so it meets the 3:1 non-text minimum in every theme and mode.

### Implementation acceptance cases {#default-open-mark-acceptance-cases}

1. **Painted (browser).** A themed trigger's `::after` has computed
   `content` `""`, width and height equal to the resolved
   `--ghost-action-icon-size`, and a background equal to the trigger's
   `color`, at `sm`, `md`, and `lg`.
2. **Placement and RTL (browser).** The mark's box ends at the trigger's
   inline-end content edge in LTR, and starts at the inline-end (left) content
   edge under `dir="rtl"`.
3. **Forced colors (browser).** With `forcedColors: 'active'` emulated, the
   mark is still painted (`forced-color-adjust: none`, `ButtonText`), and a
   disabled trigger's mark uses `GrayText`.
4. **Replacement (browser).** A direct child with
   `data-part="expand-indicator"` turns the default off. The same attribute
   on a non-direct descendant, and `data-part="icon"`, do not.
5. **Headless isolation (browser).** A headless trigger under `.ghost-theme`
   has no painted `::after`.
6. **Name and axe (browser).** The trigger's accessible name is unchanged and
   axe reports no violations with the list closed and open.
7. **Built-in triggers.** The `GhostBoard` and `GhostQueryBuilder` built-in
   triggers show the mark under a theme host; their visual baselines are
   updated.
8. **Examples and baselines.** Themed select examples that drew their own
   identical chevron drop it; `select/billing-preferences` keeps its artwork
   with `data-part="expand-indicator"` to show replacement. Baselines are
   updated with `pnpm test:visual:docker`.

### Documentation plan

- `docs/components/select.md` says the themed trigger shows a chevron by
  default and shows the `expand-indicator` replacement and the one-line CSS
  that removes it.
- The themed `GhostSelectTrigger` manifest lists the `::after` default and the
  `expand-indicator` opt-in.
- A `@ghostvue/themes` Changeset.

### Compatibility

- `@ghostvue/themes` changes how it renders (minor Changeset). Every themed
  trigger, and every board and query builder trigger under a theme host,
  gains the mark. A themed select that already places its own chevron in the
  trigger shows two marks until that artwork is marked
  `data-part="expand-indicator"`. The Changeset says this in its migration
  line.
- `@ghostvue/vue` is untouched: no markup, prop, slot, type, or manifest
  change.
- **Combobox.** The themed `GhostComboboxTrigger` is out of scope. It is an
  optional companion button beside an editable input, documented as
  icon-only with consumer artwork and an `aria-label`; the input itself is a
  text field and should look like one. A default mark would double the
  artwork every existing combobox trigger already carries.

### Decisions for the maintainer {#default-open-mark-decisions}

The maintainer @zprue743 approved the recommended option for each question on
2026-12-24. Each question lists that option first, with the alternative
considered.

1. **Q1 — Replacement hook.** Recommended: `data-part="expand-indicator"`,
   shared with the accordion. Alternative: `data-part="icon"`, which would
   let a leading label icon remove the chevron.
2. **Q2 — Scope.** Recommended: every trigger the recipe styles, including
   the board and query builder built-ins. Alternative: only
   `[data-themed]` triggers, which would leave those built-ins unmarked.
3. **Q3 — Open state.** Recommended: a static mark. Alternative: turn it
   180° on `data-state="open"` like the accordion.

## List size and position amendment (approved) {#list-size-and-position-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25**, as merged in
> [PR #1017](https://github.com/zprue743/ghostvue/pull/1017). This amendment
> covers `GhostSelectContent` in `@ghostvue/vue` and `@ghostvue/themes`.

### Problem

Consumer feedback on 0.7.0, measured in Chromium at 1000 x 700 with 50 options
and option 40 selected:

- The themed list was capped to the window height, not to the room beside the
  trigger, so 304px of it was below the window.
- The list opened scrolled to the top. Option 40 had focus and could not be
  seen. Arrow keys, `Home`, `End` and typeahead moved focus out of view the same
  way, because focus moves with `preventScroll`.
- The list was centered on the trigger and its width had no relation to the
  trigger's. An app had no way to read either size.

### Contract {#list-size-and-position-contract}

- **Size properties.** While the list is open and has a trigger, the content
  element carries two custom properties in its inline style. They are public
  API, set by the headless part and removed on close:

  | Property                          | Value                                                                                                                                                 |
  | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `--ghost-select-available-height` | Pixels between the list's edge at the trigger and the end of the window, or of the clipping ancestor, on the side the list opened on. Never negative. |
  | `--ghost-select-trigger-width`    | The trigger's width in pixels.                                                                                                                        |

  They are updated whenever the position is: on scroll, on resize, and when the
  trigger or the list changes size. The headless part sets no size itself, so an
  app without a theme uses them in its own CSS.

- **Side.** The side is still chosen by `flip`: the list keeps its preferred
  side if it fits there, else moves to the other side if it fits there, else
  takes the side with more room and scrolls.
- **Themed size.** The recipe caps the list's block size at the available height
  less 8px, so a long list does not look cut off at the window edge, and gives it the trigger's width as its minimum. Longer options still widen
  the list up to the window width. This applies wherever the content recipe
  does, including the built-in selects of `GhostBoard` and `GhostQueryBuilder`.
- **Scroll on open.** Once the list is positioned, the option that takes focus is
  centered in the list if it would be clipped. A list that is open at mount takes
  no focus but shows the same option.
- **Scroll on keyboard focus.** `ArrowUp`, `ArrowDown`, `Home`, `End` and
  typeahead scroll the list by the least that shows the focused option. A pointer
  press never scrolls the list, because an option that moves between press and
  release misses its click.
- **Scroll on resize.** When the available height changes, a focused option that
  was visible stays visible. A list the user scrolled away from the focused
  option stays where it is.
- **The page.** None of these scroll the page or any other ancestor of the
  content element. Every scroll container between the option and the content is
  covered, so the app decides which element scrolls.
- **Themed placement.** The themed `GhostSelectContent` defaults to
  `placement="bottom-start"`, like the themed context menu, menubar and date
  picker. An explicit `placement` wins. The start edge is the right edge in RTL.
  The headless default stays `bottom`.

### Accessibility

A sighted keyboard user can now see the focused option at all times (WCAG 2.2
[2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
and
[2.4.11 Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)).
Roles, names, keys and focus order do not change.

### Implementation acceptance cases {#list-size-and-position-acceptance-cases}

Browser cases use 50 options with one near the end selected.

1. **Fits.** With the trigger near the top and near the bottom of the window, the
   whole list is inside the window, on the side with more room, clear of the
   trigger.
2. **Selected option.** That option has focus and is visible in the list, also in
   a list of 1,000 while the enter transition runs. The page does not scroll.
3. **Resize.** After the window shrinks and grows while the list is open, cases 1
   and 2 still hold. A list the user scrolled away stays put.
4. **Multiple.** A `multiple` select opens on its first selected option. Toggling
   an option does not scroll the list.
5. **Keyboard.** The arrow keys, `Home`, `End` and typeahead keep the focused
   option visible.
6. **Pointer.** A press on a half-clipped option selects that option.
7. **Width and placement.** The list starts at the trigger's start edge, left in
   LTR and right in RTL, and is at least as wide as the trigger. An explicit
   `placement` wins.
8. **Headless.** App CSS can size the list from both properties without a theme.
   Both are gone after close.

### Documentation plan

- `docs/components/select.md` describes the list's size and position, and shows
  the two properties in app CSS.
- The headless `GhostSelectContent` manifest lists both properties.

### Compatibility

- `@ghostvue/vue`, minor. Two new inline custom properties on the open content.
  Markup, props, events and types do not change. An app list that scrolls now
  opens at the focused option.
- `@ghostvue/themes`, minor. Every themed list lines up with the trigger's start
  edge and is at least as wide as the trigger. Set `placement="bottom"` to
  center it again.
- Combobox and the menus have their own content parts and do not change.

## Clearing, searching and long lists (approved) {#clearing-and-searching-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25 for 0.9.0.** It adds no API. It
> records patterns for the docs and what `GhostSelect` will not do in 0.9.0.

Four requests came up for the select: clearing a choice, options from an array, finding
an option by typing, and very long lists. Each works today without a new prop, or
belongs to [`GhostCombobox`](/specs/combobox).

### Which one to use {#select-or-combobox}

| The user                                        | Use                                |
| ----------------------------------------------- | ---------------------------------- |
| Picks from a list they can read, up to about 20 | `GhostSelect`                      |
| Knows the name and wants to type it             | `GhostCombobox`                    |
| Picks from hundreds                             | `GhostCombobox` with a capped list |

A searchable select would be a second combobox under another name. The combobox holds
the same string value and submits the same form entry. With the [filter
pattern](/specs/combobox#combobox-patterns) it lists every option again after a choice,
as a select does.

### Patterns {#select-patterns}

**No choice.** Add an option that means it, with a key of its own:

```vue
<GhostSelectOption value="none">No owner</GhostSelectOption>
```

Start the model at `'none'`, and translate it where the app saves. The trigger shows "No
owner", the form submits `none`, and keyboard and pointer work as for any option. This is
easier to find than pressing the chosen option again.

Do not use `value=""`. It is
[unsupported](#collection-ownership-empty-values-and-duplicates): a pointer can choose
it and Enter cannot. Do not map the key to `undefined` in `@update:model-value` either.
If the model starts empty, the select shows and submits `none` while the app holds
`undefined`.

**Back to the placeholder.** For a field that must be filled in, offer no such option. A
separate button that sets the model to `undefined` brings the placeholder back and makes
`required` fail again. Give it a name such as "Clear owner", and move focus to the select
if the button then disappears.

**Options from data.** Use `v-for` on `GhostSelectOption`, and on `GhostSelectGroup`
for groups. Use the object's id as `value` and a `Map` to get the object back.

**A label before the options exist.** Server output, and a select whose options are
still loading, show the raw value. Give `GhostSelectValue` a default slot with the label
the app already has.

| Must hold                                                                                             | Would break it                                                          | Evidence                       |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------ |
| Choosing "No owner" by Enter, Space and pointer emits, shows and submits `none`                       | Enter leaves the list open and the old value chosen, as with `value=""` | Playwright on a new example    |
| The clear button shows the placeholder, blocks submit with `required`, and leaves focus on the select | The old label stays, or focus is on `body`                              | Playwright on the same example |
| Replacing every option object with new ones of the same ids keeps value and label                     | The trigger shows an id                                                 | Vue test                       |
| The label slot renders the label on the server                                                        | The raw value, then a jump                                              | SSR test                       |

### Not added {#select-not-added}

- **An `options` prop.** A second way to write `v-for`. It needs more API as soon as an
  option has a group, an icon or a description.
- **`allowDeselect`.** Pressing the chosen option to clear it is invisible, and a screen
  reader user hears "selected" and expects Enter to keep it. An option that says "None"
  can be found.
- **Object or number values.** Forms submit strings, and an id with a `Map` is enough.
- **A search box in the list.** Use `GhostCombobox`.
- **Rendering only a window of a long list.** Typeahead, `End` and opening on the chosen
  option need every option's text. It would be a large addition for a list that should
  be a combobox.

### Compatibility {#clearing-and-searching-compatibility}

None. No product code changes. Accessibility, keys and forms stay as specified above.

## Labels and options before the first opening (approved) {#lazy-options-amendment}

> [!IMPORTANT]
> **Approved 2026-12-30 for 0.12.0** by @zprue743 in
> [PR #1437](https://github.com/zprue743/ghostvue/pull/1437).
> Implemented in [PR #1452](https://github.com/zprue743/ghostvue/pull/1452).

**User task.** Someone opens a page with a repository select and reads the chosen name from the first moment.

**Problem.** An option tells its label only in the browser, so the server's HTML shows the
raw value, which can be a long id. And every option of a closed list is in that HTML: about 25 KB for
128 options. The two belong together, because the options can only be left out if the label
comes from somewhere else. The [label slot](#select-patterns) solves the first half, once for each select.

### Contract {#lazy-options-contract}

| Part                 | Prop       | Type                                     | Default     | Contract                                                            |
| -------------------- | ---------- | ---------------------------------------- | ----------- | ------------------------------------------------------------------- |
| `GhostSelect`        | `getLabel` | `(value: string) => string \| undefined` | `undefined` | Label of a chosen value while no mounted option has it.             |
| `GhostSelectContent` | `lazy`     | `boolean`                                | `false`     | Creates the options when the list first opens, and then keeps them. |

```vue
<GhostSelect v-model="repoId" :get-label="(id) => repos.get(id)?.name">
  <GhostSelectTrigger><GhostSelectValue /></GhostSelectTrigger>
  <GhostSelectContent lazy>
    <GhostSelectOption v-for="repo in repos.values()" :key="repo.id" :value="repo.id">
      {{ repo.name }}
    </GhostSelectOption>
  </GhostSelectContent>
</GhostSelect>
```

**`getLabel`**

- The label of a chosen value is, in this order: the text of its mounted option, `getLabel`,
  the last label that an option gave, the value itself. An `undefined` or empty result goes on to the next.
- It is called once for each chosen value, on the server and in the browser. It is synchronous and has no side
  effects. When reactive data that it reads changes, the label follows.
- `labels` in the `GhostSelectValue` slot has the result. In multiple mode the labels are joined as
  today. `useGhostSelect` takes the same option.
- It does not name options. An option keeps its own text, for typing too.

**`lazy`**

- The rules are those of [`lazy` on `GhostTabsContent`](/specs/tabs#tabs-lazy). The list, its `id` and its
  relationships are always rendered. The slot content, with groups and labels, is created once, in the update that opens
  the list. A list that starts open has its options from the start, also on the server.
- **The first opening is like any other.** `ArrowDown`, `ArrowUp`, `Enter`, `Space` and a click open the list with focus
  on the same option as without `lazy`. A letter typed right after that finds its option. A letter on
  the closed trigger does nothing, as today.
- **Position and size** are measured with the options in place, so the list does not open small and grow.
- **Forms** do not change. The submitted value, `required` and reset come from the model and not from the options.
- **In development** there is a warning when the default text of `GhostSelectValue` has to show the raw value of a
  `lazy` list that has never been open. It names `getLabel` and the slot.

**Accessibility.** Roles, names, keys and focus stay as specified. The closed list is already hidden from
assistive technology, so nothing that it could read is lost.

### Evidence {#lazy-options-evidence}

| Must hold                                                                           | Would break it                   | Evidence                                                                    |
| ----------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------- |
| The server's trigger shows the label, for one value and for several                 | An id, then a jump               | SSR test, and a browser test without JavaScript                             |
| With `lazy`, the server's HTML has no option, and hydration gives no warning        | A mismatch                       | SSR and hydration test                                                      |
| Each of the four keys and a click open the list on the chosen option the first time | Focus on the list or on `body`   | Playwright in three browsers, with a chosen option far down                 |
| Two letters typed quickly after the first opening find the option                   | The first letter is lost         | Playwright                                                                  |
| The first opening has the final size and position                                   | The list jumps above the trigger | Playwright: compare the box with and without `lazy`, near the window's edge |
| Submit, `required` and reset work before the first opening                          | An empty value is sent           | Playwright                                                                  |
| Options stay mounted after closing                                                  | State in an option is lost       | Vue test                                                                    |
| Without the props nothing changes                                                   | Another label wins               | Existing tests, unchanged                                                   |

Measured in the build: the server's HTML of a themed select with 128 options and UUIDs as values is 25.1 KB, and
0.8 KB with `lazy`, before compression.

The call count holds for each time the labels are worked out. A choice in multiple mode asks for every value again,
and so does an update of the parent when `getLabel` is an inline function, which is new then.

One change also reaches apps without the props: a disabled option has `aria-disabled` and `data-state` from its first
render, so also in the server's HTML. It used to get them a tick after mounting, too late for a first opening without
a trigger.

### Compatibility {#lazy-options-compatibility}

Minor for `@ghostvue/vue` and `@ghostvue/themes`: two optional props. The reason against "Rendering only a window of a long
list" under [Not added](#select-not-added) stands: with `lazy` every option exists while the list is open.

### Decisions for review {#lazy-options-decisions}

1. **A function on the root.** Alternative: a `label` prop with one text. It would need a second form for several
   values, and the app would have to look the label up again after each choice.
2. **`lazy` is off by default.** Alternative: on for everyone. Every app without `getLabel` or the slot would then show ids until
   the first opening.

## Check for several chosen options (approved) {#option-check-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457).
> Implemented in [PR #1469](https://github.com/zprue743/ghostvue/pull/1469).
> Where the text above differs, this section replaces it.

In a list where several options can be chosen, a chosen one has a light tint and a thin bar. The option under
the pointer looks almost the same. Menus already draw a check. This section covers the themed options
of Select, [Listbox](/specs/listbox) and [Combobox](/specs/combobox), and replaces
"A checked option has a bar at its start edge" in the Combobox specification for multiple selection.

- **Several can be chosen:** a chosen option shows a check at its end edge, painted in CSS
  under rules 2 and 3 of [ADR 0013](../adr/0013-icon-strategy.md). Every option reserves the space, so labels don't move. The bar is gone.
- **One can be chosen:** nothing changes, the bar stays.
- **Replace.** An option with a direct child `data-part="item-indicator"` gets no default check and no
  reserved space, as in the [menus](/specs/dropdown-menu#menu-marks).
- **Group names** in the three lists are one step smaller than the options and medium weight.
- The check adds no text. Names, typeahead and `aria-selected` stay. Headless options have no mark.

| Must hold                                                                                | Would break it                                           | Evidence                                                         |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------- |
| Chosen, highlighted, and both together look different in light, dark and forced colors   | Only the tint differs                                    | Screenshots of the three states in each list                     |
| A label does not move when its option is chosen, and a long label wraps beside the check | The text jumps, or runs under the check                  | Browser test of the label's box, LTR and RTL                     |
| A list for a single choice keeps its width                                               | Space for a check that never shows                       | Browser test against today's width                               |
| An app's own mark stands alone                                                           | Two checks                                               | Browser test with a direct child and a nested one                |
| Lists with thousands of options open as fast as today                                    | A `:has()` rule that is matched again on every arrow key | The performance check of the long list example, before and after |

**Compatibility.** Minor for `@ghostvue/themes`. An app that draws its own check sees two until it adds the
attribute.
