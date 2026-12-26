---
schemaVersion: 1.0.0
component: GhostRating
components:
  - GhostRating
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting the choices listed under "Open architectural questions", after an independent review whose recommended changes were applied. The approved text merged in PR #1088: https://github.com/zprue743/ghostvue/pull/1088. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-rating.manifest.json
  - packages/themes/manifests/ghost-rating.manifest.json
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
    reason: 'The model is one number or null; the component takes no consumer collection.'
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

# GhostRating specification

**Status:** Approved for 0.9.0 on 2026-12-25 and implemented. The manual
screen reader checks are open.

**Related:** [GhostRadioGroup](/specs/radio-group), whose native radio behavior
this control follows, and [GhostNumberInput](/specs/number-input).

## Purpose and user problems

`GhostRating` lets a person give a score on a short scale, usually one to five
stars, and shows a score that already exists, including an average such as 3.5.
It works in native forms and with the keyboard.

A `GhostRadioGroup` can collect a score, but every application would have to add
cumulative fill (three stars lit for a 3), a pointer preview, clearing, a
fractional read-only display and names such as "3 out of 5".

## Non-goals

- Choosing half steps. Fractions are display only.
- A different icon or label for each step, such as faces from sad to happy.
  Those are separate choices: use `GhostRadioCard`.
- Averages, vote counts and review text.
- Continuous values: use `GhostSlider`.

## Public API

### Props and configuration

