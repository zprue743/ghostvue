---
schemaVersion: 1.0.0
component: GhostPromptComposer
components:
  - GhostPromptComposer
  - GhostPromptComposerInput
  - GhostPromptComposerSubmit
  - GhostPromptComposerStop
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the GhostPromptComposer specification (P1–P13) for 0.9.0 on 2026-12-25, with the changes from an independent review applied. The specification was merged in PR #1083: https://github.com/zprue743/ghostvue/pull/1083 and amended in PR #1089: https://github.com/zprue743/ghostvue/pull/1089. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-prompt-composer.manifest.json
  - packages/vue/manifests/ghost-prompt-composer-input.manifest.json
  - packages/vue/manifests/ghost-prompt-composer-submit.manifest.json
  - packages/vue/manifests/ghost-prompt-composer-stop.manifest.json
  - packages/themes/manifests/ghost-prompt-composer.manifest.json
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

# GhostPromptComposer specification

> [!NOTE]
> **Status:** Approved on 2026-12-25 by zprue743 for `0.9.0`. Rules are numbered P1 to P13
> so tests and reviews can cite them.

## Purpose and user problems

The box at the bottom of a chat looks like a text field with a button. In an
assistant app it also takes pasted screenshots and dropped files, offers
mentions and slash commands, sits next to a model picker, and has to do
something sensible while a reply is still streaming.

