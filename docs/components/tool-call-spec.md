---
schemaVersion: 1.0.0
component: GhostToolCall
components:
  - GhostToolCall
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the GhostToolCall specification (T1–T10) for 0.9.0 on 2026-12-25, with the changes from an independent review applied. The specification was merged in PR #1083: https://github.com/zprue743/ghostvue/pull/1083. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-tool-call.manifest.json
  - packages/themes/manifests/ghost-tool-call.manifest.json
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

# GhostToolCall specification

> [!NOTE]
> **Status:** Approved on 2026-12-25 by zprue743 for `0.9.0`. Rules are numbered T1 to T10
> so tests and reviews can cite them.

## Purpose and user problems

An assistant that can act shows what it does: which tool it called, with what
input, and what came back. For some calls the person has to say yes first.

`GhostToolCall` is one such call. It shows the tool's name and status, keeps the
input and the result in a disclosure, and, when the app asks for approval, shows
Approve and Reject and reports exactly one decision for that call.

The approval is the reason for a component. A hand-built one can approve twice
on a double click, approve the next call because it appeared under the pointer,
collapse what the person is being asked to approve, or drop keyboard focus when
the buttons go away.

## Non-goals

- **Running, cancelling or retrying the tool.** The component reports a
  decision. The app decides what is allowed and does the work.
- **A security boundary.** Approval in the browser is a question to the person.
  The system that runs the tool must check the approval itself.
