# GhostAlertDialog

`GhostAlertDialog` asks the user to confirm one action, such as deleting a
workspace, and runs it. Import it from `@ghostvue/themes` for the default look,
or see [Advanced: headless composition](#advanced-headless-composition).

```vue
<GhostAlertDialog
  title="Delete workspace?"
  description="This removes 12 projects and cannot be undone."
  confirm-label="Delete workspace"
  :action="deleteWorkspace"
>
  <template #trigger>
    <GhostDialogTrigger :as="GhostButton" tone="danger">
      Delete workspace
    </GhostDialogTrigger>
  </template>
</GhostAlertDialog>
```

For another layout, or for a question with three answers such as Save, Discard
and Cancel, build it from the [dialog parts](./dialog.md#alert-dialogs) with
`role="alertdialog"`.

## Delete a workspace {#basic-use}

<GhostExample id="alert-dialog/delete-workspace" />

Give the dialog a question, one sentence about what will happen, and a confirm
button that names the action. There is no "OK" default.

`action` is a function, not an event, because the dialog waits for its result.
Return a promise and the dialog stays open while it is pending:

- a second press on the confirm button does nothing, so nothing is deleted
  twice;
- Cancel, `Escape` and other close controls do nothing, because the action has
  already started;
- your app can still close the dialog with `open`. A result that comes in after
  that is ignored.

The dialog closes when the promise resolves, or right away when the function
returns anything else. A promise that never settles keeps the dialog open, so
give a request its own timeout.

The `trigger` slot is optional. Without it, open the dialog with `v-model:open`.

## When the action fails {#failure}

<GhostExample id="alert-dialog/failed-request" />

When `action` throws or its promise rejects, the dialog stays open and shows
`messages.failed`. Focus stays on the confirm button, so the next press tries
again. `messages.failed` can be a function that gets the error.

The error is not thrown again. The development build logs it as
[`GHOST215`](../warnings.md#ghost215). To report it in production, do that in
your action:

```ts
async function deleteWorkspace() {
  try {
    await api.delete(workspaceId)
  } catch (error) {
    reportError(error)
    throw error // Keeps the dialog open.
  }
}
```

## Type a name to confirm {#type-to-confirm}

<GhostExample id="alert-dialog/type-to-confirm" />

The default slot holds content between the description and the buttons.
`confirmDisabled` blocks the confirm button until your condition is met. Put
`data-autofocus` on a field that has to be filled in, and it gets focus instead
of Cancel. `Enter` in a field does not confirm.

## Delete a row {#table-row}

<GhostExample id="alert-dialog/table-row" />

Focus goes back to the element that opened the dialog, or to the menu's button
when a [dropdown menu](./dropdown-menu.md) item did. An action that removes that
element needs `returnFocus`. It is called on every close, also after Cancel:
return `null` while the opener is still there, and the element to move to when
it is gone.

For a list, put one dialog outside the rows and open it with `v-model:open`.

## Tone and text {#themed-use}

<!-- @generated docs-api:themes/ghost-alert-dialog begin -->

<!-- Source: packages/themes/manifests/ghost-alert-dialog.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostAlertDialog` API, which it forwards:

| Prop   | Type                                | Default    | Description                                               |
| ------ | ----------------------------------- | ---------- | --------------------------------------------------------- |
| `tone` | `'accent' \| 'neutral' \| 'danger'` | `"danger"` | Color of the confirm button. The default omits data-tone. |

<!-- @generated docs-api:themes/ghost-alert-dialog end -->

`tone` is the color of the confirm button. It is `danger` unless you say
otherwise, because most confirmations are for something destructive.

`messages` replaces the built-in English texts: `cancel`, `pending` (announced
while the action runs) and `failed`.

Attributes such as `class` and `id` go to the dialog surface.

Importing from `@ghostvue/themes` loads every style it needs. If you import it
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, `@ghostvue/themes/recipes/button.css`,
`@ghostvue/themes/recipes/dialog.css` and
`@ghostvue/themes/recipes/alert-dialog.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## Accessibility

- The dialog has `role="alertdialog"`, is named by `title` and described by
  `description`.
- Focus starts on Cancel, the button that changes nothing. `Tab` stays inside
  the dialog.
- `Escape` cancels. A press on the backdrop does nothing.
- While the action runs, both buttons are `aria-disabled` and keep their names,
  and `messages.pending` is announced. A failure is announced as an alert, also
  when the same one happens twice.

NVDA and VoiceOver checks have not been done yet. The server never runs the
action.

See the [GhostAlertDialog specification](/specs/alert-dialog) for the complete
contract.

## Advanced: headless composition {#advanced-headless-composition}

`GhostAlertDialog` from `@ghostvue/vue` has the same behavior and no styles. The
surface also has the dialog's `ghost-dialog-content` class, and the backdrop has
`ghost-alert-dialog-overlay`.

<GhostExample id="alert-dialog/headless" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-alert-dialog begin -->

<!-- Source: styling in packages/vue/manifests/ghost-alert-dialog.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component          | Hook                      | Description                                                                                                        |
| ------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `GhostAlertDialog` | `data-part="content"`     | The dialog surface, with class ghost-alert-dialog-content. Consumer attributes land here.                          |
| `GhostAlertDialog` | `data-part="overlay"`     | The backdrop, with class ghost-alert-dialog-overlay.                                                               |
| `GhostAlertDialog` | `data-part="title"`       | Heading with the question.                                                                                         |
| `GhostAlertDialog` | `data-part="description"` | What will happen.                                                                                                  |
| `GhostAlertDialog` | `data-part="body"`        | Wrapper of the default slot, rendered only when it is used.                                                        |
| `GhostAlertDialog` | `data-part="error"`       | Alert that is empty until the action fails.                                                                        |
| `GhostAlertDialog` | `data-part="actions"`     | Wrapper of the two buttons.                                                                                        |
| `GhostAlertDialog` | `data-part="cancel"`      | The cancel button.                                                                                                 |
| `GhostAlertDialog` | `data-part="confirm"`     | The confirm button.                                                                                                |
| `GhostAlertDialog` | `data-state="open"`       | Applied on data-state of the surface while it is open.                                                             |
| `GhostAlertDialog` | `data-state="closed"`     | Applied on data-state of the surface while its exit motion runs.                                                   |
| `GhostAlertDialog` | `data-state="disabled"`   | Applied on data-state of the confirm button while confirmDisabled, and of the cancel button while the action runs. |
| `GhostAlertDialog` | `data-state="loading"`    | Applied on data-state of the confirm button while the action runs.                                                 |
| `GhostAlertDialog` | `data-state="pending"`    | Applied as data-pending on the surface while the action runs.                                                      |

<!-- @generated docs-api:styling/ghost-alert-dialog end -->

## API

<!-- @generated docs-api:vue/ghost-alert-dialog begin -->

<!-- Source: packages/vue/manifests/ghost-alert-dialog.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                                | Default  | Description                                                                                                                                                                                                                                               |
| ----------------- | ----------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action`          | `() => unknown`                     | Required | Runs once on confirm. The dialog closes when it returns, or when the promise it returns resolves, and stays open with `messages.failed` when it throws or rejects. A promise that never settles keeps the dialog open, so give a request its own timeout. |
| `confirmDisabled` | `boolean`                           | `false`  | Blocks confirming, for example until the user has typed a name.                                                                                                                                                                                           |
| `confirmLabel`    | `string`                            | Required | Text of the confirm button. Name the action, such as "Delete workspace".                                                                                                                                                                                  |
| `defaultOpen`     | `boolean`                           | `false`  | Initial open state when `open` is omitted.                                                                                                                                                                                                                |
| `description`     | `string`                            | Required | What will happen. Describes the dialog.                                                                                                                                                                                                                   |
| `messages`        | `Partial<GhostAlertDialogMessages>` | `"{}"`   | Text overrides, merged over the defaults.                                                                                                                                                                                                                 |
| `open`            | `boolean`                           | —        | Controlled open state. Omit to run uncontrolled from `defaultOpen`.                                                                                                                                                                                       |
| `portalTo`        | `GhostPortalTarget`                 | —        | Teleport target of the surface and the backdrop.                                                                                                                                                                                                          |
| `returnFocus`     | `(() => HTMLElement \| null)`       | —        | Resolves the element that receives focus on close, also after Cancel. Return `null` to use the element that had focus when the dialog opened.                                                                                                             |
| `title`           | `string`                            | Required | The question. Names the dialog.                                                                                                                                                                                                                           |

| Event    | Payload | Description                                                                                                                             |
| -------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `cancel` | `void`  | The user pressed Cancel, Escape or another close control in the dialog. Before update:open. Not emitted when the app closes the dialog. |

| Slot      | Slot props         | Description                                                                                  |
| --------- | ------------------ | -------------------------------------------------------------------------------------------- |
| `default` | `pending: boolean` | Optional content between the description and the buttons, such as a field to type a name in. |
| `trigger` | `open: boolean`    | Optional opener, such as a GhostDialogTrigger. Leave it out and open with v-model:open.      |

<!-- @generated docs-api:vue/ghost-alert-dialog end -->