The [chat building blocks](/specs/chat-message#chat-building-blocks) left the
composer as a recipe: a form, a [`GhostTextarea`](/specs/textarea) with
`submitOnEnter`, and a button. That still holds for a plain chat. The parts that
go wrong with attachments and streaming are not layout:

- a second press sends the same message again, or sends without its files;
- the text field is read-only while a reply streams, so the next question cannot
  be written, or writing it and pressing `Enter` interrupts the reply;
- one button switches between Send and Stop, and a press meant for one does the
  other;
- pasting a table from a spreadsheet attaches a picture of it instead of its
  text;
- a failed send has already thrown the draft away.

`GhostPromptComposer` owns those rules: one draft of text and files, sent once,
and a separate Stop.

## Non-goals

- **Sending, streaming, uploading, storing drafts.** The app does all of these.
  The component hands over a draft.
- **Suggestions for mentions and slash commands.** That is `GhostMention`, a
  separate proposed contract. This one says how the two fit together
  ([P11](#mentions-and-commands)).
- **A model or tool picker, a token counter, voice input.** These are the app's
  controls in the composer's layout. `GhostSelect` and plain text cover them.
- **Rich text.** The draft is a plain string.
- **Sending while a reply is streaming**, or a queue of messages. An app that
  allows it leaves `busy` off and offers its own Stop.
- **A keyboard shortcut for Stop.** `Escape` already closes the suggestion list
  and any dialog around the composer. Stop is one `Tab` away.
- **Native form submission.** The form never navigates or posts by itself.
- **Replacing the recipe.** A chat with text only needs no composer component.

## Public API

### Parts and exports

| Part                        | Element    | `data-part` | Responsibility                                                                                       |
| --------------------------- | ---------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| `GhostPromptComposer`       | `form`     | `root`      | Owns the draft and decides when it is sent. Provides file intake to the file upload parts inside it. |
| `GhostPromptComposerInput`  | `textarea` | `input`     | A `GhostTextarea` bound to the draft, with paste intake.                                             |
| `GhostPromptComposerSubmit` | `button`   | `submit`    | Send.                                                                                                |
| `GhostPromptComposerStop`   | `button`   | `stop`      | Stop. Rendered only while `busy`.                                                                    |

Attachments use the existing [file upload](/specs/file-upload) parts, placed
inside the composer without a `GhostFileUpload` around them:
`GhostFileUploadTrigger`, `GhostFileUploadDropzone`, `GhostFileUploadList`,
`GhostFileUploadItem` and `GhostFileUploadItemRemove`. They behave as specified
there. The composer root takes the place of the file upload root.

Also exported from `@ghostvue/vue`: the types `GhostPromptComposerProps`,
`GhostPromptComposerDraft`, `GhostPromptComposerMessages`,
`GhostPromptComposerSlotProps`, and the `Props` and `Exposed` types of each
part. `@ghostvue/themes` exports the same four parts with styles. There is no
composable in this version. The recipe is the way to build a composer from other
elements.

### Props and configuration

#### `GhostPromptComposer`

| Prop                                            | Type                                   | Default     | Contract                                                                                                             |
| ----------------------------------------------- | -------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------- |
| `modelValue`                                    | `string \| undefined`                  | `undefined` | The draft text (`v-model`).                                                                                          |
| `defaultValue`                                  | `string`                               | `''`        | First text when `modelValue` is omitted.                                                                             |
| `files`                                         | `File[] \| undefined`                  | `undefined` | The draft's files (`v-model:files`).                                                                                 |
| `defaultFiles`                                  | `File[]`                               | `[]`        | First files when `files` is omitted.                                                                                 |
| `attachments`                                   | `boolean`                              | `false`     | Accepts files. While `false`, pasted and dropped files are ignored and the file upload parts are disabled.           |
| `accept`, `maxFiles`, `maxFileSize`, `validate` | as in `GhostFileUpload`                | `undefined` | The same checks, in the same order, with the same rejections.                                                        |
| `busy`                                          | `boolean`                              | `false`     | A reply is on its way. Nothing can be sent, Stop is shown, and writing goes on ([P6](#while-a-reply-is-on-its-way)). |
| `submitDisabled`                                | `boolean`                              | `false`     | The app's own reason not to send yet, such as a running upload. Writing goes on.                                     |
| `disabled`                                      | `boolean`                              | `false`     | Disables every part.                                                                                                 |
| `messages`                                      | `Partial<GhostPromptComposerMessages>` | `{}`        | Text overrides, merged over the defaults.                                                                            |

```ts
interface GhostPromptComposerDraft {
  text: string
  files: File[]
}

interface GhostPromptComposerMessages extends GhostFileUploadMessages {
  /** Content of the send button. Default: 'Send'. */
  send: string
  /** Content of the stop button. Default: 'Stop'. */
  stop: string
}
```

#### Parts

- **`GhostPromptComposerInput`** takes the `GhostTextarea` props `rows`,
  `maxRows`, `autoResize`, `submitOnEnter` and `readonly`, with these defaults
  for a composer: one row, eight rows at most, growing with its text, and
  `Enter` sends. `submitOnEnter: false` makes `Enter` a new line, which suits
  phones. It has no placeholder or name of its own: pass `aria-label` or use a
  `<label for>`. Its text is always the composer's draft. It also accepts
  `modelValue` and `defaultValue`, so that a wrapper such as a mention input can
  pass them, but the root's draft and `defaultValue` win. Bind both roots to the
  same ref, and give both the same `defaultValue` if you set one.
- **`GhostPromptComposerSubmit`** and **`GhostPromptComposerStop`** take no
  props.

Native attributes and listeners fall through to each part's element. On the
input, a consumer `keydown` or `paste` listener runs first, and
`preventDefault()` in it cancels the composer's handling. A consumer `submit`
listener on the root also runs first, and `preventDefault()` in it stops the
send and keeps the draft.

The composer is a `<form>`, so it cannot be placed inside another form.

### v-model contracts

`modelValue` and `files` each follow `useControllableState`. Files are the same
`File` objects the app put in or the person chose, and the array is never
changed in place. `v-model:files` can be used to add a file from elsewhere, for
example from a library dialog. Such files are not checked, as in
`GhostFileUpload`.

Bind `modelValue` if a failed send should give the text back ([P5](#sending)).

### Events, callbacks, slots, and exposed methods

| Event               | Payload                                    | Timing                                                                       |
| ------------------- | ------------------------------------------ | ---------------------------------------------------------------------------- |
| `send`              | `[draft: GhostPromptComposerDraft]`        | Once per sent draft, after the composer has emptied itself ([P3](#sending)). |
| `stop`              | `[]`                                       | Each time Stop is activated ([P8](#while-a-reply-is-on-its-way)).            |
| `reject`            | `[rejections: GhostFileUploadRejection[]]` | As in `GhostFileUpload`, for chosen, dropped and pasted files.               |
| `update:modelValue` | `[text: string]`                           | On every edit, and with `''` when a draft is sent.                           |
| `update:files`      | `[files: File[]]`                          | On every change of the files, and with `[]` when a draft with files is sent. |

The event is `send`, not `submit`, so that `@submit` keeps meaning the native
event on the form.

The root's default slot gets
`{ entries, rejections, remaining, clearRejections, openPicker, canSend, busy }`.
The first five are those of `GhostFileUpload`. `canSend` is the result of
[P1](#sending). The input has no slot. The slots of Send and Stop replace their
content, for example with an icon. An icon-only button needs an `aria-label`.

Exposed: the root has `element`, `focus(options?)` and `blur()`, which act on
the input, and `openPicker()`, for an "Upload" item in a menu or an `/attach`
command. Each part has the first three for its own element.

## State model

### Sending

- **P1. What can be sent.** A draft can be sent when its text has something
  other than whitespace or it has at least one file, and the composer is not
  `busy`, `submitDisabled` or `disabled`.
- **P2. One way to send.** `Enter` in the input and the Send button both submit
  the form, so native validation of other controls in the form applies to both.
  If P1 does not hold, nothing happens: no event, no validation message, no
  focus change, and the draft stays. The composer therefore checks P1 in the key
  and click handlers, before the form is asked to submit. The rules for `Enter`
  (input methods, held keys, `Shift`) are
  [SE1 to SE7](/specs/textarea#submit-on-enter).
- **P3. A draft is sent once.** In one step, the composer takes the text and the
  files, empties both models, and then emits `send` with what it took. A second
  press finds an empty draft and does nothing. A bound model updates only with
  the parent's next render, so until then any further submission is ignored. The
  text is passed as typed, not trimmed, and the files are the same objects in
  the same order.
- **P4. Later edits do not reach a sent draft.** The payload is a copy of the
  text and of the list. Whatever the person writes next is the next draft.
- **P5. A failed send can be undone.** `send` fires after the models are
  emptied, so the app can put the draft back by setting them, at once or after a
  failed request. If the person has started writing by then, the app decides
  what to do; the example keeps the new text and offers the failed one with a
  Retry in the log.
- A parent that ignores `update:modelValue` or `update:files` keeps the draft in
  place, and can therefore be sent it again. That is the parent's choice.

### While a reply is on its way

- **P6. Writing goes on.** While `busy`, the input stays editable, files can be
  added and removed, and the draft is never cleared. `Enter` does nothing;
  `Shift+Enter` still makes a new line.
- **P7. Send and Stop are two buttons.** Stop appears next to Send and does not
  take its place, and with Stop placed before Send in a row aligned to the end,
  as in the example, Send keeps its position when Stop comes and goes. A press
  on Stop that comes too late can therefore not send a half-written draft, and a
  double press on Send cannot stop the reply.
- **P8. Stop stays available.** Each activation emits `stop`, so a person can
  try again if the first request to stop failed. A held key and the later clicks
  of a multiple click are ignored. An app treats a second `stop` for the same
  reply as harmless. Stop never changes the draft. The app ends `busy` when the
  reply has really stopped.

### Files

- **P9. Pasting.** With `attachments` on, files on the clipboard go through the
  same checks as chosen files, and the paste is prevented, but only when the
  clipboard has no text, or its text is just the names of those files. When
  there is both text and a picture of it, as from a spreadsheet, the text is
  pasted and nothing is attached. Without `attachments`, pasting is the
  browser's own.
- **P10. Uploads belong to the app.** Files are in the draft as soon as they are
  chosen. An app that uploads first keeps progress and errors per `File`, shows
  them in the list items with its own Retry, and sets `submitDisabled` until the
  uploads it needs are done. Removing a file is the app's signal to cancel its
  upload.
- Emptying the composer on send says nothing about files in the live region. The
  message in the log is the feedback.

### Mentions and commands

- **P11. Suggestions act before Enter.** `GhostMention`'s input renders the
  composer's input as its element, and both roots are bound to the same ref:

  ```vue
  <GhostPromptComposer v-model="draft" @send="send">
    <GhostMention v-model="draft" :triggers="triggers" @select="onSelect">
      <GhostMentionInput :as="GhostPromptComposerInput" aria-label="Message" />
      <GhostMentionContent><!-- options --></GhostMentionContent>
    </GhostMention>
    <GhostPromptComposerSubmit />
  </GhostPromptComposer>
  ```

  For this, the input accepts `modelValue` and `defaultValue`, emits
  `update:modelValue` with every edit, calls a passed `keydown` listener before
  its own, and exposes `element` and `focus()`. While a suggestion is active,
  `Enter` chooses it and is prevented, so nothing is sent. While suggestions are
  still loading there is none, and `Enter` sends the text as typed. The draft
  holds the inserted text only. An app that needs to know which person was meant
  keeps that from the mention's `select` event.

  The names above come from the proposed mention contract and follow it if it
  changes. The composer does not depend on it for anything else and can be built
  first.

### Form reset

- **P13. Reset restores the first draft.** A native reset of the form sets the
  text to `defaultValue` and the files to `defaultFiles`, clears `rejections`,
  and announces nothing, through the same models as any other change. This one
  reset also covers a mention input around the composer's input. As in
  [`GhostInput`](/specs/input#v-model-contracts), it happens in a task after the
  `reset` event, and a prevented reset does nothing. A `send` handler has no
  reason to reset: the draft is already empty, and a reset would run after a
  draft it has just restored.

### Loading, empty, disabled, read-only, and error states

An empty draft, `busy` and `submitDisabled` stop sending and nothing else.
`disabled` stops everything. `readonly` on the input stops editing and, through
SE6, sending with `Enter`; the Send button still sends. Rejected files are in
`rejections` until the next choice, as in `GhostFileUpload`. A failed reply is
the app's content, usually in the log.

### Async behavior

None. There are no timers and nothing is awaited, so there is no result that can
arrive late. Overlapping replies are told apart by the app.

## Consumer data

A string and `File` objects. Files are never read, copied or changed. The
payload array is new for each send and the component keeps no reference to it.

## Accessibility contract

### Semantics and relationships

- A native `<form>`, `<textarea>` and `<button>`s. The form has no name by
  default and is then not a landmark; an `aria-label` makes it one.
- The input needs a name. Development warns when it has none, since a
  placeholder is not one.
- Send is `type="submit"`. While P1 does not hold it has `aria-disabled="true"`
  and stays focusable, so sending with it does not drop focus. It is natively
  disabled only with `disabled`. An app that sets `submitDisabled` says why in
  visible text and points `aria-describedby` on Send at it.
- Stop is `type="button"`.
- File names, remove buttons and announcements are those of the
  [file upload](/specs/file-upload#accessibility-contract), pasted files
  included.

### Keyboard interaction

| Key                 | Target     | Behavior                                                                |
| ------------------- | ---------- | ----------------------------------------------------------------------- |
| `Enter`             | input      | Sends, if P1 holds. With `submitOnEnter: false`, a new line.            |
| `Shift+Enter`       | input      | A new line, also while `busy`.                                          |
| `Enter`, `Space`    | Send, Stop | Sends, or stops.                                                        |
| `Tab` / `Shift+Tab` | any        | Native order, as the app arranged the parts. `Tab` never inserts a tab. |

### Focus behavior

- **P12. Focus stays where the person works.** Sending from the input keeps
  focus in it. Sending with the button keeps focus on the button. When Stop goes
  away while it has keyboard focus (`:focus-visible`), focus moves to the input.
  After a tap or click it does not, so a phone's keyboard stays closed, the same
  rule as "Jump to latest" in the chat recipe. Adding a file never moves focus;
  removing one follows the file upload.

### Assistive technology expectations

The composer announces files and nothing else. That a reply started, finished or
was stopped is announced by the app's one status region, as in
[chat message announcements](/specs/chat-message#announcements).

## Rendering and customization

The app arranges the parts. A typical composer:

```vue
<GhostPromptComposer
  v-slot="{ entries }"
  v-model="draft"
  v-model:files="files"
  attachments
  :busy="replying"
  @send="send"
  @stop="stop"
>
  <GhostFileUploadDropzone :click-to-open="false">
    <GhostFileUploadList aria-label="Attachments">
      <GhostFileUploadItem v-for="entry in entries" :key="entry.id" :file="entry.file">
        {{ entry.file.name }}
        <GhostFileUploadItemRemove />
      </GhostFileUploadItem>
    </GhostFileUploadList>
    <GhostPromptComposerInput aria-label="Message" />
  </GhostFileUploadDropzone>
  <div class="tools">
    <GhostFileUploadTrigger>Attach</GhostFileUploadTrigger>
    <ModelPicker v-model="model" />
    <span>{{ tokens }} tokens</span>
    <GhostPromptComposerStop />
    <GhostPromptComposerSubmit />
  </div>
</GhostPromptComposer>
```

Stable hooks: the classes `ghost-prompt-composer`,
`ghost-prompt-composer-input`, `ghost-prompt-composer-submit` and
`ghost-prompt-composer-stop`, `data-part`, and on the root `data-busy` and
`data-can-send`. The file input and live region that the root adds are not
hooks, as in the file upload.

The themed recipe draws one frame around everything and shows the focus ring on
the frame while the input has focus, so the text area itself has no second
border. The input and the first control share the frame's inline inset. Send
is a solid accent button, muted when unavailable. Stop has a neutral outline.
Both are rounded and reserve a touch target even with a mouse. The app owns
the row of tools. The examples keep Send at the inline end and let upload
feedback and the model picker use another line on a phone. With reduced
motion, the frame, Send, Stop and Attach change state without transitions.

## Environment behavior

### SSR and hydration

Deterministic from props. Files are normally empty on the server. As with any
form handled by JavaScript, pressing Send before hydration submits the page's
form natively; an app that streams HTML early keeps the composer `disabled`
until it is mounted.

### Mobile and touch

`Enter` on a phone keyboard sends unless `submitOnEnter` is off, in which case
the Send button is the only way. Pass `enterkeyhint="send"` in the first case.
Buttons meet `--ghost-control-touch-min` on coarse pointers. There is no
dropping on touch, so a composer with attachments needs the attach button.

## Performance

A keystroke updates the string and the input's height. Files are held shallowly.
The only document listeners are the file upload's shared drop guard, while a
drop zone is mounted.

## Composition

`GhostTextarea`, `useGhostFileUpload` and the file upload parts,
`useControllableState` and `useGhostId`. No existing component changes: the file
upload parts already take their state from a provided context, and the composer
provides one. It also renders the file input and the live region that
`GhostFileUpload` renders, and keeps the `files` state itself, because the
upload's own `clear()` announces, which P3 must not.

The composer sits below the log from the
[streaming chat](/specs/chat-message#end-to-end-streaming-chat). `busy` is true
from the send until that reply is complete, stopped or failed.

## Test plan

| Rule  | What would break it                                                       | Evidence                                                                                                                                  |
| ----- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| P1 P2 | Whitespace is sent, or `Enter` sends what the button would not.           | Vue test over both ways and every blocking state. Browser test with an invalid required select, busy and not busy.                        |
| P3    | Two quick presses send twice, or the text goes without its files.         | Browser test: double click, held `Enter`, `Enter` then click. Exactly one event, same `File`s. Vue test with two submissions in one tick. |
| P4    | Typing right after sending changes the sent message.                      | Vue test that edits both models after `send`.                                                                                             |
| P5    | A failed request loses the draft, or restoring it wipes the next one.     | Vue test that restores in the handler. Browser test of the example's Retry.                                                               |
| P6    | The next question is lost when a reply ends or is stopped.                | Browser test: write while busy, press `Enter`, stop, then send.                                                                           |
| P7 P8 | A late Stop sends, or a failed stop cannot be tried again.                | Browser test that ends `busy` between press and release, and compares Send's position.                                                    |
| P9    | A spreadsheet paste becomes a picture, or a pasted file name is inserted. | Browser tests with constructed clipboard data for each combination.                                                                       |
| P10   | A message goes out with an upload that failed.                            | Browser test: one upload fails, Retry works, then one send with both files.                                                               |
| P11   | Choosing a mention with `Enter` sends the message.                        | Browser test with `GhostMention`, once both exist, for `@` and `/`, while loading, and after a form reset.                                |
| P12   | Stopping by keyboard drops focus to the page.                             | Browser tests with `toBeFocused()`, by key and by click.                                                                                  |
| P13   | Reset clears the text but leaves the files.                               | Vue tests, bound and unbound, and a prevented reset.                                                                                      |

- The full path: paste a file, choose a mention and a slash command, pick a
  model, send, and compare the one payload with the draft.
- Text entry with an input method composing, in Chromium and WebKit.
- What each browser puts on the clipboard for a file copied from the system's
  file manager, checked by hand on macOS and Windows for P9 and recorded.
- SSR and hydration. axe empty, with files, busy and disabled. Right-to-left.
  Chromium, Firefox and WebKit.
- Types: the payload, the models and the slot props.
- Visual baselines from the examples, with `pnpm test:visual:docker`.
- Manual before `stable`: NVDA with Firefox, VoiceOver with Safari, and Safari
  on iOS with its keyboard open.

## Documentation plan

`docs/components/prompt-composer.md` with a text-only composer, attachments with
simulated uploads and Retry, a model picker and a token count, Stop during a
simulated stream, and restoring a failed draft. It links to the plain recipe for
chats that need neither files nor Stop. The streaming chat example keeps its
recipe.

## Compatibility and release impact

Additive: four new parts and a new recipe in `default.css`. Minor Changesets for
`@ghostvue/vue` and `@ghostvue/themes`. No existing component changes.

This revises a decision in the
[chat message specification](/specs/chat-message), which lists a composer
component as a non-goal because the rest was an ordinary form. If this contract
is approved, that sentence and its table row get a link here in the same pull
request that records the approval. The recipe stays supported.

`busy` is not the shared name `loading`, on purpose. `loading` says that a
control is waiting; here only sending waits and the control stays in use. The
repository maintainers own this exception, to be reviewed before the component
becomes `stable`.

After release, P1 to P13 and the order of the events are public behavior.

## Open architectural questions

None that block. The choices a reviewer may want to change are two buttons
instead of one that switches (P7), and emptying the draft before `send` rather
than when the app confirms (P3, P5).