- **Deciding when approval is needed**, and remembering a decision ("Always
  allow"). The app can add that control in the [`approval` slot](#slots).
- **Editing the input** before approving.
- **A reason for a rejection.** Also possible in the `approval` slot.
- **A list or timeline of calls**, grouping, and durations.
- **Keyboard shortcuts** for approving. A decision needs focus on its button.
- **Announcements.** See
  [Assistive technology expectations](#assistive-technology-expectations).

## Public API

### Props and configuration

| Prop          | Type                             | Default     | Contract                                                                                                                              |
| ------------- | -------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `callId`      | `string`                         | required    | The call's id. It is in every decision. A different id is a different call ([T7](#approval)).                                         |
| `name`        | `string`                         | required    | The tool's name, shown in the label and used in the names of the buttons.                                                             |
| `status`      | `GhostToolCallStatus`            | `'pending'` | What is happening to the call ([T1](#status)). Sets `data-status`.                                                                    |
| `input`       | `unknown`                        | `undefined` | The call's input. A string is shown as it is, anything else as indented JSON ([T9](#payload-text)).                                   |
| `output`      | `unknown`                        | `undefined` | The result, or the error when `status` is `failed`. Not shown while `undefined`.                                                      |
| `open`        | `boolean \| undefined`           | `undefined` | Controlled open state of the details (`v-model:open`).                                                                                |
| `defaultOpen` | `boolean \| undefined`           | `undefined` | First state when `open` is omitted. Without it, the details start open only when the call awaits approval. It decides the mount only. |
| `messages`    | `Partial<GhostToolCallMessages>` | `{}`        | Text overrides, merged over the defaults.                                                                                             |

```ts
type GhostToolCallStatus =
  | 'pending' // proposed or queued; the input may still be arriving
  | 'awaiting-approval' // the app asks the person to decide
  | 'running'
  | 'complete'
  | 'failed'
  | 'rejected' // the person said no
  | 'cancelled' // stopped before it finished

type GhostToolCallDecision = 'approve' | 'reject'

interface GhostToolCallDecideEvent {
  callId: string
  decision: GhostToolCallDecision
  /** The `input` prop at the moment of the decision. */
  input: unknown
}
```

| Message                       | Default                                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `status`                      | A function of the status: Pending, Needs approval, Running, Complete, Failed, Rejected, Cancelled                    |
| `input`                       | `'Input'`                                                                                                            |
| `noInput`                     | `'No input'`, shown in the details when there is neither an input nor a result                                       |
| `output`                      | `'Result'`                                                                                                           |
| `error`                       | `'Error'`, used for the output when `status` is `failed`                                                             |
| `unreadable`                  | `'This value cannot be shown.'`                                                                                      |
| `approve`                     | `'Approve'`                                                                                                          |
| `reject`                      | `'Reject'`                                                                                                           |
| `approvalLabel`               | A function of the tool's name: `Approval for <name>`, the name of the group of buttons                               |
| `approveLabel`, `rejectLabel` | Functions of the tool's name: `Approve <name>`, `Reject <name>`, the accessible names. Keep the visible text in them |
| `payloadLabel`                | A function of the section's text and the tool's name: `Input of <name>`                                              |
| `code`                        | `Partial<GhostCodeBlockMessages>` for the two code blocks: copy, failure and "Show all" texts                        |

Native attributes and listeners fall through to the root element. The component
owns `data-part`, `data-status` and `data-state` there.

Exports from `@ghostvue/vue`: `GhostToolCall` and the types above, plus
`GhostToolCallProps`, `GhostToolCallMessages`, `GhostToolCallSlots` and
`GhostToolCallExposed`. `@ghostvue/themes` exports a themed `GhostToolCall` with
the same API. There is no composable in this version: the slots cover custom
content, and the approval rules depend on the component's own buttons.

### v-model contracts

`open` follows `useControllableState`. When it is bound, every change is a
request that the parent may ignore.

### Events, callbacks, slots, and exposed methods

| Event         | Payload                             | Timing                                                       |
| ------------- | ----------------------------------- | ------------------------------------------------------------ |
| `decide`      | `[event: GhostToolCallDecideEvent]` | Once per request for approval ([T5](#approval)).             |
| `update:open` | `[open: boolean]`                   | When the person toggles the details, or [T3](#details) does. |

#### Slots

| Slot       | Slot props                     | Contract                                                                                                                                     |
| ---------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`    | `{ name, status, open }`       | Replaces the name in the button, for example "Delete 3 files". The status text stays beside it. Text and inline markup only.                 |
| `input`    | `{ value, text }`              | Replaces how the input is shown. `text` is the text from T9. While awaiting approval, the app is then responsible for showing all of it.     |
| `output`   | `{ value, text, status }`      | Replaces how the result is shown.                                                                                                            |
| `approval` | `{ approve, reject, decided }` | Replaces the two buttons, for example to add "Always allow" or a reason. The functions keep T5. `decided` is `true` after either was called. |
| `footer`   | `{ status }`                   | App controls after the details, always visible, such as Cancel while running or Retry after a failure.                                       |

Exposed: `element` (the root), `focus(options?)` and `blur()`, which act on the
disclosure button.

## State model

### Status

- **T1. The app owns the status.** The component shows the status it is given,
  accepts any change between them, and never changes it. It has no timers. The
  status is always written out, never only a color or an icon.
- **T2. Only `awaiting-approval` asks.** The approval group exists in that
  status and in no other.

### Details

- **T3. Approval opens the details.** Each time a call starts to await approval,
  including on mount, the details open, even if the person had closed them,
  because the input is what they are deciding about. On mount,
  `defaultOpen: false` prevents this; later, only a parent that ignores the
  request does. The person can close the details again and still decide. When
  the call stops awaiting approval, details that opened this way close again,
  unless the person has toggled them since or focus is inside them. No other
  status change opens or closes them.
- The approval group and the footer are outside the details, so closing the
  details never hides them. The result stays available behind the button for as
  long as the call is on the page.

### Approval

- **T4. Approval starts complete.** The app sets `awaiting-approval` only when
  `input` is final. The decision carries the `input` value of that moment. An
  app replaces the value and never changes the object in place; it can then
  compare the two and must not run an input that differs.
- **T5. One decision per request.** The first Approve or Reject emits `decide`
  and settles the request. Both buttons then get `aria-disabled="true"`, keep
  their place and focus, and do nothing, whatever the app does next. A new
  request begins when `status` leaves `awaiting-approval` and returns to it, or
  when `callId` changes. The `approve` and `reject` functions of a slot belong
  to the request they were rendered for and do nothing once it is settled or
  over, so an app that waits before calling them cannot decide a later one.
- **T6. A press meant for something else does not decide.** Each request gets
  its own button elements, so a press that began on one request and ends on
  another does nothing. The built-in buttons also ignore a held key
  (`event.repeat`) and the second and later clicks of a multiple click
  (`event.detail > 1`), so a double click on one call cannot approve the next
  one that takes its place. The details button ignores a held key too, because
  it gets the focus after a decision (T8).
- **T7. A new `callId` is a new call.** The settled request, the person's toggle
  and the open state start again as on mount. If focus was on a button of the
  old call, it moves to the disclosure button, never to the new call's Approve.

A typical approval, with the app's side:

1. `status` becomes `awaiting-approval`. The details open. Focus stays where it
   is.
2. The person activates Approve. `decide` fires with the call's id. Both buttons
   are inert.
3. The app sets `pending` and sends the approval. The buttons go away, focus
   moves to the disclosure button (T8), and the details close.
4. When the server has accepted, the app sets `running`. If sending failed, it
   sets `awaiting-approval` again, which is a new request, or `failed`.

The app must therefore change `status` after every decision. Until it does, the
call stays settled and cannot be decided again. Leaving `awaiting-approval` and
returning to it within one render update is not a change the component can see.

### Loading, empty, disabled, read-only, and error states

`pending` and `running` are the loading states. `failed` is an error of the
tool, shown as the output. Until a call has something to show, the name and
status are plain text without a button, as in
[`GhostReasoning`](/specs/reasoning#empty-content). Awaiting approval always has
something to show, if only `messages.noInput`. Once the button exists it stays.
There is no disabled or read-only state: an app that only shows a history never
uses `awaiting-approval`.

### Async behavior

None in the component. Calls that finish out of order each change their own
instance, found by the app through `callId`. Give each instance its `callId` as
key.

## Consumer data

`input` and `output` are read, never changed, copied or kept after they change.

### Payload text

- **T9. Text only, and what you see is what is there.** Payloads are rendered as
  escaped text, never as HTML.
  - A string is shown as it is. Other values use `JSON.stringify` with two
    spaces, and a `bigint` is written as its digits. JSON leaves out functions
    and `undefined` members, so pass plain data.
  - A value that cannot be written, such as a circular object or a function,
    shows `messages.unreadable` and logs a development warning. It does not
    throw.
  - In the name and the input, every invisible or control character except a
    line break and a tab is shown as an escape such as `\u202e` or `\u200b`,
    because it can make a command read differently from what it does. This
    includes the joiners inside some emoji. In a result, only bidirectional
    controls are escaped. Copy writes the text as shown.
  - The input is never cut or folded, and the themed recipe wraps it, so the end
    of a long command is not hidden behind a scrollbar. A result longer than 20
    lines is folded with `GhostCodeBlock`'s "Show all" button.

## Accessibility contract

### Semantics and relationships

- The root is a `<div>` without a role. A native button with `aria-expanded` and
  `aria-controls` holds the name and the status, with a visually hidden
  separator, so both are read as separate words: "delete_file, Needs approval,
  collapsed".
- The approval group is `role="group"` named by `messages.approvalLabel`. Each
  button's accessible name comes from `messages.approveLabel` or
  `messages.rejectLabel`, "Approve delete_file", so several requests on a page
  can be told apart and voice control still finds the visible word.
- Input and result are `GhostCodeBlock`s titled by `messages.input` and
  `messages.output` or `messages.error`, with its copy button and scroll region.
  The region and the copy button are named with `messages.payloadLabel`, "Input
  of delete_file" and "Copy Input of delete_file", so they differ between calls.
  `GhostCodeBlock`'s `title` slot and `copyLabel` message allow this today.

### Keyboard interaction

| Key                 | Target          | Behavior                                                                  |
| ------------------- | --------------- | ------------------------------------------------------------------------- |
| `Enter`, `Space`    | details button  | Toggles the details.                                                      |
| `Enter`, `Space`    | Approve, Reject | Decides, once. A held key does nothing more.                              |
| `Tab` / `Shift+Tab` | any             | Order: details button, controls in open details, Approve, Reject, footer. |

### Focus behavior

- **T8. Focus is not taken and not lost.** A request for approval never moves
  focus: the person may be typing. When the approval group goes away while focus
  is inside it, focus moves to the details button of the same call. Nothing else
  moves focus, with one exception, approved by @zprue743 on 2026-12-26 with
  [PR #1212](https://github.com/zprue743/ghostvue/pull/1212): when the app closes the
  details from code while focus is inside them, focus moves to the details button
  instead of being lost.
  See the [focus fix in the collapsible specification](/specs/collapsible#collapsible-close-focus).

### Assistive technology expectations

- **T10. The app announces the request.** The component has no live region, so a
  page of calls does not talk over itself. A person who cannot see the request
  still has to learn about it: the app writes "Approval needed: delete_file"
  into its one status region, as in
  [chat message announcements](/specs/chat-message#announcements). The
  documentation makes this a required step and the example does it. Progress and
  completion are announced only if the app thinks they matter.

## Rendering and customization

```html
<div
  class="ghost-tool-call"
  data-part="root"
  data-status="awaiting-approval"
  data-state="open"
>
  <button
    type="button"
    data-part="trigger"
    aria-expanded="true"
    aria-controls="d"
  >
    <span data-part="name">delete_file</span><!-- hidden separator -->
    <span data-part="status">Needs approval</span>
  </button>
  <div id="d" data-part="content"><!-- input and output code blocks --></div>
  <div data-part="approval" role="group" aria-label="Approval for delete_file">
    <button type="button" data-part="approve" aria-label="Approve delete_file">
      Approve
    </button>
    <button type="button" data-part="reject" aria-label="Reject delete_file">
      Reject
    </button>
  </div>
  <div data-part="footer"><!-- footer slot --></div>
</div>
```

Stable hooks: the class `ghost-tool-call`, the `data-part` values above plus
`input` and `output` around the two code blocks, `data-status`, `data-state`,
and `data-decision` (`approve` or `reject`) on the approval group once settled.

The themed recipe separates calls with a fine rule. Only a call waiting for
approval gets a bordered surface. Input and result each have a quiet fill,
without nested borders. The input and the actions below a collapsed trigger
leave room for its focus ring.
Long names and status labels wrap independently.
The status is a soft badge, neutral for pending, rejected and cancelled,
accent for running, warning for
awaiting approval, success for complete, danger for failed. Approve is the solid
button and Reject the outline one, both in `accent` and `neutral`, so neither
looks like an error. While running, the badge pulses. Under
`prefers-reduced-motion: reduce`, the badge stays still and the decision
buttons show focus without a transition.

## Environment behavior

### SSR and hydration

Markup depends only on props and slots. A call that awaits approval is open in
the server markup, with working buttons after hydration. Ids come from
`useGhostId`.

### Mobile and touch

Buttons meet `--ghost-control-touch-min` on coarse pointers, and Approve and
Reject keep a gap between them. Long commands and error messages wrap and
align to the start of their left-to-right code blocks in either page direction.
Other results scroll inside the code block, keeping the page within the viewport.

## Performance

Payload text is made only while the details are open or a slot asks for it, and
again only when the value changes. There are no observers or document listeners.
Very large results should be shortened by the app or shown through the `output`
slot.

## Composition

`GhostCollapsible` parts, `GhostCodeBlock`, `useControllableState` and
`useGhostId`. The "automatic until the person chooses" state is an internal
helper shared with [`GhostReasoning`](/specs/reasoning). Status text uses the
tones of [`GhostBadge`](/specs/badge) in the recipe.

```vue
<GhostToolCall
  v-for="call in calls"
  :key="call.id"
  :call-id="call.id"
  :name="call.tool"
  :status="call.status"
  :input="call.input"
  :output="call.result"
  @decide="onDecide"
/>
```

## Test plan

| Rule  | What would break it                                                          | Evidence                                                                                                                                                                                             |
| ----- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1 T2 | Approve is offered on a finished call, or status shows by color alone.       | Vue test over all statuses. Forced-colors browser test.                                                                                                                                              |
| T3    | The input is collapsed when the person is asked, or closes while being read. | Vue tests: closed earlier, `open` bound, toggled during the request, focus inside.                                                                                                                   |
| T4    | The app runs an input the person never saw.                                  | Vue test that the event holds the rendered value. An example that compares it.                                                                                                                       |
| T5    | Approve then Reject both fire, or a slow request can be approved twice.      | Browser test: both buttons, by key and pointer, then a second request for the same id.                                                                                                               |
| T6    | A double click approves the call that replaced the first one.                | Browser test while the app swaps calls: a double click, a held `Enter`, and a press that ends after the swap. By hand: a double tap in Safari on iOS, and another guard if it is not counted as one. |
| T7    | One instance reused for another call is already settled or keeps focus.      | Vue and browser tests that change `callId` in place.                                                                                                                                                 |
| T8    | Focus falls to the page after approving, or jumps to a new request.          | Browser tests with `toBeFocused()`.                                                                                                                                                                  |
| T9    | `<img onerror>` in a result runs, or a hidden character disguises a command. | Vue and SSR tests with HTML, circular, function, `bigint`, bidirectional, zero-width and tag characters.                                                                                             |
| T10   | A request appears and nobody using a screen reader knows.                    | Browser test of the example's status region. Manual check.                                                                                                                                           |

- Out of order: two calls whose results arrive in reverse, checking that each
  result is in its own call and that no decision repeats.
- SSR and hydration for every status. axe for every status, open and closed.
  Right-to-left. Chromium, Firefox and WebKit.
- Types: `status` and `decision` reject other strings, slot props are typed.
- Visual baselines from the examples, with `pnpm test:visual:docker`.
- Manual before `stable`: NVDA with Firefox, VoiceOver with Safari, and voice
  control on Approve.

## Documentation plan

`docs/components/tool-call.md` with every status, an approval example that
handles rejection and a failed approval request, a custom `input` slot using
[`GhostDiff`](/specs/diff), and a history without approvals. It says plainly
that the server must check approvals, that `awaiting-approval` needs a final
input, and that the app must change `status` after a decision.

## Compatibility and release impact

Additive: a new component and a new recipe in `default.css`. Minor Changesets
for `@ghostvue/vue` and `@ghostvue/themes`. No existing component changes. After
release, the status names, the `decide` payload and T3 to T8 are public
behavior. Adding a status later is a type change for apps that switch over all
of them, so the list is meant to be complete.

## Open architectural questions

None. The choices a reviewer may want to change are that a settled request can
only be asked again through `status` (T5), and that the details open for
approval even after the person closed them (T3).
