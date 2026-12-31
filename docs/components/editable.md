# GhostEditable

`GhostEditable` shows a short text that turns into a text field in place: the
title of a page, the name of a saved view, the label of a column. Import it from
`@ghostvue/themes` for the pencil and the styled field.

## Edit a page title {#themed-use}

<GhostExample id="editable/page-title" />

```vue
<h2>
  <GhostEditable
    v-model="title"
    label="Project title"
    :validate="(text) => (text.trim() ? undefined : 'Enter a title.')"
  />
</h2>
```

`label` says what the value is. It names the text field and describes the edit
button. The button's own name is the text people see, so a heading around it
keeps the title as its name.

`v-model` is the saved text. Typing does not change it. `Enter` or leaving the
field saves, and `Escape` restores the old text. The text is saved as typed, so
trim it yourself if you need to.

The text takes its font from the element around it, and keeps it while someone
edits. On touch screens the field uses at least 16px, so that phones do not zoom
in. `size` sets the padding and the smallest height of the field, and the
buttons. Native attributes such as `maxlength` and `autocomplete` go to the
field, and `class` goes to the root.

## Refuse a value {#validation}

`validate` runs before each save. Return a message to refuse the draft. The
field stays open with the text, shows the message and announces it. The message
goes away when the text changes. For rules that need the server, save first and
handle the refusal, as in [a failed save](#failed-save).

## Wait for a Save button {#save-and-cancel}

<GhostExample id="editable/form-field" />

With `commit-on="action"`, leaving the field keeps the draft open, and people
finish with the Save or Cancel button, `Enter` or `Escape`. Use it when saving by
accident would be a problem.

Inside a [GhostField](./field.md), bind the field's slot props as this example
does. The form submits the saved text under `name`, never an unfinished draft,
and a reset closes the field and returns to `defaultValue`. `required` has no
effect here, so use `validate`.

## When saving fails {#failed-save}

<GhostExample id="editable/failed-save" />

The component does not save anything itself. Save when `update:modelValue`
arrives. If the server refuses, set the old text again, set `invalid`, and offer
to try again with the text you kept.

If the value changes while someone is typing, for example from another person's
edit, the field closes, shows the new value and announces that the edit was not
saved. The `cancel` event then carries the lost text, so you can offer it back:

```vue
<GhostEditable
  v-model="title"
  label="Project title"
  @cancel="({ reason, draft }) => reason !== 'user' && offerDraft(draft)"
/>
```

| `reason`  | What ended the edit                                                                   |
| --------- | ------------------------------------------------------------------------------------- |
| `user`    | `Escape` or the Cancel button                                                         |
| `changed` | The value changed elsewhere                                                           |
| `closed`  | Your app closed the field, or the control became disabled, read-only or left the page |

`cancel` fires only when the text differed from the saved value.

## In a popover or dialog {#inside-overlays}

<GhostExample id="editable/inside-overlays" />

`Escape` ends the edit first, and a second press closes the overlay. Closing the
overlay during an edit counts as leaving the field: it saves a valid draft, or
with `commit-on="action"` reports it through `cancel`.

## Open it from your code {#controlled-editing}

`v-model:editing` controls the field, for example from a Rename menu item. A
template ref also has `edit()`, `commit()` and `cancel()`. `commit()` returns
`false` when `validate` refuses the text. `defaultEditing` starts open without
taking focus.

## Translate it {#translate}

```vue
<GhostEditable
  v-model="title"
  :label="t('project.title')"
  :messages="{
    edit: (label) => t('editable.edit', { label }),
    save: t('editable.save'),
    cancel: t('editable.cancel'),
    changedElsewhere: (label) => t('editable.changed', { label }),
  }"
/>
```

## Keyboard and screen readers {#keyboard-and-screen-readers}

| Focus          | Key                 | Result                                             |
| -------------- | ------------------- | -------------------------------------------------- |
| Edit button    | `Enter` / `Space`   | Opens the field with its text selected             |
| Field          | `Enter`             | Saves. Never submits the form around it            |
| Field          | `Tab` / `Shift+Tab` | Moves on, and saves unless `commit-on` is `action` |
| Field, buttons | `Escape`            | Restores the old text                              |
| Save, Cancel   | `Enter` / `Space`   | Saves or cancels                                   |

- A screen reader reads the button as "Q3 launch plan, button, Edit Project
  title". After a save, focus returns to it, so the new text is read.
- Read-only text has no button and is not a Tab stop.
- On touch screens one tap opens the field, and every target is at least 44
  pixels high.

NVDA with Firefox, and VoiceOver with Safari, have not been checked by hand yet.
See the [GhostEditable specification](/specs/editable) for the full contract.

## When not to use it

- **For a value people usually change**, such as a settings form. Show a
  [GhostInput](./input.md).
- **For table cells.** Use [GhostDataGrid](./data-grid.md).
- **For long or formatted text.** Use [GhostTextarea](./textarea.md).

## Advanced: headless use {#advanced-headless-use}

<GhostExample id="editable/headless" />

`GhostEditable` from `@ghostvue/vue` renders the same elements without styles.
The `display` slot replaces the text in the button. Keep the value in it as text,
because that text is the button's name, and add nothing people can click.

## Styling hooks

<!-- @generated docs-api:styling/ghost-editable begin -->

<!-- Source: styling in packages/vue/manifests/ghost-editable.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                       | Description                                                                                                 |
| --------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `GhostEditable` | `data-part="root"`         | The span around everything. Holds focus when an edit ends because the control became disabled or read-only. |
| `GhostEditable` | `data-part="trigger"`      | The edit button. Absent in edit mode and when read-only.                                                    |
| `GhostEditable` | `data-part="display"`      | The visible text: the value, the display slot, or the placeholder.                                          |
| `GhostEditable` | `data-part="input"`        | The text field. Present in edit mode.                                                                       |
| `GhostEditable` | `data-part="save"`         | Save button. Present in edit mode with commitOn="action".                                                   |
| `GhostEditable` | `data-part="cancel"`       | Cancel button. Present in edit mode with commitOn="action".                                                 |
| `GhostEditable` | `data-part="error"`        | The message that validate returned.                                                                         |
| `GhostEditable` | `data-state="display"`     | The value is shown.                                                                                         |
| `GhostEditable` | `data-state="editing"`     | The field is open.                                                                                          |
| `GhostEditable` | `data-empty` (presence)    | The value is empty or only spaces.                                                                          |
| `GhostEditable` | `data-invalid` (presence)  | The invalid prop is set, or validate blocked a commit.                                                      |
| `GhostEditable` | `data-disabled` (presence) | The disabled prop is set.                                                                                   |
| `GhostEditable` | `data-readonly` (presence) | The readonly prop is set.                                                                                   |

<!-- @generated docs-api:styling/ghost-editable end -->

## API

<!-- @generated docs-api:vue/ghost-editable begin -->

<!-- Source: packages/vue/manifests/ghost-editable.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                                         | Default  | Description                                                            |
| ---------------- | -------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| `commitOn`       | `GhostEditableCommitOn` `'action' \| 'blur'` | `"blur"` | Whether leaving the field commits, or only Enter and the Save button.  |
| `defaultEditing` | `boolean`                                    | `false`  | Initial edit mode when `editing` is omitted.                           |
| `defaultValue`   | `string`                                     | `""`     | Initial uncontrolled value and form reset baseline. Captured at setup. |
| `disabled`       | `boolean`                                    | `false`  | Disables the edit button. The value is not submitted.                  |
| `editing`        | `boolean`                                    | —        | Controlled edit mode.                                                  |
| `form`           | `string`                                     | —        | Id of an external form.                                                |
| `invalid`        | `boolean`                                    | `false`  | Error state of the app, for example after a refused save.              |
| `label`          | `string`                                     | Required | What the value is, for example "Project title". Names the text field.  |
| `messages`       | `Partial<GhostEditableMessages>`             | —        | Text overrides.                                                        |
| `modelValue`     | `string`                                     | —        | Controlled committed value.                                            |
| `name`           | `string`                                     | —        | Submits the committed value under this form field name.                |
| `placeholder`    | `string`                                     | —        | Shown when the value is empty, in both modes.                          |
| `readonly`       | `boolean`                                    | `false`  | Shows plain text without an edit button. The value is submitted.       |
| `validate`       | `((draft: string) => string \| undefined)`   | —        | Runs on commit. A returned message blocks the commit and is shown.     |

| Event    | Payload                     | Description                                                                                                      |
| -------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `cancel` | `GhostEditableCancelDetail` | An edit ended without a commit and the draft differed from the value. `reason` is 'user', 'changed' or 'closed'. |

| Slot      | Slot props      | Description                                                                                                                              |
| --------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `display` | `value: string` | Replaces the text inside the edit button. Keep the value in it as text, because that text names the button, and add nothing interactive. |

<!-- @generated docs-api:vue/ghost-editable end -->

<!-- @generated docs-api:themes/ghost-editable begin -->

<!-- Source: packages/themes/manifests/ghost-editable.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostEditable` API, which it forwards:

| Prop    | Type                   | Default | Description                                                                                                               |
| ------- | ---------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------- |
| `size`  | `'sm' \| 'md' \| 'lg'` | `"md"`  | Padding and smallest height of the field, and size of the buttons. The text keeps the font around it, also while editing. |
| `block` | `boolean`              | `false` | Fills the available width.                                                                                                |

<!-- @generated docs-api:themes/ghost-editable end -->
