---
schemaVersion: 1.0.0
component: GhostRadioGroup
components:
  - GhostRadioGroup
  - GhostRadioGroupItem
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the roving-focus family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the amendment for clearing by the parent on 2026-12-27, as written in PR #1321: https://github.com/zprue743/ghostvue/pull/1321; implemented in PR #1330: https://github.com/zprue743/ghostvue/pull/1330.'
manifests:
  - packages/vue/manifests/ghost-radio-group.manifest.json
  - packages/vue/manifests/ghost-radio-group-item.manifest.json
  - packages/themes/manifests/ghost-radio-group.manifest.json
  - packages/themes/manifests/ghost-radio-group-item.manifest.json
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
    applicable: false
    reason: 'Component does not accept consumer data collections or typed item accessors.'
  accessibility:
    applicable: true
  rendering:
    applicable: false
    reason: 'No dedicated section: data-state and data-orientation styling hooks are specified under Public API and State model, and themed appearance lives in @ghostvue/themes.'
  environment:
    applicable: false
    reason: 'No dedicated section: items render native radio inputs, generated names come from SSR-stable useGhostId, and the spec defines no browser-only behavior.'
  performance:
    applicable: false
    reason: 'No dedicated section: items are consumer-authored slot children with no data-driven collection, and the spec sets no budget beyond ordinary rendering.'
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

