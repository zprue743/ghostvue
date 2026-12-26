# Themed sizes, full width and tones (specification)

**Status:** approved by @zprue743 on 2026-12-26, as written in
[PR #1210](https://github.com/zprue743/ghostvue/pull/1210); target 0.9.0. Not
implemented yet. Design approval only.

**Related:** the shared rules for
[size and block](../standards/public-api.md#convention-size-block) and
[tone and variant](../standards/public-api.md#convention-tone-variant).

## Problem

A few themed controls have no `size`, one has a fixed width, and some components
have more tones than others. An app builder who puts them in one row sees different
heights. This page lists every gap, says which ones are closed, and points to the
contracts. It changes no shared rule.

## Sizes {#sizes}

| Control                                          | Today                            | Decision                                                                                                                                               |
| ------------------------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GhostDatePickerInput`, `GhostDatePickerTrigger` | Always `md`                      | **Add** `size`. [Contract](/specs/date-picker#date-picker-size-amendment)                                                                              |
| `GhostTimePickerTrigger`                         | Always `md` beside a sized input | **Add** `size`, in the same contract                                                                                                                   |
| `GhostTagsInput`                                 | One size, taller than inputs     | **Fix** the height and **add** `size`. [Contract](/specs/tags-input#tags-input-0-9-0-amendment)                                                        |
| `GhostCombobox`                                  | Has `size`                       | Nothing                                                                                                                                                |
| `GhostCheckboxGroup`                             | None                             | Not now. The group draws no control. Each `GhostCheckbox` has a `size`                                                                                 |
| `GhostField`                                     | None                             | Not now. Label and help text are the same beside controls of every size, so a form reads as one                                                        |
| `GhostFileUpload`                                | None                             | Not now. The drop zone fills its container and is not in a row with other controls. For a small upload button, the app styles the trigger with a class |
| `GhostBadge` `lg`                                | `sm`, `md`                       | Not now. A badge sits inside text. The shared rule records it as an exception                                                                          |
| `GhostDataTable` `lg`                            | `sm`, `md`                       | Not now. The size is row density, and the `spacious` density already makes rows taller                                                                 |

Density still works on its own: every size reads `control.size.*`, which
`data-ghost-density` changes.

## Full width {#full-width}

`block` is for a control that is as wide as its content.

| Control                                     | Today                  | Decision                                                                                                               |
| ------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `GhostDatePickerInput`                      | As wide as a date      | **Add** `block`. [Contract](/specs/date-picker#date-picker-size-amendment)                                             |
| `GhostTextarea`, `GhostTagsInput`           | Fill their container   | Nothing. `block` would do nothing                                                                                      |
| `GhostSegmentedControl`, `GhostToggleGroup` | As wide as their items | Not now. A line of CSS in the app stretches them, as the [segmented control page](/components/segmented-control) shows |
| `GhostCombobox`                             | Fills its container    | Nothing, as its [approved contract](/specs/combobox#combobox-size) says                                                |

The [shared rule](../standards/public-api.md#convention-size-block) says that
`Combobox`, `DatePicker` and `TagsInput` have neither prop. The pull request that
builds the two contracts corrects that sentence.

## Tones {#tones}

No component gets a new tone.

- **`success` and `warning` on Button, Link, Checkbox, Switch, Slider and Spinner:
  not now.** They say how something is going. A control says what happens when it is
  used, and a green button beside a blue one says nothing more. The components that
  report a status, `GhostBadge`, `GhostTag`, `GhostInlineAlert`, `GhostProgress` and
  `GhostToast`, have all five tones, and an app can put one of them beside a control.
- **`info`: not now.** The shared rule is `neutral`. A sixth tone needs new tokens in
  every palette and mode, and in most palettes it would look like `accent`.
- **Fix, a comment only.** The description of `GhostBadgeTone` says that `success` and
  `warning` exist only on Badge. That was true before 0.4.0. It is corrected with the
  next change to Badge.

Three contrast gaps were found on the way. None needs a tone:
[the reduced-motion pulse of Progress](/specs/progress#progress-reduced-motion),
[colored content in a loading button](/specs/button#button-loading-content) and
[transparent buttons in solid alerts](/specs/inline-alert#inline-alert-close).

## Behavior and evidence

The contracts carry their own tables. These hold across them:

| Must hold                                                                       | Would break it                                    | Evidence                                                                            |
| ------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A row of controls with the same `size` has one height, at each size and density | A date picker is taller than the select beside it | The size parity browser fixture, with date picker, time picker and tags input added |
| `size` and `block` take the same values everywhere                              | `size="small"` compiles on one control            | `GhostControlSizeConsumer.vue`, with the new parts added                            |
| `tone="info"`, and `tone="success"` on a control, stay type errors              | A new tone slips in with a refactor               | Type tests                                                                          |

## Cost

About 0.4 kB in the all-in theme, script and CSS, gzipped (estimate), and nothing in
`@ghostvue/vue`.
