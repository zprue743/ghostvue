# GhostTagsInput

Use `GhostTagsInput` to enter and remove a small collection of strings. The
themed component comes from `@ghostvue/themes`. Import the headless component
from `@ghostvue/vue` to supply your own styling.

## Save project labels

<GhostExample id="tags-input/project-labels" />

Type **urgent**, press Enter, then select **Save project**.
`new FormData(form).getAll('labels')` returns `['frontend', 'urgent']`. An
unfinished draft stays visible when you leave the field and is excluded from
submission. **Reset labels** clears the draft and requests the initial tags
again. An editable required field with zero committed tags blocks native
submission even if its draft contains text.

## Add several tags

<GhostExample id="tags-input/headless-field" />

The default commits only with Enter. Configure `:delimiters="[',', ';']"` to
commit with those keys at the end of the entry or split pasted text. A pasted
list with one tag per line is always split, also without delimiters. Trimmed,
case-sensitive duplicates are skipped. Paste adds all new tags in one update.
The `tag` slot can format the displayed string. Keep its contents
non-interactive so the built-in remove button handles activation and focus.

## Limit or change what people enter

<GhostExample id="tags-input/label-rules" />

There are no props for a maximum, a length rule or a spelling. Decide in your
own update handler which array you keep, and show the reason as a field error.
The field looks at the list you keep: if it holds a new tag, the entry is
cleared and the tag is announced as you spelled it. If it holds no new tag, the
entry stays in place so that people can correct it.

For suggestions while typing, use a [GhostCombobox](/components/combobox) with
`multiple`.

## Show imported tags

<GhostExample id="tags-input/read-only" />

Read-only fields keep the text entry focusable and include committed tags in
the form. Disabled fields skip focus, editing, and submission. The nearest
native disabled fieldset applies the same rules, including the first legend
exception. In a themed field neither state shows the `placeholder`, because
nothing can be added, and a text entry without text takes no row of its own.

## Size {#size}

Set `size` to `sm`, `md` (the default) or `lg` on the themed `GhostTagsInput`:

```vue-html
<GhostTagsInput size="sm" aria-label="Labels" />
```

With one row of tags, or none, the field is as tall as a `GhostInput` of the same size.
Each further row makes it one tag row taller. On touch screens the remove buttons are
44px, so a field with tags is taller than an input there. The field always fills its
container.

## Keyboard and focus

Tab enters the text input. On an empty entry, Backspace or the arrow toward
the tags focuses the last remove button. Use Left and Right (reversed in RTL)
to move through the buttons and back to the input. On a button, Home goes to
the first tag and End returns to the input. Enter, Space, Backspace, or Delete
removes the focused tag. Focus goes to the next tag, then the previous tag or
the entry when there are no tags left. Tab and Shift+Tab leave the widget.
Escape, Up, and Down retain their native behavior.

## Forms, labels, and localization

- Pass `id`, `form`, input attributes such as `placeholder`, and `aria-*` to
  the native text entry. The `form` attribute also sets the owner of the
  hidden inputs. Class and style apply to the root. Give the entry a visible
  label, for example through [GhostField](/components/field).
- Use `v-model` for controlled tags and replace the array when updating it.
  The component emits one fresh proposal per action. The current parent value
  determines which tags render and submit. Pass `defaultValue` to set the
  captured reset baseline in either mode.
- Tags can load after the field. When `v-model` gets its array later, the field
  shows it without an update or an announcement, and keeps the draft and focus.
  Start with `ref<string[]>([])` instead of an empty ref, so that development
  does not warn about a [change of control](/warnings#ghost001). Pass `[]`, not
  `undefined`, to empty the field.
- To catch an entry that was never added, read `element.value` of the template
  ref in your submit handler. Leaving the field does not add it.
- The template ref also has `focus()` and `blur()` for the text entry. `blur()`
  keeps an unfinished entry and sends no update, like leaving with Tab. Keyboard
  users then have no focused element, so when there is a next control, focus that
  one instead.
- Use `messages` to localize remove-button names, accepted additions, removals,
  duplicates, and the required validation message. Overrides can change while
  the field is mounted.
- Style the `root`, `list`, `tag`, `remove`, `input`, and `status` parts. The
  root exposes `data-disabled`, `data-readonly`, and `data-invalid`.

## Styling hooks

<!-- @generated docs-api:styling/ghost-tags-input begin -->

<!-- Source: styling in packages/vue/manifests/ghost-tags-input.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component        | Hook                       | Description                            |
| ---------------- | -------------------------- | -------------------------------------- |
| `GhostTagsInput` | `data-part="root"`         | Widget container.                      |
| `GhostTagsInput` | `data-part="list"`         | List of committed tags.                |
| `GhostTagsInput` | `data-part="tag"`          | A committed tag.                       |
| `GhostTagsInput` | `data-part="remove"`       | Native remove button.                  |
| `GhostTagsInput` | `data-part="input"`        | Native text input.                     |
| `GhostTagsInput` | `data-part="status"`       | Persistent polite status region.       |
| `GhostTagsInput` | `data-disabled` (presence) | The field is disabled.                 |
| `GhostTagsInput` | `data-readonly` (presence) | The field is read-only.                |
| `GhostTagsInput` | `data-invalid` (presence)  | The consumer marked the field invalid. |

<!-- @generated docs-api:styling/ghost-tags-input end -->

## API reference

<!-- @generated docs-api:vue/ghost-tags-input begin -->

<!-- Source: packages/vue/manifests/ghost-tags-input.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                              | Default | Description                                           |
| -------------- | --------------------------------- | ------- | ----------------------------------------------------- |
| `defaultValue` | `readonly string[]`               | `"[]"`  | Initial uncontrolled tags and reset baseline.         |
| `delimiters`   | `readonly (',' \| ';')[]`         | `"[]"`  | Optional typed and pasted separators.                 |
| `disabled`     | `boolean`                         | `false` | Disables editing, focus and submission.               |
| `invalid`      | `boolean`                         | `false` | Consumer-owned invalid state.                         |
| `messages`     | `Partial<GhostTagsInputMessages>` | —       | Localized button, announcement and validation text.   |
| `modelValue`   | `readonly string[]`               | —       | Controlled committed tags.                            |
| `name`         | `string`                          | —       | Repeated native form field name.                      |
| `readonly`     | `boolean`                         | `false` | Prevents edits while preserving focus and submission. |
| `required`     | `boolean`                         | `false` | Requires a committed tag while editable.              |

| Slot  | Slot props      | Description                                                      |
| ----- | --------------- | ---------------------------------------------------------------- |
| `tag` | `value: string` | Formats tag text while the component retains its remove control. |

<!-- @generated docs-api:vue/ghost-tags-input end -->

<!-- @generated docs-api:themes/ghost-tags-input begin -->

<!-- Source: packages/themes/manifests/ghost-tags-input.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostTagsInput` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                      |
| ------ | ---------------------- | ------- | -------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control size. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-tags-input end -->

See the [approved behavior specification](/specs/tags-input).
