# GhostFormErrorSummary

`GhostFormErrorSummary` lists every error of a [`GhostForm`](./form.md) after a
failed submit and takes focus. Each entry is a link to its field. Import it from
`@ghostvue/themes` for the default look, or from `@ghostvue/vue` for headless use.

<GhostExample id="form-error-summary/profile" />

This form starts with the errors that a server sent back. Submit it, and focus moves
to the list.

## Basic use

Put it first in the form:

```vue
<GhostForm :schema :values @submit="save">
  <GhostFormErrorSummary />
  <GhostField name="email">…</GhostField>
  <GhostField name="billing.postalCode">…</GhostField>
</GhostForm>
```

It renders nothing while there is no error. After a failed submit it lists the
form's own errors first, then the fields in page order, in the words that
[`GhostFieldError`](./field.md) shows. Keep the field errors: the summary doesn't
replace them. Correcting a field removes its entry, and the last correction removes
the summary.

It also works in a form built with [`useGhostForm`](./form.md#advanced-headless-composable).
It must be in a component below the one that calls the composable.

Importing it from `@ghostvue/themes` loads every style it needs. If you import it
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/form-error-summary.css`.
See [which import each recipe needs](/themes/default#recipe-imports).

### When to use it

Use it on a form that is longer than one screen, or that can show several errors at
once. A form with one or two fields doesn't need it, because `GhostForm` already
moves focus to the first field with an error.

### Heading

`headingLevel` sets the level of the title, which is 2. The title says "There is a
problem". Pass your own with `messages`:

```vue
<GhostFormErrorSummary
  :heading-level="3"
  :messages="{ title: (count) => `Fix ${count} fields` }"
/>
```

## Fields that are not shown

A field can be out of sight, such as in another tab or step. Listen to `select`,
which fires when someone presses an entry, and show the field:

<GhostExample id="form-error-summary/tabs" />

The summary waits for the next update and then focuses the field. If showing it
takes longer, for example after a transition, move focus yourself:

```ts
async function openStep({ item, preventDefault }) {
  preventDefault()
  await goToStepOf(item.path)
  summary.value?.focusItem(item.path)
}
```

An entry whose field isn't on the page has nothing to link to. It is a button when
you listen to `select`, and plain text when you don't. A field with only disabled
controls gets the same treatment. When a press ends with nothing to focus,
development logs [`GHOST174`](../warnings.md#ghost174).

An error on a path without a field of its own, such as `tags.1`, leads to the
closest field above it, here `tags`. A [`GhostFieldset`](./fieldset.md) with a
`name` works the same way.

## Server errors

Errors that you report with `setFieldErrors` or `setFormErrors` join the list:

<GhostExample id="form-error-summary/server-error" />

Pass the request to `waitUntil`. When it ends with errors, the summary takes focus,
unless the person has moved to something outside the form.

A form error that you set before the first submit, such as "The link has expired",
is listed at once. A field error waits for the first submit.

## Keep focus on the first field

With `:focus-on-submit="false"` the summary still lists the errors, and the form
moves focus to the first field with an error. Set `:focus-invalid-on-submit="false"`
on the form to turn off both.

## Advanced: headless use

<GhostExample id="form-error-summary/headless" />

The default slot replaces the list and keeps the group and its title. It receives
`items` and `focusItem`:

```vue
<GhostFormErrorSummary v-slot="{ items }">
  <p>{{ items.length }} fields need your attention.</p>
</GhostFormErrorSummary>
```

### Component refs

The ref exposes `element`, `focus()` and `focusItem(path)`. `element` is `null`
while nothing is listed. To focus errors that came with the page, call `focus()` in
`onMounted`.

### Styling hooks

<!-- @generated docs-api:styling/ghost-form-error-summary begin -->

<!-- Source: styling in packages/vue/manifests/ghost-form-error-summary.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component               | Hook                | Description                                                         |
| ----------------------- | ------------------- | ------------------------------------------------------------------- |
| `GhostFormErrorSummary` | `data-part="root"`  | The group. It can take focus and is not a Tab stop.                 |
| `GhostFormErrorSummary` | `data-part="title"` | The heading.                                                        |
| `GhostFormErrorSummary` | `data-part="list"`  | The list of entries.                                                |
| `GhostFormErrorSummary` | `data-part="item"`  | One entry.                                                          |
| `GhostFormErrorSummary` | `data-part="link"`  | The link or button of an entry. Omitted for an entry in plain text. |

<!-- @generated docs-api:styling/ghost-form-error-summary end -->

## API

<!-- @generated docs-api:vue/ghost-form-error-summary begin -->

<!-- Source: packages/vue/manifests/ghost-form-error-summary.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop            | Type                                                             | Default | Description                                                                                             |
| --------------- | ---------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| `focusOnSubmit` | `boolean`                                                        | `true`  | The summary takes focus when a submit ends with errors. False leaves the focus rule of GhostForm alone. |
| `headingLevel`  | `GhostFormErrorSummaryHeadingLevel` `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `2`     | Level of the native heading around the title.                                                           |
| `messages`      | `Partial<GhostFormErrorSummaryMessages>`                         | —       | Localized text: title(count) returns the heading. The default is There is a problem.                    |

| Event    | Payload                              | Description                                                                                                           |
| -------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `select` | `GhostFormErrorSummarySelectPayload` | An entry with a path is activated, before focus moves. Show the field here. preventDefault() keeps focus where it is. |

| Slot      | Slot props                                                                            | Description        |
| --------- | ------------------------------------------------------------------------------------- | ------------------ |
| `default` | `focusItem: (path: string) => boolean`, `items: readonly GhostFormErrorSummaryItem[]` | Replaces the list. |

<!-- @generated docs-api:vue/ghost-form-error-summary end -->

<!-- @generated docs-api:themes/ghost-form-error-summary begin -->

<!-- Source: packages/themes/manifests/ghost-form-error-summary.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostFormErrorSummary` API, which it forwards.

<!-- @generated docs-api:themes/ghost-form-error-summary end -->

Each entry in `items` has these members:

| Member     | Type                  | Description                                                    |
| ---------- | --------------------- | -------------------------------------------------------------- |
| `path`     | `string \| null`      | Dot path of the error, or `null` for an error of the form      |
| `message`  | `string`              | First message, which is the text of the entry                  |
| `messages` | `readonly string[]`   | Every message of the path                                      |
| `href`     | `string \| undefined` | `#id` of the control, or `undefined` when no enabled one shows |

The payload of `select` has `item` and `preventDefault()`.

## Accessibility

- The summary is a group named by its heading. It can take focus but is not a Tab
  stop. <kbd>Tab</kbd> goes from it to the first entry.
- <kbd>Enter</kbd> on an entry focuses its field. The page address doesn't change.
- Later edits never move focus. If the entry with focus goes away, focus moves to
  the summary, or to the field when the summary is gone too.
- When the summary doesn't take focus, it announces new errors that no field shows,
  such as the form's own. The other errors are announced by their field.
- Errors that are there when the page loads are neither focused nor announced.

NVDA with Firefox and VoiceOver with Safari checks have not been recorded yet. See
the [form error summary specification](/specs/form-error-summary) for the full
contract.
