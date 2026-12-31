---
schemaVersion: 1.0.0
component: GhostEditable
components:
  - GhostEditable
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting the choices listed under "Open architectural questions", after an independent review whose recommended changes were applied. The approved text merged in PR #1088: https://github.com/zprue743/ghostvue/pull/1088. Design approval only; not merge approval of any implementation or release inclusion. On 2026-12-31 zprue743 approved the same text amendment, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-editable.manifest.json
  - packages/themes/manifests/ghost-editable.manifest.json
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
    reason: 'The model is one string; the component takes no consumer collection.'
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

# GhostEditable specification

**Status:** Approved for 0.9.0 on 2026-12-25 and implemented. The manual
screen reader checks are open.

**Related:** [GhostInput](/specs/input), [GhostDataGrid](/specs/data-grid),
whose cell editing rules this control follows for a single value, and
[GhostNumberInput](/specs/number-input).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** the field keeps the size and weight of its text. See
> [Same text while editing](#same-text-amendment).

## Purpose and user problems

`GhostEditable` shows a short text value that turns into a text field in place:
the title of a document, the name of a saved view, the label of a board column.
The user commits or cancels, and the displayed value and the unfinished draft
never mix.

A button, a `GhostInput` and a `v-if` look like enough, but each application
then has to solve the same problems: a commit that runs twice (`Enter`, then the
blur it causes), focus that disappears with the field, `Escape` that also closes
the dialog around it, and a value that changes on the server while someone
types.

## Non-goals

- Multi-line and rich text, and any value other than a string. Table cells use
  `GhostDataGrid`.
- Saving. The application saves after a commit and shows its own pending and
  failed states.
- Asynchronous validation before a commit.
- Conflict resolution. An outside change ends the edit (see
  [Outside changes](#outside-changes)).
- Ordinary form fields. A value that is usually edited should be a visible
  `GhostInput`.

## Public API

```vue
<GhostEditable
  v-model="title"
  label="Project title"
  :validate="(text) => (text.trim() ? undefined : 'Enter a title.')"
/>
```

### Props and configuration

| Prop             | Type                                     | Default  | Contract                                                                                                                                                                |
| ---------------- | ---------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`          | `string`                                 | required | What the value is, for example "Project title". Names the text field and describes the edit button.                                                                     |
| `modelValue`     | `string`                                 | omitted  | Controlled committed value.                                                                                                                                             |
| `defaultValue`   | `string`                                 | `''`     | Initial uncontrolled value and form reset baseline. Captured at setup.                                                                                                  |
| `editing`        | `boolean`                                | omitted  | Controlled edit mode (`v-model:editing`).                                                                                                                               |
| `defaultEditing` | `boolean`                                | `false`  | Initial edit mode when `editing` is omitted.                                                                                                                            |
| `commitOn`       | `'blur' \| 'action'`                     | `'blur'` | `blur`: `Enter` or leaving the field commits. `action`: `Enter` or the Save button commits, Save and Cancel buttons render, and leaving the field keeps the draft open. |
| `placeholder`    | `string`                                 | omitted  | Shown when the value is empty, in both modes.                                                                                                                           |
| `validate`       | `(draft: string) => string \| undefined` | omitted  | Runs on commit. A returned message blocks the commit and is shown.                                                                                                      |
| `invalid`        | `boolean`                                | `false`  | Consumer error state, for example after a refused save. Sets `data-invalid` in both modes and `aria-invalid` on the field.                                              |
| `disabled`       | `boolean`                                | `false`  | The edit button is disabled and the value is not submitted.                                                                                                             |
| `readonly`       | `boolean`                                | `false`  | Shows plain text with no edit button. The value is submitted.                                                                                                           |
| `name` / `form`  | `string`                                 | omitted  | Submits the committed value through one hidden input.                                                                                                                   |
| `messages`       | `Partial<GhostEditableMessages>`         | English  | Text overrides.                                                                                                                                                         |

The themed wrapper adds `size` (`'sm' | 'md' | 'lg'`, default `md`) for the
field and buttons, and `block` (default `false`). The displayed text inherits
its font, so the component fits inside a heading.

```ts
interface GhostEditableMessages {
  edit(label: string): string // "Edit Project title"
  save: string // "Save"
  cancel: string // "Cancel"
  changedElsewhere(label: string): string // "Project title changed. Your edit was not saved."
}
```

`id` and `aria-describedby` go to the element that is rendered: the edit button
in display mode and the field in edit mode. `GhostFieldControl` bindings
therefore work, and the text of a `GhostFieldError` is reachable in both modes.
The binding's `required` has no effect; use `validate`. `maxlength`,
`autocomplete`, `inputmode`, `spellcheck` and native input listeners go to the
field. `class` and `style` go to the root.

### v-model contracts

- `v-model` is the committed string. Typing never emits it. A commit emits
  `update:modelValue` once, and only when the draft differs from the value. The
  draft is not trimmed.
- `v-model:editing` follows the usual controlled rules. If a parent keeps
  `editing` true after a commit or cancel, the field stays open with the current
  value as a new draft. If a parent sets it to false during an edit, the draft
  is discarded, as with a cancel.
- If a controlled parent refuses the new value, the display shows the parent's
  value after the next render.

### Events, callbacks, slots, and exposed methods

- `update:modelValue(value: string)` and `update:editing(editing: boolean)`.
- `cancel({ reason, draft })`, where `reason` is `'user'`, `'changed'` (the
  value changed elsewhere) or `'closed'` (the parent ended the edit, or the
  control became disabled, read-only or unmounted). It fires only when the draft
  differed from the value, so an application can offer to restore it.
- `display` slot with `{ value: string }` replaces the text inside the edit
  button. It must stay non-interactive and contain the value as text, because
  that text is the button's name.
- Exposed: `element` (the edit button or the field, whichever is rendered),
  `focus()`, `edit()`, `commit()` and `cancel()`. `commit()` returns `false`
  when validation blocks it.

## State model

| From    | Event                                                        | To      | Emits                                                   |
| ------- | ------------------------------------------------------------ | ------- | ------------------------------------------------------- |
| Display | Activate the edit button, or `edit()`                        | Editing | `update:editing(true)`                                  |
| Editing | Commit, draft valid                                          | Display | `update:modelValue` if changed, `update:editing(false)` |
| Editing | Commit, draft invalid                                        | Editing | Nothing. The message is shown.                          |
| Editing | `Escape`, or the Cancel button                               | Display | `update:editing(false)`, and `cancel` if changed        |
| Editing | The value changes elsewhere, or disabled or read-only is set | Display | `update:editing(false)`, and `cancel` if changed        |

The control going away counts as leaving the field. If it unmounts, or a popover
or dialog around it closes, `commitOn="blur"` commits a changed valid draft
once, and an invalid draft or `commitOn="action"` reports `cancel` with the
reason `'closed'`. The result is the same in every browser, with or without a
closing animation.

An edit ends once. The blur caused by closing the field after `Enter`, `Escape`
or a button never commits a second time. Moving to another window or tab is not
leaving the field.

### Outside changes

The rule is the one [GhostDataGrid](/specs/data-grid) uses for a cell. If the
committed value becomes a different string during an edit, the edit ends,
nothing is emitted for the model, `cancel` reports the lost draft, and
`messages.changedElsewhere` is announced. If the user had not changed the text
yet, the field stays open, takes the new value and announces nothing. Setting
the same string again never disturbs an edit.

### Loading, empty, disabled, read-only, and error states

An empty value shows `placeholder`, else the label, in the edit button. After a
blocked commit the field stays open with the draft, `aria-invalid="true"` and
the message. The message clears on the next edit of the text. With
`commitOn="blur"`, leaving an invalid draft does not pull focus back. `disabled`
wins over `readonly`.

### Async behavior

None. An application that saves on `update:modelValue` and fails can set the old
value again and offer a retry.

## Accessibility contract

### Semantics and relationships

- The root is a `<span>`, so the control is valid inside a heading, table cell
  or paragraph.
- Display mode renders one native `<button type="button">`. Its name is its
  visible text: the value, or the placeholder when the value is empty.
  `messages.edit` is its description. Speech input can therefore use the visible
  words, and a heading around the control keeps the title as its name.
- Edit mode renders a native text input named by `label`. The error message is
  linked with `aria-describedby`, merged with ids the consumer passes.
- Save and Cancel are native buttons after the field in reading order.
- One polite live region reports a blocked commit and an outside change.

### Keyboard interaction

| Focus        | Key                 | Result                                                             |
| ------------ | ------------------- | ------------------------------------------------------------------ |
| Edit button  | `Enter` / `Space`   | Opens the field with its text selected.                            |
| Field        | `Enter`             | Commits. Always prevented, so it never submits an owning form.     |
| Field        | `Escape`            | Cancels. Prevented, so a surrounding dialog or popover stays open. |
| Field        | `Tab` / `Shift+Tab` | Native order. With `commitOn="blur"`, leaving commits.             |
| Save, Cancel | `Enter` / `Space`   | Commits or cancels.                                                |
| Save, Cancel | `Escape`            | Cancels, as in the field.                                          |

Keys that belong to an active IME composition are left alone, including the
legacy `keyCode` 229 case.

### Focus behavior

Opening moves focus into the field. A commit or cancel by key or button returns
focus to the edit button. A commit by leaving the field keeps focus where the
user put it, including when they press another control. When an outside change
or a parent ends the edit while focus is inside, focus returns to the edit
button, or to the root (`tabindex="-1"`) when the control became disabled or
read-only. Rendering with `defaultEditing` does not take focus on page load.

### Assistive technology expectations

The button reads "Q3 launch, button, Edit Project title". After a commit, focus
returns to the button and its new name confirms the value, so success has no
separate announcement.

## Rendering and customization

Class `ghost-editable`. Parts `root`, `trigger`, `display`, `input`, `save`,
`cancel` and `error`. Attributes `data-state="display" | "editing"`,
`data-empty`, `data-invalid`, `data-disabled` and `data-readonly`. The themed
trigger shows an edit affordance that does not depend on hover, so touch users
see it too.

## Environment behavior

### SSR and hydration

Display mode is plain markup from the value. `defaultEditing` renders the field
on the server with the same draft.

### Mobile and touch

One tap opens the field; no double tap is used. The field keeps a font size of
at least 16 CSS pixels with a coarse pointer, so iOS does not zoom.
`enterkeyhint` is `done`.

## Performance

One button or one input is mounted at a time. There are no document listeners
other than form reset.

## Composition

Uses `useControllableState` for both models, `useNativeFormReset`, `useGhostId`
and the shared IME check. Form reset follows the
[GhostInput policy](/specs/input#v-model-contracts) and first closes an open
edit without committing. The themed field uses the `GhostInput` recipe tokens.

## Test plan

| Guarantee                                   | A violation looks like                                                | Evidence                                                                  |
| ------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| An edit commits at most once.               | `Enter` emits, then the closing blur emits again.                     | Browser in three engines, both `commitOn` modes                           |
| Cancel restores the committed value.        | `Escape` leaves the draft on display or commits it on blur.           | Browser                                                                   |
| A stale draft is never committed silently.  | The value changes from A to C while the user types B, and B is saved. | Vue: changed and unchanged draft, equal value                             |
| Focus returns to the display control.       | Focus falls to `body` after `Enter` or `Escape`.                      | Browser: `toBeFocused()`                                                  |
| Leaving by pointer keeps the user's target. | Clicking another button commits but focuses the edit button.          | Browser                                                                   |
| `Escape` cancels only the edit.             | A dialog around the field closes.                                     | Browser, inside `GhostDialog` and `GhostPopover`                          |
| Going away has one result.                  | Whether the draft is saved depends on the popover's closing motion.   | Browser: outside press and `v-if`, with and without motion, three engines |
| The visible text names the button.          | "Click Untitled" finds nothing when the value is empty.               | Browser: accessible name, empty and inside a heading                      |
| An invalid draft is kept and explained.     | The draft is lost, or an empty title is saved.                        | Browser: `aria-invalid`, description                                      |

Also cover controlled refusal of both models, IME `Enter` and `Escape`, form
submit and reset during an edit, axe in both modes and with an error, hydration,
and type fixtures. Review NVDA with Firefox and VoiceOver with Safari before
`stable`.

## Documentation plan

`docs/components/editable.md` with a page title in a heading, a form field with
Save and Cancel, validation, and a failed save that restores the draft from the
`cancel` event or the application's own copy.

## Compatibility and release impact

Additive minor Changesets for both packages.

One difference from the
[proposed shared conventions](../standards/public-api.md): a read-only control
normally stays focusable, and read-only editable text does not, because it is
then ordinary text. Repository maintainers own this exception and review it
before the component becomes `stable`.

## Open architectural questions

None blocking. The approval of 2026-12-25 covers these choices:

1. Leaving the field saves by default. `commitOn="action"` is the explicit mode.
2. An outside change ends the edit and reports the draft, as the data grid does.
3. Single-line text only.

## Same text while editing (approved) {#same-text-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457), and implemented in
> [PR #1468](https://github.com/zprue743/ghostvue/pull/1468), which limits the rule about the content below to a text of one line.
> Where the text above differs, this section replaces it.

A title of 24px in bold turns into 14px regular while one edits it. The displayed text inherits its
font, the field does not. This changes the themed recipe:

- The field inherits font size, weight and line height from the place it stands in, as the displayed text does. The font size is
  at least 16px with a coarse pointer, as in [Mobile and touch](#mobile-and-touch).
- `size` still sets the padding, the minimum height and the buttons. The field is taller than that minimum when its text needs it.
- Opening and closing the field does not move the content below a text of one line. A text that wraps becomes a field
  of one line, as before.

| Must hold                                                                            | Would break it         | Evidence                                    |
| ------------------------------------------------------------------------------------ | ---------------------- | ------------------------------------------- |
| In a heading the text has the same computed size and weight before and while editing | The title shrinks      | Browser test in `h1`, `h2` and a table cell |
| The content below a text of one line stays in place at each size                     | The page jumps by 10px | Browser test of the next element's position |
| With a coarse pointer a 14px text is edited at 16px                                  | iOS zooms in           | Browser test with touch emulated            |

**Compatibility.** Minor for `@ghostvue/themes`. Where the text around the field is larger or smaller than the control's own font size, the field now follows it.
