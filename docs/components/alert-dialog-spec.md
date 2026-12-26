---
schemaVersion: 1.0.0
component: GhostAlertDialog
components:
  - GhostAlertDialog
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting its decisions as written, after an independent review whose changes were applied. The specification was merged in PR #1086: https://github.com/zprue743/ghostvue/pull/1086. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-alert-dialog.manifest.json
  - packages/themes/manifests/ghost-alert-dialog.manifest.json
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

# GhostAlertDialog specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` by zprue743 on 2026-12-25, with the
> [decisions](#alert-dialog-decisions) as written. Design approval only.

## Purpose and user problems

`GhostAlertDialog` asks the user to confirm one action before it happens, such as
deleting a workspace, and runs that action.

[`GhostDialogContent`](/specs/dialog) with `role="alertdialog"` already has the
right semantics: it is announced as an alert dialog, a press outside does not
close it, and a missing description is reported. **That stays, and this
component adds no second dialog implementation.** What it does not cover is the
confirmation itself, which every app writes around it:

- seven dialog parts for a title, a sentence and two buttons;
- where focus starts, which is the first button in the markup unless the app
  sets it;
- the time while the action runs, in which a second press deletes twice and
  `Escape` hides a request that is still going;
- a failure, which has to be shown, announced and retried without losing the
  dialog;
- where focus goes when the action removed the row that opened the dialog.

## Non-goals

- **Changing `GhostDialog`**, or replacing `role="alertdialog"` on it. A dialog
  that needs another layout keeps using the parts.
- **An imperative call** such as `await confirm({ … })`. A scoped helper needs its
  own contract, and can open this component.
- **Three-way questions**, such as Save, Discard and Cancel. Use the dialog
  parts.
- **Messages without a decision.** Use [`GhostInlineAlert`](/specs/inline-alert)
  or [`GhostToast`](/specs/toast).
- **Aborting an action that has started.**

## Public API

Exports from `@ghostvue/vue` and, styled, from `@ghostvue/themes`:
`GhostAlertDialog`. Types: `GhostAlertDialogProps`, `GhostAlertDialogMessages`,
`GhostAlertDialogEmits`, `GhostAlertDialogSlots`.

```vue
<GhostAlertDialog
  title="Delete workspace?"
  description="This removes 12 projects and cannot be undone."
  confirm-label="Delete workspace"
  :action="deleteWorkspace"
>
  <template #trigger>
    <GhostDialogTrigger :as="GhostButton" tone="danger">Delete workspace</GhostDialogTrigger>
  </template>
</GhostAlertDialog>
```

### Props and configuration

| Prop              | Type                                       | Default     | Contract                                                                                                   |
| ----------------- | ------------------------------------------ | ----------- | ---------------------------------------------------------------------------------------------------------- |
| `open`            | `boolean \| undefined`                     | `undefined` | Controlled open state.                                                                                     |
| `defaultOpen`     | `boolean`                                  | `false`     | Initial state when uncontrolled.                                                                           |
| `title`           | `string`                                   | required    | The question. Names the dialog.                                                                            |
| `description`     | `string`                                   | required    | What will happen. Describes the dialog.                                                                    |
| `confirmLabel`    | `string`                                   | required    | The confirm button. Required, so it names the action and is never "OK".                                    |
| `action`          | `() => unknown`                            | required    | Runs on confirm. See [Running the action](#alert-dialog-action).                                           |
| `confirmDisabled` | `boolean`                                  | `false`     | Blocks confirming, for example until the user has typed a name.                                            |
| `returnFocus`     | `(() => HTMLElement \| null) \| undefined` | `undefined` | Where focus goes on close, also after Cancel. Return `null` to use the opener. As on `GhostDialogContent`. |
| `portalTo`        | `GhostPortalTarget`                        | `'body'`    | As on `GhostDialogContent`.                                                                                |
| `messages`        | `Partial<GhostAlertDialogMessages>`        | see below   | The built-in texts.                                                                                        |

```ts
export interface GhostAlertDialogMessages {
  /** The cancel button. "Cancel" */
  cancel: string
  /** Announced while the action runs. "Working" */
  pending: string
  /** Shown and announced when the action fails. "That did not work. Try again." */
  failed: string | ((error: unknown) => string)
}
```

The themed component adds `tone` (`'accent' | 'neutral' | 'danger'`, default
`'danger'`) for the confirm button.

### v-model contracts

`v-model:open`, with the shared controlled and uncontrolled rules. Closing emits
`update:open` once.

### Events, callbacks, slots, and exposed methods

| Event    | Payload | Timing                                                                                                 |
| -------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `cancel` | none    | The user pressed Cancel or `Escape`. Before `update:open`. Not emitted when the app closes the dialog. |

| Slot      | Slot props             | Purpose                                                                                                                        |
| --------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `trigger` | `{ open: boolean }`    | Optional. Rendered inside the dialog's root, so a `GhostDialogTrigger` in it works. Leave it out and open with `v-model:open`. |
| `default` | `{ pending: boolean }` | Optional content between the description and the buttons, such as a list of what is deleted or a field to type a name in.      |

`action` is a prop, not an event, because the component has to wait for its
result. Attributes go to the dialog surface.

## State model

`closed` → `open` → `pending` → `closed`, or `pending` → `failed` → `pending`
again. `failed` is `open` with a message.

### Running the action {#alert-dialog-action}

1. Confirm clears an earlier error and calls `action` once. Presses while it is
   pending do nothing.
2. When it returns anything but a promise, or the promise resolves, the dialog
   closes. The returned value is ignored.
3. When it throws or rejects, the dialog stays open and shows `messages.failed`.
   The confirm button works again. The error is passed once to the function form of
   `failed`. It is not rethrown, and is logged in development. An app that reports
   errors in production does so in `action`.
4. The dialog closes one update after the action settles. A row that the action
   removed is gone by then, so focus is not sent to an element about to
   disappear.
5. A controlled parent that keeps `open` true gets the dialog back in its open
   state, not pending. What follows is up to that parent.
6. When the action unmounts the dialog itself, for example because it sits in
   the row that was deleted, focus follows the same rules and nothing is
   emitted.

**While pending**, Cancel, `Escape` and any other close control inside the dialog do
nothing, and Cancel is `aria-disabled` like Confirm. The action has started, and a
dialog that disappears would suggest it was stopped. The app can always close
the dialog itself by setting `open` to `false`. If it does, the pending result is
ignored: it cannot close, or show an error in, a later opening. A promise that
never settles keeps the dialog open, so a request needs its own timeout.

### Loading, empty, disabled, read-only, and error states

`confirmDisabled` and pending use `aria-disabled="true"`, not the native
attribute, so the focused button keeps focus. A new opening starts without the
last error.

### Async behavior

As above. Unmounting ignores a pending result.

## Consumer data

None.

## Accessibility contract

The APG [Alert and Message Dialogs
pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/).

### Semantics and relationships

- `role="alertdialog"`, `aria-modal="true"`, named by the title and described by
  the description.
- While pending, both buttons keep their names and get `aria-disabled="true"`, and a
  polite status inside the dialog says `messages.pending`.
- The error is a `role="alert"` element inside the dialog, rendered empty from
  the start so its text is announced when it arrives. Clearing
  it on retry makes a second failure with the same text announced again.

### Keyboard interaction

| Key                 | Where   | Behavior                                            |
| ------------------- | ------- | --------------------------------------------------- |
| `Enter` / `Space`   | Confirm | Runs the action. Nothing while pending or disabled. |
| `Enter` / `Space`   | Cancel  | Cancels. Nothing while pending.                     |
| `Escape`            | Dialog  | Cancels. Nothing while pending.                     |
| `Tab` / `Shift+Tab` | Dialog  | Loops inside the dialog.                            |

`Enter` in a field in the default slot does not confirm.

### Focus behavior

- **Opening** focuses Cancel, the button that changes nothing, wherever it is in
  the markup. An element with `[data-autofocus]` in the default slot wins over
  Cancel, for a field the user has to fill in.
- **Pending and failure** leave focus on the confirm button, so the next press
  retries.
- **Closing** follows the dialog's rules: `returnFocus`, then the element that
  had focus before. An app whose action removes that element passes
  `returnFocus`, which returns `null` as long as the element is still there, so
  Cancel goes back to it. When a dropdown menu item opened the dialog, focus
  returns to the menu's button.

### Assistive technology expectations

Opening announces the title, "alert dialog", the description and "Cancel,
button".

## Rendering and customization

The surface and backdrop have the dialog's classes and also
`ghost-alert-dialog-content` and `ghost-alert-dialog-overlay`. `data-part`:
`content`, `overlay`, `title`, `description`, `body`, `error`, `actions`,
`cancel`, `confirm`. `data-state="open | closed"` on the surface and
`data-pending` on the surface while the action runs.

DOM order is Cancel, then Confirm. The themed recipe reuses the dialog recipe,
aligns the buttons to the inline end, stacks them on narrow screens and shows a
spinner in the confirm button without changing its width.

## Environment behavior

### SSR and hydration

As on `GhostDialog`. The action never runs on the server.

### Mobile and touch

A press on the backdrop does nothing. Cancel is always visible, so there is a
way out without a keyboard.

## Performance

No cost while closed beyond the dialog root.

## Composition

`GhostDialog`, `GhostDialogOverlay`, `GhostDialogContent`, `GhostDialogTitle`,
`GhostDialogDescription` and buttons. It adds no focus, dismissal, scroll-lock or
`inert` code.

## Decisions {#alert-dialog-decisions}

| Id  | Decision                                                                            | Alternative not taken                                                                                       |
| --- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| D1  | One component that owns the confirmation. `role="alertdialog"` stays on the dialog. | A second family of alert dialog parts, which would repeat the dialog with a different role.                 |
| D2  | `action` is a function the component awaits.                                        | A `confirm` event and a `pending` prop, which leaves double presses, errors and stale results to every app. |
| D3  | Focus starts on Cancel.                                                             | The first button in the markup, or the confirm button.                                                      |
| D4  | `Escape` cancels, a press outside does nothing, and neither works while pending.    | Closing while the request runs, which hides its result.                                                     |
| D5  | `confirmLabel` is required and there is no "OK" default.                            | A default label, which leads to "Are you sure? OK".                                                         |
| D6  | An action that never settles keeps the dialog open.                                 | A built-in timeout, which would claim a failure that may not be one.                                        |

## Test plan

| Invariant                                                    | A violation                                           | Evidence                                                               |
| ------------------------------------------------------------ | ----------------------------------------------------- | ---------------------------------------------------------------------- |
| One confirmation calls `action` once.                        | A double click that deletes twice.                    | Browser double click and repeated `Enter` with a slow promise.         |
| A failed action keeps the dialog open with focus on Confirm. | A closed dialog and an unhandled rejection.           | Browser test that fails once, then succeeds on the second press.       |
| Nothing closes the dialog while pending, except the app.     | `Escape` hides a delete that is still running.        | Browser test with Cancel, `Escape` and a close control in the slot.    |
| A result never affects a later opening.                      | A late rejection shown in a new dialog.               | Unit test: close while pending, reopen, then settle the first promise. |
| Focus starts on Cancel in any slot layout.                   | `Enter` right after opening confirms.                 | Browser test with real focus.                                          |
| Focus is on a live element after closing.                    | Focus on `<body>` after the opener's row was deleted. | Browser test with `returnFocus` and a removed row.                     |
| Cancel after passing `returnFocus` goes back to the opener.  | Focus on a heading although the row is still there.   | Browser test of Cancel and of success with the same resolver.          |

Also: the dialog inside and outside the removed row, two equal failures in a
row, opening from a dropdown menu item, controlled and uncontrolled state, a
parent that ignores `update:open`, `cancel` and `update:open` order, synchronous
actions, `confirmDisabled`, nesting in a dialog and a drawer, SSR, axe in each
state, and RTL. Manual NVDA and VoiceOver checks before `stable`.

## Documentation plan

`docs/components/alert-dialog.md` with a delete confirmation, a failing request,
typing a name to confirm, and deleting a table row with `returnFocus`. The dialog
page's alert section links to it and says when to use which.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`.
`GhostDialog` does not change. Two differences from the shared conventions, for
maintainers to review before `stable`: `tone` defaults to `danger` and not `accent`,
because most confirmations are for something destructive; and there is no `loading`
prop, because the component knows when the action runs. Ships as `experimental`.
