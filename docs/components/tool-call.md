# GhostToolCall

`GhostToolCall` shows one tool call of an assistant: which tool, its status, what
went in and what came back. When a call needs a person's approval, it shows
Approve and Reject and tells your app the decision once. Import it from
`@ghostvue/themes`. To style it yourself, see
[Advanced: headless composition](#advanced-headless-composition).

> [!IMPORTANT]
> Approve in the browser is a question to the person, not a security check. The
> system that runs the tool must check that this person approved this call with
> this input.

## Ask for approval {#approval}

<GhostExample id="tool-call/approval" />

The first approval in this example cannot be sent, so you can see the call ask
again. Your app does four things:

1. **Set `awaiting-approval` when `input` is final.** The details open, because
   the input is what the person decides about.
2. **Handle `decide`.** It has the `callId`, the `decision` and the `input` the
   person saw. Do not run anything if your call's input is a different value by
   now. To change an input, replace it; do not edit the object in place.
3. **Change `status` after every decision.** Until you do, both buttons stay
   inert, so a slow request cannot be approved twice. Use `pending` while you
   send the approval, then `running`, or `rejected`. If sending failed, go back
   to `awaiting-approval`, which asks again.
4. **Announce the request.** See [below](#announce).

With reduced motion enabled, focus moves between Approve and Reject without
a shadow fading in or out.

### Announce the request {#announce}

The component does not announce anything, so that a page of calls does not talk
over itself. A person who uses a screen reader would not know that you are
waiting for them. Keep one `role="status"` element on the page from the start and
write the request into it, for example "Approval needed: delete_files". In a chat,
that is the region from
[Announcements](./chat-message.md#announcements).

## Statuses {#statuses}

<GhostExample id="tool-call/statuses" />

Calls share a compact layout so you can scan a sequence of tools. The theme
frames the request that needs a decision. Open any row with details to inspect
or copy the full input. Long commands wrap so you can see the end before you
approve. Error messages wrap too, so you can read what went wrong on a phone.
Commands and errors align with the start of their left-to-right code blocks,
even on a right-to-left page. Long lines in successful results scroll inside
their own code block.

| `status`            | Use it when                                                 |
| ------------------- | ----------------------------------------------------------- |
| `pending`           | The call is proposed or queued. Its input may still arrive. |
| `awaiting-approval` | The person has to decide. Only this one shows the buttons.  |
| `running`           | The tool is working.                                        |
| `complete`          | It finished. Pass the result as `output`.                   |
| `failed`            | It failed. Pass the error as `output`.                      |
| `rejected`          | The person said no.                                         |
| `cancelled`         | It was stopped before it finished.                          |

The component never changes the status. A call without an input or a result yet
is plain text, and gets its button when there is something to show.

## Input and result {#input-and-result}

A string is shown as it is. Anything else is shown as JSON, so pass plain data. A
value that JSON cannot hold, such as a circular object, shows "This value cannot
be shown." and logs [GHOST181](../warnings.md#ghost181) in development.

Payloads are always text, never HTML. Characters that you cannot see are written
out in the tool's name and the input, for example `\u202e` for one that reverses
the text after it, because they can make a command look harmless. The input wraps
and is never folded. A result longer than 20 lines is.

### Show an input your way {#custom-input}

<GhostExample id="tool-call/file-edits" />

The `input` slot replaces the code block, here with a
[`GhostDiff`](./diff.md). While the call awaits approval, your slot must show all
of the input, including anything odd in it. The slot also gets `text`, the
input as the component would write it.

This example brings the next request into the same place. A double click on
Approve decides the first request only.

## Show what happened {#history}

<GhostExample id="tool-call/history" />

A history never uses `awaiting-approval`. The details stay closed until the
person opens them. Results can come back in any order: find the call by its id,
and use the id as `key`.

The `footer` slot is always visible, so it is the place for Cancel and Retry.
Such a button usually goes away with the next status. If it has focus then, call
the `focus()` method of the call first, as the example does, or keyboard users
start again at the top of the page.

## Change the approval {#custom-approval}

The `approval` slot replaces both buttons, for example to add "Always allow" or
a reason for a rejection. Call `approve` or `reject` from your own controls. They
decide the request they were rendered for, once, even if you wait before calling
them. Disable your controls while `decided` is `true`.

```vue
<GhostToolCall
  call-id="call-1"
  name="delete_files"
  status="awaiting-approval"
  :input="input"
  @decide="decide"
>
  <template #approval="{ approve, reject, decided }">
    <GhostCheckbox v-model="always" :disabled="decided">
      Always allow
    </GhostCheckbox>
    <GhostButton size="sm" :disabled="decided" @click="approve">
      Approve
    </GhostButton>
    <GhostButton size="sm" :disabled="decided" @click="reject">
      Reject
    </GhostButton>
  </template>
</GhostToolCall>
```

A disabled button loses focus. The built-in ones use `aria-disabled` instead and
keep it.

## Open and close the details {#open}

The details open for every request and close after it, unless the person toggled
them or has focus inside. No other status change moves them. Bind `v-model:open`
to control them. `:default-open="false"` keeps them closed for a request that is
there on mount.

## Accessibility

- **One name per button.** Approve is named "Approve delete_files" and Copy is
  named "Copy Input of delete_files", so several calls on a page can be told
  apart. Voice control still finds the visible word.
- **Focus stays with the person.** A request never moves focus. When the buttons
  go away while one has focus, focus moves to the details button of that call. So
  it does when your app closes the details with focus inside them.
- **Stray presses do not decide.** The second click of a double click, a held
  `Enter`, and a press that began on another request do nothing.
- **Status is text**, never only a color.
- **Keyboard.** `Enter` and `Space` toggle the details and press the buttons.

Screen reader checks with NVDA and VoiceOver, voice control, and a double tap in
Safari on iOS have not been done yet.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, `GhostToolCall` from
`@ghostvue/vue` renders the same markup without styles.

<GhostExample id="tool-call/headless" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-tool-call begin -->

<!-- Source: styling in packages/vue/manifests/ghost-tool-call.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                                                                                                    | Description                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `GhostToolCall` | `data-part="root"`                                                                                      | The tool call. Consumer class, style, attributes and listeners land here.                    |
| `GhostToolCall` | `data-part="trigger"`                                                                                   | The details button, with the name and the status.                                            |
| `GhostToolCall` | `data-part="label"`                                                                                     | The name and the status without a button, until the call has something to show.              |
| `GhostToolCall` | `data-part="name"`                                                                                      | The tool's name or the label slot.                                                           |
| `GhostToolCall` | `data-part="status"`                                                                                    | The status text.                                                                             |
| `GhostToolCall` | `data-part="content"`                                                                                   | The details, hidden while closed.                                                            |
| `GhostToolCall` | `data-part="payload"`                                                                                   | Wrapper of the input and the result, from the first time the details open.                   |
| `GhostToolCall` | `data-part="input"`                                                                                     | Wrapper of the input's code block or slot.                                                   |
| `GhostToolCall` | `data-part="output"`                                                                                    | Wrapper of the result's code block or slot.                                                  |
| `GhostToolCall` | `data-part="approval"`                                                                                  | The group of approval buttons. Rendered only while status is awaiting-approval.              |
| `GhostToolCall` | `data-part="approve"`                                                                                   | The Approve button.                                                                          |
| `GhostToolCall` | `data-part="reject"`                                                                                    | The Reject button.                                                                           |
| `GhostToolCall` | `data-part="footer"`                                                                                    | Wrapper of the footer slot. Absent while the slot is empty.                                  |
| `GhostToolCall` | `data-state="open"`                                                                                     | data-state on the root while the details are open.                                           |
| `GhostToolCall` | `data-state="closed"`                                                                                   | data-state on the root while the details are closed. Absent until there is a details button. |
| `GhostToolCall` | `data-state="disabled"`                                                                                 | On the approve and reject buttons once the request is decided.                               |
| `GhostToolCall` | `data-status`: `pending`, `awaiting-approval`, `running`, `complete`, `failed`, `rejected`, `cancelled` | The status, on the root.                                                                     |
| `GhostToolCall` | `data-decision`: `approve`, `reject`                                                                    | The decision, on the approval group once the request is settled.                             |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-tool-call end -->

## API

<!-- @generated docs-api:vue/ghost-tool-call begin -->

<!-- Source: packages/vue/manifests/ghost-tool-call.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                                                                                                         | Default     | Description                                                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `callId`      | `string`                                                                                                                     | Required    | The call's id, sent with every decision. A different id is a different call.                                                                        |
| `defaultOpen` | `boolean`                                                                                                                    | —           | First state when `open` is omitted. Without it, the details start open only when the call awaits approval.                                          |
| `input`       | `unknown`                                                                                                                    | —           | The call's input. A string is shown as it is, anything else as JSON.                                                                                |
| `messages`    | `Partial<GhostToolCallMessages>`                                                                                             | `"{}"`      | Text overrides, merged over the defaults.                                                                                                           |
| `name`        | `string`                                                                                                                     | Required    | The tool's name, shown in the label and used in the names of the buttons.                                                                           |
| `open`        | `boolean`                                                                                                                    | —           | Controlled open state of the details (`v-model:open`). Every change is then a request the parent may ignore.                                        |
| `output`      | `unknown`                                                                                                                    | —           | The result, or the error when `status` is `failed`.                                                                                                 |
| `status`      | `GhostToolCallStatus` `'awaiting-approval' \| 'cancelled' \| 'complete' \| 'failed' \| 'pending' \| 'rejected' \| 'running'` | `"pending"` | What is happening to the call. Only `awaiting-approval` shows Approve and Reject. Set it once `input` is final, and change it after every decision. |

| Event    | Payload                    | Description                                                                                            |
| -------- | -------------------------- | ------------------------------------------------------------------------------------------------------ |
| `decide` | `GhostToolCallDecideEvent` | Approve or Reject, once per request for approval, with the call's id and the input as it was rendered. |

| Slot       | Slot props                                                      | Description                                                                      |
| ---------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `approval` | `approve: () => void`, `decided: boolean`, `reject: () => void` | Replaces the two buttons, for example to add "Always allow" or a reason.         |
| `footer`   | `status: GhostToolCallStatus`                                   | App controls after the details, always visible, such as Cancel or Retry.         |
| `input`    | `text: string`, `value: unknown`                                | Replaces how the input is shown. While the call awaits approval, show all of it. |
| `label`    | `name: string`, `open: boolean`, `status: GhostToolCallStatus`  | Replaces the name in the button. Text and inline markup only.                    |
| `output`   | `status: GhostToolCallStatus`, `text: string`, `value: unknown` | Replaces how the result is shown.                                                |

<!-- @generated docs-api:vue/ghost-tool-call end -->

<!-- @generated docs-api:themes/ghost-tool-call begin -->

<!-- Source: packages/themes/manifests/ghost-tool-call.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostToolCall` API, which it forwards.

<!-- @generated docs-api:themes/ghost-tool-call end -->
