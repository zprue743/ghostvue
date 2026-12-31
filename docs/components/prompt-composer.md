# GhostPromptComposer

`GhostPromptComposer` is the box at the bottom of an assistant chat: a growing
text field, attachments, Send, and Stop while a reply is on its way. It owns one
draft of text and files and hands it to your app once. Import it from
`@ghostvue/themes`. To style it yourself, see
[Advanced: headless composition](#advanced-headless-composition).

A chat that needs neither files nor Stop does not need this component. The
[streaming chat](./chat-message.md#build-a-chat) builds its input from a form,
a text area and a button.

## Try the deployment assistant {#assistant}

Send the suggested question to check a Tideline rollout. Review the exact
metrics request, then approve or reject it. You can keep typing the next
question while you wait. The demo simulates every request locally.

<GhostExample id="prompt-composer/assistant" />

The app keeps one [message](./chat-message.md) per reply. The first
[progress summary](./reasoning.md) replaces the typing dots. A
[tool call](./tool-call.md) waits for approval before the answer streams.
Check the [citation](./citation.md) by focusing the marker, or use the source
link below the answer on touch screens.

A prompt may use a different writing direction from the rest of the chat.
Set `dir="auto"` on the input and the submitted text so punctuation stays
with the sentence. Leave the surrounding controls in the page's direction.

The reply holds its own progress, tool request and source. Its slot reads
the arriving text, so older messages stay still as the answer grows.
For fast streams, show the first word immediately and group words that
arrive within 50 ms of each update. This limits how often the scroll area
has to check which links and buttons are reachable by Tab. Write the full
text before marking the reply complete. If the reader presses Stop, keep
what was visible and discard the rest.

Scroll up to read an earlier reply. **Jump to latest** takes the place of
the shortcut hint and leaves the whole conversation visible. Press it with
the keyboard to return to the draft.

Keep the log outside live regions. Announce the start, the approval request and
the outcome once each. When you wire up a real tool, check the call ID and the
exact input on the server before running it.

## Send and stop {#send-and-stop}

<GhostExample id="prompt-composer/text-only" />

You arrange the parts. Your app does three things:

1. **Handle `send`.** It gets a draft with `text` and `files`. The composer is
   already empty by then. The text is as typed, so trim it if you want to.
2. **Set `busy` while a reply is on its way.** The person can write the next
   message, but nothing is sent until you turn `busy` off.
3. **Handle `stop`.** Turn `busy` off when the reply has really stopped. The event
   can come again for the same reply, so a second one must be harmless. Text that
   arrives after Stop must not be shown, as described in
   [Stop a reply](./chat-message.md#stop-a-reply).

Put Stop before Send in a row that is aligned to the end. Send then keeps its
place when Stop comes and goes. Keep enough room for both buttons even when
the draft is empty. In a narrow composer, let a model picker or upload
message take its own line before squeezing a button label. With reduced
motion the frame and its actions switch states immediately.

`Enter` sends and `Shift+Enter` makes a new line. With
`:submit-on-enter="false"` on the input, `Enter` makes a new line too, which
suits phones.

> [!NOTE]
> The composer is a `<form>`. Do not put it inside another form, and do not use
> `@submit.prevent` on it: a prevented `submit` means "do not send".

### Name the input {#name-the-input}

Pass `aria-label`, or give the input an `id` and add a `<label for>`. A
placeholder is not a name. An input without one logs
[GHOST182](../warnings.md#ghost182) in development.

## Attachments {#attachments}

<GhostExample id="prompt-composer/attachments" />

Set `attachments` and use the [file upload](./file-upload.md) parts inside the
composer, without a `GhostFileUpload` around them. `accept`, `max-files`,
`max-file-size` and `validate` work as they do there, for files that are chosen,
dropped or pasted.

- **Pasting.** A pasted screenshot is attached. When the clipboard holds text and
  a picture of it, as from a spreadsheet, the text is pasted and nothing is
  attached.
- **Uploads are yours.** A file is in the draft as soon as it is chosen. If you
  upload first, keep the progress per `File` and set `submit-disabled` until the
  uploads are done. A file that leaves the draft is your signal to cancel its
  upload.
- **Say why Send waits.** Show the reason as text and point `aria-describedby` on
  Send at it.
- **Add files from elsewhere** with `v-model:files`, for example from a library
  dialog. Those files are not checked.

Keep the filename and upload state together so a long name can wrap without
breaking up Retry. The themed input starts at the same inset as Attach.

There is no dropping on touch screens, so keep an attach button. To open the file
picker from a menu item, call `openPicker()` from the slot or the template ref.

## Your own controls {#controls}

<GhostExample id="prompt-composer/model-picker" />

A model menu, a token count or a microphone button are your own controls in the
composer. This menu is `required`, so sending without a model asks for one and
keeps the draft. `submit-disabled` holds back a prompt that is too long.

## Mentions and commands {#mentions}

<GhostExample id="prompt-composer/mentions" />

Put [`GhostMention`](./mention.md) inside the composer, bind both to the same
ref, and pass `GhostPromptComposerInput` as `as` of `GhostMentionInput`. `Enter`
then chooses a highlighted suggestion and sends only when there is none, also
while suggestions are still loading.

The draft holds the text only. To know which document or person was meant, keep
the `select` events and compare them with the text you get in `send`.

## Bring a failed draft back {#failed-draft}

<GhostExample id="prompt-composer/failed-draft" />

The composer empties itself before your request starts. If the request fails,
write the draft back into the bound models. If the person has started a new
message by then, keep it, and offer Retry next to the failed one. Send the first
message in this example and wait, then send it again and write something at once.

## Reset

A native reset of the form restores `default-value` and `default-files`. You do
not need one after sending.

## Accessibility

- **Focus stays where the person works.** Sending keeps focus in the input or on
  Send. When Stop goes away while it has keyboard focus, focus moves to the
  input. After a tap it does not, so a phone's keyboard stays closed.
- **Send stays reachable.** While the draft cannot be sent, Send has
  `aria-disabled` and does nothing. Only `disabled` on the composer disables it.
- **Files are announced** when they are added, rejected or removed, as in
  [file upload](./file-upload.md). Emptying the composer is not announced.
- **Replies are yours to announce.** Write "Assistant is replying" and "Reply
  stopped" into one status region, as in
  [Announcements](./chat-message.md#announcements).
- **Icon buttons** need an `aria-label`.

Screen reader checks with NVDA and VoiceOver, and a check in Safari on iOS with
its keyboard open, have not been done yet. Pasting a file that was copied in the
file manager of macOS or Windows has not been checked by hand either.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, the same four parts from
`@ghostvue/vue` render the same markup without styles.

<GhostExample id="prompt-composer/headless" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-prompt-composer begin -->

<!-- Source: styling in packages/vue/manifests/ghost-prompt-composer.manifest.json, packages/vue/manifests/ghost-prompt-composer-input.manifest.json, packages/vue/manifests/ghost-prompt-composer-stop.manifest.json, packages/vue/manifests/ghost-prompt-composer-submit.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                   | Hook                       | Description                                                                                                                          |
| --------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `GhostPromptComposer`       | `data-part="root"`         | The form. Consumer class, style, attributes and listeners land here. The file input and the live region in it are not styling hooks. |
| `GhostPromptComposer`       | `data-busy` (presence)     | Present on the root while busy is set.                                                                                               |
| `GhostPromptComposer`       | `data-can-send` (presence) | Present on the root while the draft can be sent.                                                                                     |
| `GhostPromptComposerInput`  | `data-part="input"`        | The textarea.                                                                                                                        |
| `GhostPromptComposerInput`  | `data-state="disabled"`    | The composer is disabled.                                                                                                            |
| `GhostPromptComposerInput`  | `data-state="readonly"`    | The readonly prop is set.                                                                                                            |
| `GhostPromptComposerStop`   | `data-part="stop"`         | The stop button, rendered only while busy.                                                                                           |
| `GhostPromptComposerStop`   | `data-state="disabled"`    | The composer is disabled.                                                                                                            |
| `GhostPromptComposerSubmit` | `data-part="submit"`       | The send button.                                                                                                                     |
| `GhostPromptComposerSubmit` | `data-state="disabled"`    | The composer is disabled.                                                                                                            |

The components on this page also set `[aria-disabled]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-prompt-composer end -->

## API

### GhostPromptComposer

<!-- @generated docs-api:vue/ghost-prompt-composer begin -->

<!-- Source: packages/vue/manifests/ghost-prompt-composer.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                                   | Default | Description                                                                          |
| ---------------- | -------------------------------------- | ------- | ------------------------------------------------------------------------------------ |
| `accept`         | `string`                               | —       | Native `accept` grammar: a picker hint that is also enforced on intake.              |
| `attachments`    | `boolean`                              | `false` | Accepts files. While `false`, the file upload parts are disabled.                    |
| `busy`           | `boolean`                              | `false` | A reply is on its way. Nothing can be sent, Stop is shown, and writing goes on.      |
| `defaultFiles`   | `File[]`                               | `"[]"`  | First files when `files` is omitted, and the files a form reset restores.            |
| `defaultValue`   | `string`                               | `""`    | First text when `modelValue` is omitted, and the text a form reset restores.         |
| `disabled`       | `boolean`                              | `false` | Disables every part.                                                                 |
| `files`          | `File[]`                               | —       | The draft's files (`v-model:files`). `undefined` is uncontrolled.                    |
| `maxFiles`       | `number`                               | —       | Most files in one draft. Floored; not finite or below 1 is unlimited.                |
| `maxFileSize`    | `number`                               | —       | Per-file limit in bytes; equal is accepted. Not finite or negative is unset.         |
| `messages`       | `Partial<GhostPromptComposerMessages>` | `"{}"`  | Text overrides, merged over the defaults.                                            |
| `modelValue`     | `string`                               | —       | The draft text (`v-model`). `undefined` is uncontrolled.                             |
| `submitDisabled` | `boolean`                              | `false` | The app's own reason not to send yet, such as a running upload. Writing goes on.     |
| `validate`       | `GhostFileUploadValidate`              | —       | Synchronous, pure check after `accept` and `maxFileSize`; return a string to reject. |

| Event    | Payload                      | Description                                                                                                   |
| -------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `reject` | `GhostFileUploadRejection[]` | Once per choice, drop or paste with at least one file that was not added.                                     |
| `send`   | `GhostPromptComposerDraft`   | Once per sent draft, after the composer has emptied itself, with the text as typed and the same File objects. |
| `stop`   | `void`                       | Each time Stop is activated. May fire again for the same reply.                                               |

| Slot      | Slot props                                                                                                                                                                                                                    | Description                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `default` | `busy: boolean`, `canSend: boolean`, `clearRejections: () => void`, `entries: readonly GhostFileUploadEntry[]`, `openPicker: () => void`, `rejections: readonly GhostFileUploadRejection[]`, `remaining: number \| undefined` | The parts, in the app's own layout, with the draft's files and state. |

<!-- @generated docs-api:vue/ghost-prompt-composer end -->

<!-- @generated docs-api:themes/ghost-prompt-composer begin -->

<!-- Source: packages/themes/manifests/ghost-prompt-composer.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostPromptComposer` API, which it forwards.

<!-- @generated docs-api:themes/ghost-prompt-composer end -->

### GhostPromptComposerInput

<!-- @generated docs-api:vue/ghost-prompt-composer-input begin -->

<!-- Source: packages/vue/manifests/ghost-prompt-composer-input.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop            | Type      | Default | Description                                                                    |
| --------------- | --------- | ------- | ------------------------------------------------------------------------------ |
| `autoResize`    | `boolean` | `true`  | Grow with the text.                                                            |
| `defaultValue`  | `string`  | —       | Accepted for wrappers such as a mention input; the root's `defaultValue` wins. |
| `maxRows`       | `number`  | `8`     | Largest height in rows while `autoResize` is on; longer text scrolls.          |
| `modelValue`    | `string`  | —       | Accepted for wrappers such as a mention input; the root's draft wins.          |
| `readonly`      | `boolean` | `false` | Stops editing and sending with `Enter`. Send still sends.                      |
| `rows`          | `number`  | `1`     | Smallest height in rows.                                                       |
| `submitOnEnter` | `boolean` | `true`  | `Enter` sends the draft. `false` makes `Enter` a new line.                     |

<!-- @generated docs-api:vue/ghost-prompt-composer-input end -->

### GhostPromptComposerSubmit

<!-- @generated docs-api:vue/ghost-prompt-composer-submit begin -->

<!-- Source: packages/vue/manifests/ghost-prompt-composer-submit.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot      | Slot props | Description                                                                           |
| --------- | ---------- | ------------------------------------------------------------------------------------- |
| `default` | —          | Replaces the text, for example with an icon. An icon-only button needs an aria-label. |

<!-- @generated docs-api:vue/ghost-prompt-composer-submit end -->

### GhostPromptComposerStop

<!-- @generated docs-api:vue/ghost-prompt-composer-stop begin -->

<!-- Source: packages/vue/manifests/ghost-prompt-composer-stop.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot      | Slot props | Description                                                                           |
| --------- | ---------- | ------------------------------------------------------------------------------------- |
| `default` | —          | Replaces the text, for example with an icon. An icon-only button needs an aria-label. |

<!-- @generated docs-api:vue/ghost-prompt-composer-stop end -->
