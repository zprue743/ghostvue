---
schemaVersion: 1.0.0
component: GhostFormErrorSummary
components:
  - GhostFormErrorSummary
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25 as written in PR #1087: https://github.com/zprue743/ghostvue/pull/1087, after an independent review whose blocking findings were applied. Its non-blocking choices stand as drafted. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-form-error-summary.manifest.json
  - packages/themes/manifests/ghost-form-error-summary.manifest.json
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

# GhostFormErrorSummary specification

**Status:** Approved on 2026-12-25 by zprue743 for `0.9.0` (see
[Approval](#approval)).

**Related:** [GhostForm](/specs/form), [GhostField](/specs/field) and the
[date picker error flow](/specs/date-picker#field-and-form-error-flow-amendment).

## Purpose and user problems

`GhostFormErrorSummary` lists every problem in a `GhostForm` after a failed
submit. Each entry is a link that moves focus to the field it names.

- On a long form the first invalid control is focused today, and nothing says
  how many other problems there are or where.
- Form-level errors need a hand-written alert, as in the
  [GhostForm example](/specs/form).
- An issue on a path that no field shows, such as `tags.1` for one entry of a
  tags input, blocks the submit with no visible message.

The pattern follows the
[GOV.UK error summary](https://design-system.service.gov.uk/components/error-summary):
focus moves to a titled box above the fields, and each message has the same
words as the message beside its field.

## Non-goals

- **Replacing field errors.** `GhostFieldError` stays beside each field.
- **Forms without `GhostForm` or `useGhostForm`.** Without the form context
  there is nothing to list. Use `GhostInlineAlert` with your own list.
- **Validation, message text or grouping by section.**
- **Changing `GhostForm`'s public API.** It gains no prop, event or export.

## Public API

### Props and configuration

`GhostFormErrorSummary` from `@ghostvue/vue`. The themed wrapper in
`@ghostvue/themes` has the same props, slot and events and adds none.

| Prop            | Type                                     | Default | Contract                                                                                                       |
| --------------- | ---------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| `headingLevel`  | `1 \| 2 \| 3 \| 4 \| 5 \| 6`             | `2`     | Level of the native heading around the title.                                                                  |
| `focusOnSubmit` | `boolean`                                | `true`  | The summary takes focus when a submit attempt ends with errors. `false` leaves `GhostForm`'s rule alone.       |
| `messages`      | `Partial<GhostFormErrorSummaryMessages>` | `{}`    | One member, `title: (count: number) => string`, the heading text. Default: `There is a problem` for any count. |

Native attributes fall through to the root. The component must be a descendant
of `GhostForm`, or of a component that called `useGhostForm()` with its context
provided. Outside one it throws, as the Field parts do.

```vue
<GhostForm :schema="schema" :values="values" @submit="save">
  <GhostFormErrorSummary />
  <GhostField name="email">…</GhostField>
  <GhostField name="billing.postalCode">…</GhostField>
</GhostForm>
```

### v-model contracts

None. The form owns the errors.

### Events, callbacks, slots, and exposed methods

```ts
interface GhostFormErrorSummaryItem {
  /** Dot path of the issue, or `null` for a form-level error. */
  readonly path: string | null
  /** First message, the one `GhostFieldError` shows by default. */
  readonly message: string
  readonly messages: readonly string[]
  /** `#id` of the control, or `undefined` when no enabled one is mounted. */
  readonly href: string | undefined
}

interface GhostFormErrorSummarySelectPayload {
  readonly item: GhostFormErrorSummaryItem
  /** Keeps focus where it is. Call `focusItem(path)` when the field is ready. */
  readonly preventDefault: () => void
}
```

- **`select`** (`GhostFormErrorSummarySelectPayload`) fires when an entry with a
  path is activated, before focus moves. Use it to open the tab, step or section
  that holds the field. The component waits for the next DOM update after the
  event, looks up the control again and focuses it. If opening takes longer, call
  `preventDefault()` and then `focusItem(path)`. When nothing can be focused and
  the event was not prevented, focus stays and development logs a warning.
- **Slot `default`.** Replaces the list. Slot props:
  `{ items: readonly GhostFormErrorSummaryItem[], focusItem: (path: string) => boolean }`.
- **Exposed:** `element`, `focus()` and `focusItem(path)`, which returns
  `false` when no enabled, visible control was found.

## State model

The summary is shown while it has an entry. Form-level errors are entries as soon
as the form has them. Field errors are entries once the form has been submitted
or validated (`hasSubmitted`). Otherwise it renders nothing.

- **Before the first submit** no field error is listed, even when
  `validateOn="blur"` or `"change"` already shows it at the field. A form-level
  error that the app sets with `setFormErrors`, for example after a failed
  sign-in redirect, is listed at once. The form hides the schema's own form-level
  issues until a submit.
- **After it** the list follows the form live. Correcting a field removes its
  entry and the last correction removes the summary. Focus is never moved by
  these updates. If focus was on a removed link, it goes to the summary root
  while the summary is still shown, and otherwise to the control that link
  pointed to.
- **Form reset** clears the form's errors and so removes the summary.

### Entries

1. Form-level errors, one entry each, as plain text.
2. One entry per field path with an enabled, mounted control, in the document
   order of the controls. Each is a link. A control in a hidden tab panel counts,
   and `select` is where the app opens the panel.
3. The other paths, in issue order: a step that is not rendered, a field whose
   controls are all disabled, or a path that no field has. Such an entry is a
   button when the app listens to `select`, which can then render the step.
   Without a listener it is plain text, because pressing it could do nothing.

A path matches the `GhostField` with that `name`. If there is none, it matches
the field with the longest leading path, so `tags.1` links to the field
`tags`. A `GhostFieldset` with a `name` matches the
same way ([its contract](/specs/fieldset#fieldset-component-amendment)). The
messages are the ones the field lists, so
[picker and schema messages](/specs/date-picker#field-and-form-error-flow-amendment)
are already merged. A field with `:invalid="false"` hides its messages but still
blocks the submit, so its entry is listed. Two entries with the same path are
never shown.

### Loading, empty, disabled, read-only, and error states

A read-only control can be focused and stays a link. While an async
schema runs the previous list stays.

### Async behavior

An attempt that is aborted or superseded never moves focus. Errors that the
submit handler reports with the payload's `setFieldErrors` or `setFormErrors`
count as the end of that attempt: when the attempt's `waitUntil` work settles
with errors, the summary takes focus only if focus is still inside the form or
on nothing (`document.body`). A person who moved elsewhere during a slow save
is not pulled back.

## Consumer data

The component reads the form's messages and never changes them. Messages are
rendered as text.

## Accessibility contract

### Semantics and relationships

- The root is a `<div role="group" tabindex="-1">` labelled by its heading.
- Entries are in a `<ul>`. A linked entry is an `<a href="#control-id">`. An
  entry for a control that is not mounted is a `<button type="button">`.
- **Announcement.** When the summary takes focus, that announces it. When it does
  not, it announces each new message that no field shows, once, as an alert:
  form-level errors, paths without a field of exactly that name, and fields that
  hide their messages with `:invalid="false"`. This covers
  `focusOnSubmit="false"`, `validate()`, a slow save and errors the app sets
  later. The other messages are left to `GhostFieldError`, which is already an
  alert, so none is spoken twice.

### Keyboard interaction

- **Tab** from the focused summary goes to its first link or button.
- **Enter** on a link focuses its control. **Enter** and **Space** on a button do
  the same through `select`. The URL does not change and no
  router navigation starts.

A click with a modifier key or a middle click keeps native link behavior.

### Focus behavior

- After a failed submit attempt, `GhostForm` focuses the first mounted summary
  in the document that has `focusOnSubmit`, in place of the first invalid
  control. Submitting again focuses it again. `focusInvalidOnSubmit="false"` on
  the form turns both off, and the existing rule about a focus trap elsewhere
  still applies.
- `validate()` never moves focus, as today.
- A link focuses the first enabled control with `aria-invalid="true"` in the
  matching field, then the control with the field's ID, then the first tab stop
  inside the field. This reaches the first radio of a group and the invalid end
  of a date range. The browser scrolls it into view.

### Assistive technology expectations

A screen reader hears the heading and group once, then can read the list. The
exact order against the field alerts varies by reader and is recorded in the
manual review.

## Rendering and customization

Hooks: class `ghost-form-error-summary`; `data-part` `root`, `title`, `list`,
`item` and `link`, the last on links and buttons alike. The themed wrapper uses the danger tone of
[`GhostInlineAlert`](/specs/inline-alert) and `GhostLink` text styles. It shows
a focus ring when focused by a keyboard submit.

## Environment behavior

### SSR and hydration

With `initialIssues`, the summary is in the server markup. The fields below it
have not rendered yet, so entries are plain text in issue order on the server
and in the first client render. They become links in document order after
mount. There is no hydration mismatch. The component does not take focus on
page load; an app that wants that calls `focus()` in `onMounted`.

### Mobile and touch

Links wrap and keep the themed minimum target size on coarse pointers.

## Performance

Work happens only when the form's messages or registered fields change. Sorting
compares the document positions of the listed fields once per change. No global
listeners.

## Composition

The list of errors, the field elements and the focus handoff all come from internal
additions to the form's existing private error bridge, the approach the date picker
amendment took. The public form context only answers questions about one known path,
and its type does not change. A form context that a consumer built by hand has no
bridge, so the summary renders nothing there and development logs a warning.

## Test plan

| Invariant                                                             | Violating example                                                                            | Evidence                                         |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| A form without a summary focuses the first invalid control, as before | Adding this feature changes existing forms                                                   | Existing form tests, unchanged                   |
| A failed submit focuses the summary, every time                       | The second failed submit leaves focus on the button                                          | Browser, `toBeFocused()`                         |
| Each link focuses its own enabled control                             | A radio question focuses the fieldset; a range focuses its valid end                         | Browser matrix over the form controls            |
| Every message that blocks the submit is listed once                   | `tags.1` is missing; a picker message appears twice                                          | Vue tests per entry rule                         |
| Entry text equals the field's message                                 | The summary says "Required" beside "Enter an email"                                          | Vue test                                         |
| A step that is not rendered can be reached from its entry             | The entry is plain text and `select` never fires                                             | Browser, steps with `v-if` and hidden tab panels |
| A message that no field shows is announced once in every case         | A server error after a slow save, or the error of a field with `:invalid="false"`, is silent | Vue test per case, manual check                  |
| Editing never moves focus                                             | Fixing a field throws the caret to the summary                                               | Browser, type through a correction               |
| A slow failed save does not pull focus back into the form             | The person is in the site search when the save fails                                         | Vue test with a deferred promise                 |
| Hash, history and router stay unchanged                               | `#ghost-field-control-3` appears in the URL                                                  | Browser                                          |
| Server and first client render match with `initialIssues`             | Links exist only on the client                                                               | SSR and hydration test                           |

Type tests cover the event payload and slot props. Run axe with form-level,
linked and plain entries. NVDA with Firefox and VoiceOver with Safari record
what is heard after a failed submit with three errors, and after following a
link. The manual result decides nothing about the API and is required before
`stable`.

## Documentation plan

`docs/components/form-error-summary.md` with a profile form, a form in tabs that
uses `select`, and a server error. The form guide links to it and says when the
first-control focus is enough: short forms with one or two fields.

## Compatibility and release impact

Additive: minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. A form
changes focus behavior only when it renders the summary.

## Open architectural questions

None. The approval settled that a mounted summary takes focus, because a list
that a screen reader user is not taken to
is easy to miss, and `focusOnSubmit="false"` keeps the old rule.

## Approval {#approval}

zprue743 approved this specification on 2026-12-25 as written in
[PR #1087](https://github.com/zprue743/ghostvue/pull/1087), after an independent
review whose blocking findings were applied. This is design approval only, not
merge approval of any implementation.