# GhostRadioGroup specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the roving-focus family, after an independent review of the reconciliation (2026-12-16) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-27, implemented):** a parent can clear the group
> with `undefined`. See
> [Clearing by the parent](#parent-clear-amendment).

## Purpose and user problems

`GhostRadioGroup` is a native-first single-choice control for settings, filters,
and forms. Sighted users pick one option from a short list. Assistive technology
encounters a radiogroup with named options. Keyboard users rely on native radio
group behavior: one tab stop per group, arrow keys move focus and select among
options (including RTL), and Space operates the focused radio when applicable. The
group participates in native HTML forms: shared `name`, one submitted value, and
form reset restores the mounted default.

Consumers compose labeled options with `GhostRadioGroupItem` parts and optional
`GhostField` for a group label, description, and error (Field supplies
`id`/`aria-describedby` on the group root while items keep distinct ids for
per-option labels).

## Non-goals

- Multi-select or checkbox semantics. Use `GhostCheckbox` or a future checkbox
  group.
- Button-role toggles. Use `GhostToggleGroup`. Card-style radio
  choices are `GhostRadioCard`, a card member of this group (see the
  [choice cards spec](/specs/choice-card)).
- Custom roving tabindex via `useRovingFocus`. Native same-name radios already
  implement APG keyboard and tab-stop behavior; library roving conflicts with it.
- Validation logic or message generation. Field and the consumer own invalid
  state.
- Visual styling in the headless package. Themed appearance lives in
  `@ghostvue/themes`.
- `true-value` / `false-value` boolean tricks. The v-model is the selected
  option's string `value`.

## Public API

### Parts and exports

Headless `@ghostvue/vue`:

- `GhostRadioGroup` — root container, v-model, form reset
- `GhostRadioGroupItem` — native `input type="radio"` for one option
- `useGhostRadioGroup` — state and registration helpers for advanced composition
- Types for props, exposed refs, options, and context

Themed `@ghostvue/themes`:

- `GhostRadioGroup`, `GhostRadioGroupItem` — default vertical stack styles.
  Both add a `size` prop (`'sm' | 'md' | 'lg'`, default `'md'`, type
  `GhostRadioGroupSize`) that renders `data-size="sm"` or `data-size="lg"` and
  omits the attribute for `md`. On the group it sets the radio hit size for
  the stack. The themed group renders its root inside a `display: contents`
  scope `span`; fallthrough attributes still reach the group root.

### Props and configuration

#### `GhostRadioGroup`

| Prop           | Type                         | Default      | Contract                                                                                                                                                                                                  |
| -------------- | ---------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `string`                     | `undefined`  | Controlled selected value. `undefined` is uncontrolled until it has held a value, and [no choice](#parent-clear-contract) after that.                                                                     |
| `defaultValue` | `string`                     | `undefined`  | Initial value when `modelValue` is omitted. Ignored after mount. Form reset restores this captured seed.                                                                                                  |
| `name`         | `string`                     | `undefined`  | Shared native `name` on item inputs for submit. When omitted, the group generates a stable `useGhostId` name so items still form a native group (pass an explicit `name` for forms you intend to submit). |
| `disabled`     | `boolean`                    | `false`      | Disables the group: native `disabled` on a `fieldset` root, `aria-disabled="true"` on any other root, and native `disabled` on every item.                                                                |
| `required`     | `boolean`                    | `false`      | Native `required` on items when the group is required.                                                                                                                                                    |
| `invalid`      | `boolean`                    | `false`      | Sets `aria-invalid="true"` on the group root for Field integration. The root owns `aria-invalid`: a fallthrough `aria-invalid` attribute without this prop is not rendered.                               |
| `orientation`  | `'horizontal' \| 'vertical'` | `'vertical'` | Themed layout only (`data-orientation` on the root, always rendered). Does not change keyboard behavior.                                                                                                  |
| `as`           | `string \| Component`        | `'fieldset'` | Root element. Native `fieldset` does not need `role="radiogroup"`. Non-fieldset hosts set `role="radiogroup"`.                                                                                            |

Native attributes on the root fall through except reserved wiring (`id` may be
overridden by Field slot props intentionally). `GhostFieldControl` slot props
(`id`, `disabled`, `required`, `aria-describedby`, `aria-invalid`) spread onto
the group root.

#### `GhostRadioGroupItem`

| Prop       | Type      | Default | Contract                                                          |
| ---------- | --------- | ------- | ----------------------------------------------------------------- |
| `value`    | `string`  | —       | Stable option value; drives checked state and form `value`.       |
| `disabled` | `boolean` | `false` | Disables this option. Native group skips it for arrow navigation. |

Each item renders a native radio input. `name` comes from the group (explicit or
generated). Optional fallthrough `id` (else `useGhostId('ghost-radio-group-item')`),
`aria-*`, and listeners attach to the input. No default slot on the input; wrap in
`<label>` or use `for`/`id` like `GhostCheckbox`.

### v-model contracts

| Role     | Prop         | Emit                | Uncontrolled initial      |
| -------- | ------------ | ------------------- | ------------------------- |
| Selected | `modelValue` | `update:modelValue` | `defaultValue`, else none |

- **Uncontrolled:** omit `modelValue`. Seed from `defaultValue` when provided;
  otherwise **no** item is checked at mount (native radios with no `checked`).
- **Controlled:** defined `modelValue`. Activation (pointer or native keyboard)
  emits `update:modelValue` with the item's `value`. If the parent ignores the
  emit, restore native `:checked` after `nextTick` on the activated input (same
  policy as `GhostCheckbox`).
- **Emitted values:** `update:modelValue` always carries a `string`. The group
  never emits `undefined`.
- **Unregistering items:** when the selected item unmounts, no other value is
  picked and nothing is emitted. An uncontrolled group clears its selection to
  `undefined`. A controlled group keeps the parent's `modelValue` (which now
  matches no item, so no radio is checked) until the parent changes it. An
  update that rebuilds the options (new keys, or values that move between items)
  keeps the selection when some item still has the selected value.
- **Form reset:** restores the `defaultValue` captured at setup (not live
  props). An uncontrolled group returns to that seed, or to none checked when
  there was no `defaultValue`. A controlled group emits the seed when one was
  captured and it differs from the current value; with no `defaultValue` it
  emits nothing and keeps the parent's value, so the parent must clear its own
  model on reset. DOM reconciliation is deferred until after the full `reset`
  dispatch via `useNativeFormReset` on the group root's owning form.
- **Clearing:** once `modelValue` has held a value, `undefined` means no choice. See
  [Clearing by the parent](#parent-clear-contract). Setting a value the user did not
  pick on a group that started without one is unsupported
  ([GHOST001](../warnings.md#ghost001)).

### Events, slots, and exposed methods

`GhostRadioGroup` default slot holds items. No scoped slot on the root.

`GhostRadioGroupItem` has no slot (void input).

Exposed template refs:

- `GhostRadioGroup`: `element: HTMLElement | null` (root), `focus`/`blur` on the
  selected enabled item if any, else the first enabled item (native tab order).
  `blur()` targets that same item whether or not it has focus.
- `GhostRadioGroupItem`: `element: HTMLInputElement | null`, `focus`/`blur`

## State model

| Condition              | `data-state` on item | Native              |
| ---------------------- | -------------------- | ------------------- |
| Selected               | `checked`            | `checked === true`  |
| Not selected           | omitted              | `checked === false` |
| Group or item disabled | omitted              | `disabled` (native) |

Group root `data-state`: `invalid` when `invalid` is true; `disabled` when
`disabled` and not invalid; else omitted.

## Accessibility contract

### Semantics

- Default root: `fieldset` with consumer-provided `legend` or `aria-labelledby`.
  A `fieldset` has the implicit `group` role, which is what the manifest's
  `role` records; any other `as` host renders `role="radiogroup"`. Either way,
  same-name native radios give assistive technology the radio-group semantics.
- Items: native `input type="radio"` with a shared `name` (consumer or
  generated).
- Keyboard and tab order follow the platform radio-group model per
  [Radio Group APG](https://www.w3.org/WAI/ARIA/apg/patterns/radio/). Arrow keys
  move focus **and** select. RTL is inherited from the root or ancestor `dir`.

### Keyboard

Native behavior only. The component adds no key handling and no
`useRovingFocus`; the manifest still lists the keys the contract depends on:

| Key                        | Behavior (native)                                                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------- |
| `ArrowDown` / `ArrowUp`    | Move focus to the next / previous enabled radio and check it, in every engine and direction.        |
| `ArrowRight` / `ArrowLeft` | Same as `ArrowDown` / `ArrowUp` in LTR. RTL differs by engine (below).                              |
| `Space`                    | Checks the focused radio when it is not already checked; focus stays.                               |
| `Tab` / `Shift+Tab`        | The group is one Tab stop: enter at the checked radio (unchecked groups below), leave in one press. |

Because `GhostRadioGroupItem` renders a native radio, a programmatic `focus()`
does not check it; only an arrow key, Space, or a click does.

Because the keys are native, these engine differences are intentional and
covered by the `@cross-browser` e2e specs (Chromium, Firefox, WebKit):

- **RTL horizontal arrows:** Chromium and Firefox mirror ArrowLeft/ArrowRight
  in RTL (ArrowLeft moves to the next radio, which sits visually to the left).
  WebKit does not mirror them: ArrowRight always moves to the next radio in DOM
  order. ArrowDown/ArrowUp mean next/previous in every engine and direction.
- **Backward Tab into an all-unchecked group:** Chromium and Firefox focus the
  first radio; WebKit focuses the last. The group is still a single Tab stop,
  including inside `useFocusScope` traps.

### Field integration

`GhostField` + `GhostFieldControl` spread bindings onto `GhostRadioGroup`. The
group `id` is referenced by `GhostFieldLabel` (`for`), but a `<fieldset>` is not a
labelable element, so that does not name the group. Give the label an explicit `id`
and point `aria-labelledby` on the group at it, or use a `<legend>`. Description and
error ids merge into `aria-describedby` on the group root. Per-option names use wrapping
labels or `for` pointing at each item's `id`.

## Composition

- `useControllableState` for the selected value
- `useNativeFormReset` on the group root (`HTMLFieldSetElement.form`)
- `useGhostId` for generated group `name` and per-item ids
- Does not use `useRovingFocus` or `useFocusScope`

## Test plan

- Vue: v-model, uncontrolled none-selected mount, `defaultValue` seed, disabled
  group/item, controlled emit ignore + nextTick restore, form reset seed,
  generated `name`, unregister clears selection without fallback emit, Field aria
  wiring
- Browser: arrow selects without Space, shared `name` when `name` prop omitted,
  RTL horizontal arrows, form submit with selected value, axe on examples and
  playground
- Keyboard (`ghost-radio-group-keyboard.spec.ts`, `@cross-browser`): Tab into
  and out of the group at the checked radio, LTR arrows moving focus and
  `checked` together, and Space checking a focused unchecked radio. The root
  manifest maps every declared key to these tests and the RTL case below.
- Cross-browser (`tests/e2e/rtl-roving.spec.ts`, `tests/e2e/focus.spec.ts`):
  RTL layout geometry, arrow focus plus `checked` state, and native radio Tab
  cycles in focus traps, with the per-engine expectations listed under Keyboard
- Integration: themed wrapper `element` ref
- Type: consumer compile fixtures

## Documentation plan

`docs/components/radio-group.md`, examples under `examples/radio-group/` (basic,
field, form, themed), playground section with unique copy.

## Compatibility and release impact

Additive minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

## Clearing by the parent amendment {#parent-clear-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1321](https://github.com/zprue743/ghostvue/pull/1321). Implemented in
> [PR #1330](https://github.com/zprue743/ghostvue/pull/1330). It covers
> `GhostRadioGroup` with `GhostRadioGroupItem` and `GhostRadioCard`, and
> `useGhostRadioGroup`.

### Problem

An app with a "Clear answer" button sets its model to `undefined`. Today the
radio stays checked, the form still submits it, and development reports GHOST001.
The [shared conventions](../standards/public-api.md#convention-models) list this
as a gap. They already say what a control that picks an option by its key does:
`undefined` means no choice, as on `GhostSelect`.

### Contract {#parent-clear-contract}

Once `modelValue` has held a value, `undefined` means that nothing is chosen.
There is no new prop, and no type changes.

| Topic               | After the parent sets `undefined`                                                                                                                                                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Radios              | None is checked. `data-state` is gone from the items. Nothing is emitted, because the parent made the change.                                                                                                                                                              |
| Focus               | Does not move. A focused radio keeps focus, unchecked.                                                                                                                                                                                                                     |
| Keyboard            | As in a group that starts with no choice: one Tab stop, `Space` checks the focused radio, an arrow key checks the next one. One Tab stop holds when no radio has focus at the clear. Otherwise Chromium stops once more, at another radio, as in a plain HTML radio group. |
| `focus()`           | Goes to the first enabled item.                                                                                                                                                                                                                                            |
| Form submission     | The group adds no entry.                                                                                                                                                                                                                                                   |
| `required`          | The group is invalid again, so the browser blocks a native submit.                                                                                                                                                                                                         |
| Form reset          | The rules do not change. With a `defaultValue` the group emits it. Without one it emits nothing, and the parent clears its own model in its `reset` handler, which now works.                                                                                              |
| `update:modelValue` | Still always carries a `string`.                                                                                                                                                                                                                                           |
| Screen readers      | A radio reports its state when it is read. Nothing is announced at the moment of clearing, so an app that clears from a button elsewhere says so in its own status message.                                                                                                |

- **`null` is not accepted.** It would be a second spelling of the same thing.
- **An empty string keeps working.** `''` matches no radio, so an app that clears
  its group that way today does not have to change.
- **[GHOST001](../warnings.md#ghost001)** is no longer reported when a value becomes
  `undefined`. It is still reported when a group that started without a value gets
  one that the user did not pick, for example when saved data arrives late. That is
  the [shared rule](../architecture/component-state.md#empty-v-model), and
  `GhostSelect` does the same. Such an app starts with `''`.

### What changes for an app that does this today

| The app                                                     | Today                                  | After               |
| ----------------------------------------------------------- | -------------------------------------- | ------------------- |
| Sets the model to `undefined` after a value                 | The last radio stays checked, GHOST001 | No radio is checked |
| Then sets a value again                                     | It is checked, GHOST001 again          | It is checked       |
| Omits `modelValue`, or its `v-model` has never held a value | Uncontrolled, `defaultValue` applies   | The same            |

An app that relied on the first row has a visible change. It contradicts what the
app asked for and already logs a warning, so this is a fix in a minor release,
named in the Changeset.

### Left out {#parent-clear-left-out}

A radio that a second click clears. Native radios do not do that, and keyboard
and screen reader users do not expect it. Offer a "None" option or a button. The
guide gets an example with a button.

### Tests {#parent-clear-tests}

| Must hold                                   | Broken if                                          | Evidence                                                                                                                   |
| ------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `undefined` clears a group that had a value | A radio stays checked, or an update is emitted     | Vue test: value from the parent, value the user picked, with and without `defaultValue`, items and cards                   |
| A cleared group submits nothing             | `FormData` has the old value                       | Vue test with `FormData` and `checkValidity()` with `required`                                                             |
| Reset after a clear follows the rules above | A group without `defaultValue` shows an old choice | Vue test: the parent clears in its `reset` handler, with and without `defaultValue`                                        |
| Clearing and choosing again logs nothing    | GHOST001                                           | Vue test over value, `undefined`, value. A value the user did not pick, set on a group that started empty, still logs once |
| Focus stays and the keys work after a clear | Focus falls to the page, or two Tab stops          | Browser (`@cross-browser`): clear while a radio has focus, then `Tab`, `Shift+Tab`, `Space` and an arrow key               |

The first four rows were tried with a prototype that adds one line to
`use-ghost-radio-group.ts`, and the existing tests of the group and the cards still
passed. The size grows by less than 0.05 kB.

### Shared conventions

The same build changes the list of gaps in
[Models and defaults](../standards/public-api.md#convention-models). It drops
"`GhostRadioGroup` and `GhostTabs` cannot be cleared by their parent" and adds an
exception: "`GhostTabs` always has a selected tab" with a link to its
[decision](/specs/tabs#always-selected).

## Open architectural questions

None blocking.