| Prop           | Type                           | Default | Contract                                                                                                                   |
| -------------- | ------------------------------ | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `number \| null`               | omitted | Controlled score. `undefined` is uncontrolled; `null` is not rated.                                                        |
| `defaultValue` | `number \| null`               | `null`  | Initial uncontrolled score and form reset baseline. Captured at setup.                                                     |
| `max`          | `number`                       | `5`     | Number of steps, an integer from 1 to 10. Other values use `5` with a development warning.                                 |
| `clearable`    | `boolean`                      | `false` | Lets the user return to `null` (see [Clearing](#clearing)).                                                                |
| `readonly`     | `boolean`                      | `false` | Shows the score as one image and still submits it.                                                                         |
| `disabled`     | `boolean`                      | `false` | Native `disabled` on every radio. Not submitted.                                                                           |
| `required`     | `boolean`                      | `false` | Native `required` on the radios.                                                                                           |
| `invalid`      | `boolean`                      | `false` | `aria-invalid="true"` on the root.                                                                                         |
| `name`         | `string`                       | omitted | Form field name. When omitted, a generated name groups the radios and an application should not rely on it for submission. |
| `form`         | `string`                       | omitted | Id of an external form.                                                                                                    |
| `messages`     | `Partial<GhostRatingMessages>` | English | Text overrides.                                                                                                            |

The themed wrapper adds `size` (`'sm' | 'md' | 'lg'`, default `md`).

```ts
interface GhostRatingMessages {
  /** Name of one step, and of the read-only image. */
  valueLabel(value: number, max: number): string // "3 out of 5"
  /** Name of the read-only image when the score is null. */
  empty: string // "Not rated"
}
```

`value` can be fractional in read-only mode. The default formatter prints it
with at most one decimal and does not localize digits; a translated app supplies
its own formatter.

### v-model contracts

`v-model` is `number | null`. A user can only choose whole numbers from 1 to
`max`. `update:modelValue` fires once per change and not when the score stays
the same. If a controlled parent refuses, the checked radio and the fill return
to the parent's value after the next render.

The component never rewrites a supplied value. What it shows depends on the
mode:

- Read-only: a fractional value fills partially. A value below 0 or above `max`
  fills to the nearest end.
- Interactive: a value that is not a whole step from 1 to `max` displays as not
  rated and logs a development warning. Showing 3.5 stars there would promise a
  score that no radio holds and the form does not submit. To collect a new score
  next to an average, render two ratings.
- A value that is not finite displays as `null` in both modes, with a warning.

#### Clearing

With `clearable`, activating the checked step again (click, tap or `Space`), or
pressing `Delete` or `Backspace` on any step, sets `null`. Focus stays on the
same radio. Browsers differ in whether `Space` on a checked radio fires a click,
so the component guarantees one clear per press in every engine. Without
`clearable`, none of these change a score.

#### Forms

The radios are the form control, so a score of 3 submits `3` and `null` submits
nothing. In read-only mode one hidden input submits the value as supplied, and
`null` submits nothing. A native reset follows the
[GhostInput policy](/specs/input#v-model-contracts): after the reset event has
finished, the component requests the captured `defaultValue`. A canceled reset
does nothing.

### Events, callbacks, slots, and exposed methods

- `update:modelValue(value: number | null)`.
- `item` slot, rendered once per step for the visible mark, with
  `{ value: number, fill: number, preview: boolean }`. `fill` runs from 0 to 1.
  Slot content is decorative and hidden from assistive technology.
- Exposed: `element` (the root), `focus()` (the checked radio, else the first;
  nothing in read-only mode) and `blur()`.

## State model

The committed score is separate from the pointer preview. While a pointer that
can hover is over an enabled step, the marks fill to that step and the root has
`data-preview`. Leaving restores the committed fill. The preview never emits and
never changes ARIA.

### Loading, empty, disabled, read-only, and error states

`disabled` wins over `readonly`. Both keep the score visible. If `readonly`
becomes true while a radio has focus, for example right after a vote is sent,
focus moves to the read-only root (`tabindex="-1"`) and is not lost. An empty
rating has no filled marks and no checked radio.

## Accessibility contract

### Semantics and relationships

- Interactive: a `<div role="radiogroup">` with one native
  `<input type="radio">` per step, each named by `messages.valueLabel`. The
  consumer names the root with `aria-label` or `aria-labelledby`. The root
  cannot be the target of a label's `for`, so in a `GhostField` it takes
  `aria-labelledby` with the label's id.
- Root attributes: `aria-required`, `aria-invalid` and `aria-describedby` when
  they apply.
- Read-only: a `<div role="img">` whose name is the consumer's `aria-label`
  followed by the value text. With `aria-labelledby`, the value text is
  referenced as an additional id. There are no radios.
- Color is never the only sign of the score: filled and empty marks also differ
  in shape or outline.

### Keyboard interaction

Native radio behavior, with no custom arrow handling:

| Key                        | Behavior                                                                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ArrowDown` / `ArrowUp`    | Next / previous step, focused and chosen, in every engine and direction. Chromium and Firefox wrap at the ends, WebKit stops.                           |
| `ArrowRight` / `ArrowLeft` | Next / previous step in LTR. Mirrored in RTL by Chromium and Firefox and not by WebKit, as recorded for [GhostRadioGroup](/specs/radio-group#keyboard). |
| `Space`                    | Chooses the focused step. With `clearable`, clears the checked one.                                                                                     |
| `Delete` / `Backspace`     | With `clearable`, clears. Otherwise not handled.                                                                                                        |
| `Tab` / `Shift+Tab`        | One Tab stop.                                                                                                                                           |

### Focus behavior

The focus indicator surrounds the mark of the focused step. Choosing or clearing
a score does not move focus. A read-only rating is not a Tab stop.

### Assistive technology expectations

A screen reader reads the group name and then "3 out of 5, radio button,
checked, 3 of 5". Radios were chosen over a slider because touch screen readers
operate them reliably. A read-only rating reads as one image: "Average rating,
3.5 out of 5".

## Rendering and customization

Class `ghost-rating`. Parts `root`, `item`, `control` and `indicator`.
Attributes `data-state` (`disabled`, `readonly` or `invalid`, in that order),
`data-preview` and `data-size`. Each item sets `--ghost-rating-fill` from 0
to 1. The headless component paints nothing. The themed recipe draws a
replaceable star, fills it in the inline direction, and uses system colors in
forced-colors mode.

## Environment behavior

### SSR and hydration

Server markup has the same radios, checked state and fill. The generated group
name comes from `useGhostId`.

### Mobile and touch

Each step has a target of at least 24 by 24 CSS pixels at every size, and at
least the control minimum with a coarse pointer. Touch shows no preview. A tap
chooses.

## Performance

At most ten radios, one reset listener, and no layout measurement.

## Composition

Follows the `GhostRadioGroup` rules for native radios, controlled restore and
reset, with a number model. It is a separate component and does not render
`GhostRadioGroup`, whose model is a string and which has no read-only state.

## Test plan

| Guarantee                                                  | A violation looks like                                         | Evidence                                          |
| ---------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------- |
| Keyboard, spoken and submitted value agree.                | Three stars lit while the form submits 2.                      | Browser: LTR and RTL in three engines, `FormData` |
| Preview commits nothing.                                   | Hovering step 5 emits or moves the checked radio.              | Browser                                           |
| Read-only shows and submits, never edits.                  | A read-only 3.5 is announced as 4, or arrows change it.        | Browser: accessible name, keys, `FormData`        |
| An editable rating never shows a score it does not submit. | An editable 3.5 lights stars while `required` blocks the form. | Vue and browser                                   |
| Clearing needs `clearable`.                                | Clicking the chosen star clears a normal rating.               | Browser: click, `Space`, `Delete`                 |
| Reset returns to the captured default.                     | Reset leaves the last score, or runs for a canceled reset.     | Vue and browser                                   |
| A refused change is restored.                              | The refused star stays checked.                                | Vue                                               |
| Focus survives a switch to read-only.                      | Focus falls to `body` after a vote.                            | Browser                                           |

Also cover `max` changes, out-of-range and non-finite values, `required`, axe in
every state, hydration, and type fixtures. Review NVDA with Firefox, VoiceOver
with Safari, and VoiceOver on iOS before `stable`.

## Documentation plan

`docs/components/rating.md` with a feedback form, a clearable rating, a
read-only average and a custom mark. Say when to use radio cards or a slider
instead.

## Compatibility and release impact

Additive minor Changesets for both packages.

One difference from the
[proposed shared conventions](../standards/public-api.md): a read-only control
normally stays focusable, and a read-only rating does not. It is a displayed
score, not a field someone needs to reach, and a page may show many of them.
Repository maintainers own this exception and review it before the component
becomes `stable`.

## Open architectural questions

None blocking. The approval of 2026-12-25 covers these choices:

1. Native radios instead of a slider role, so half steps cannot be chosen.
2. Clearing is opt-in.
3. A read-only rating is one image and not a Tab stop, unlike a read-only input.
