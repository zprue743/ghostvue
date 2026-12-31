# GhostChatMessage

`GhostChatMessage` is one message in a conversation: who sent it, which side
it sits on, its content, and whether it is still arriving. Import it from
`@ghostvue/themes` for chat bubbles. A whole chat view is composed from it,
the [scroll area](./scroll-area.md#stick-to-bottom) with `stickToBottom`,
and [`GhostTextarea`](./textarea.md#submit-on-enter) with `submitOnEnter`, as
the next example shows. To style messages yourself, see
[Advanced: headless composition](#advanced-headless-composition).

## Build a chat {#build-a-chat}

<GhostExample id="chat-message/streaming-chat" />

Type a message and press `Enter`. The assistant's reply arrives as a typing
indicator, shows two progress summaries, then streams in word by word with a
[caret](#streaming-caret) at its end, and the log follows it. Scroll up to pause
following. **Jump to latest** appears beside the heading and counts replies
that finished while you were away.
Check **Simulate a dropped connection** to see a failed reply.

The example puts the pieces together like this:

- **Log.** [`useGhostScrollArea`](./scroll-area.md#advanced-headless-composition)
  binds the same scrolling behavior as `GhostScrollArea` directly to a named
  region. Inside it, an `<ol role="list">` has one `<li>` per message, keyed
  by message id. The explicit `role="list"` keeps list
  semantics in WebKit after the bullets are removed. A `minmax(0, 1fr)` grid
  row gives the log the remaining height. As the draft grows, the log gets
  shorter and the chat stays the same height.
- **Messages.** `side="end"` for the current user, `status` for arrival, and
  `typing-label` with the author's name. The reply is one message that goes
  `typing → streaming → complete` on the same component instance, so it keeps
  its place and DOM identity.
- **Long conversations.** Keep a reactive reference to the reply for each
  request. Its slot reads the text and steps, so each chunk updates just
  that reply. The list uses `v-memo` for rows whose props and slots have
  stayed the same. If you add editable authors or other changing row props,
  include those in the memo too.
- **Progress summaries.** A [`GhostReasoning`](./reasoning.md) before the reply
  text. The first summary switches the message from `typing` to `streaming`, and
  the summaries close when the reply text starts. The example hides the caret
  while the summary is the only content. It appears with the first word.
- **Jump to latest.** The heading reserves space for the button so it never
  covers a reply. The button comes after the log in Tab order. Activating
  it calls `scrollToBottom()` and resumes following. A keyboard activation
  moves focus to the composer first. A click or tap leaves focus alone so a
  phone's keyboard stays closed.
- **Composer.** A `<form>` with a `GhostTextarea` (`submit-on-enter`,
  `auto-resize`, `max-rows`, `readonly` while sending,
  `enterkeyhint="send"`) and a visible key hint wired through
  `aria-describedby`. The form's `submit` handler ignores an empty draft.
- **Announcements.** One status region, described below.

## Sides {#sides}

<GhostExample id="chat-message/sides" />

`side` is `start` (the default) or `end`. It is logical: in a right-to-left
layout `end` sits on the left. It only changes `data-side` and the themed
layout, never the DOM order or reading order. Conventionally `end` is the
current user. The themed recipe colors `start` bubbles with the muted surface
and `end` bubbles with the primary action colors; links in an `end` bubble use
the text color and stay underlined. The avatar stays beside the author even
when a reply grows or the footer takes several lines.

## Typing and streaming {#statuses}

<GhostExample id="chat-message/typing" />

`status` describes arrival only:

| `status`    | Bubble shows                                  |
| ----------- | --------------------------------------------- |
| `complete`  | The default slot. The default status.         |
| `typing`    | Three dots and the visually hidden label.     |
| `streaming` | The default slot as it grows, chunk by chunk. |

The dots are hidden from assistive technology; a screen reader reads
`typingLabel` instead ("Tideline is typing"). The themed dots pulse, and
are static under `prefers-reduced-motion: reduce`. The component never changes
`status` on its own and never times out; when a stream stops, set `complete`
and show the error in the `footer` slot. Delivery state (sent, failed, read)
is your data and also goes in the `footer`.

### Streaming caret {#streaming-caret}

While `status` is `streaming`, the theme draws a thin bar in the text color after
the last character, so a reply that pauses does not look finished. It does not
blink, it moves no text, and it is neither read out nor copied.

- **Pass plain text directly.** Each paragraph follows its own writing
  direction, even if the conversation runs the other way. Wrapping the
  whole reply in `<bdi>` would isolate the text from its caret. With rich
  content, put `dir="auto"` on the paragraph that holds both.
- **Put rendered Markdown in `.ghost-prose`.** The caret then stands at the end
  of the last paragraph, heading or list item. After a code block or a table
  there is none. Leave no loose text after the prose block: the caret would stay
  in front of it.
- After any other block element the caret takes a line of its own, and the bubble
  loses that line on `complete`. Use `.ghost-prose`, or turn the caret off.

To turn it off:

```css
.ghost-chat-message[data-status='streaming'] > [data-part='bubble']::after,
.ghost-chat-message[data-status='streaming']
  > [data-part='bubble']
  > .ghost-prose
  :is(p, li, h1, h2, h3, h4, h5, h6)::after {
  content: none;
}
```

### Stop a reply {#stop-a-reply}

[`GhostPromptComposer`](./prompt-composer.md#send-and-stop) has the Stop button,
and its example ends a simulated reply. The part that is easy to get wrong is the
text that arrives after Stop:

- Give each reply its own message id and its own `AbortController`. Write a chunk
  to the message with that id, and only while that controller is not aborted. A
  late chunk then reaches neither the stopped reply nor the next one.
- On Stop, abort, set the message to `complete`, keep its text, write "Stopped"
  in the `footer`, and announce "Reply stopped" once in place of the arrival.
- Remove a reply that is stopped while it is still `typing`. It has nothing to
  show.
- Abort when the chat unmounts.

## Markdown and code {#markdown}

<GhostExample id="chat-message/markdown" />

Press **Ask again** to see the reply arrive in small chunks.

Put a `.ghost-prose` block directly in the default slot. On the `start` side,
the theme gives it the available column up to 48rem, without a second surface
around the code. Direct reasoning, tool calls and code blocks get the same
space. On a phone the avatar sits beside the header, leaving the full width
below for the answer and its sources. Plain messages keep their bubbles. See the
[deployment assistant](./prompt-composer.md#assistant) for a complete thread.

If you load only component styles with the resolver, import
`@ghostvue/themes/recipes/prose.css` for Markdown typography.
[`default.css` already includes it](../themes/prose.md).

- **Read all of the text again on each chunk.** A chunk can end inside a fence, a
  link or a word. Keep the whole text in the message and work the blocks out from
  it.
- **Wait with an unfinished last line** that is only a list mark or may become a
  fence. Otherwise its marks show up for a moment. When the reply has ended, or
  after Stop, read that line as it is.
- **Pass the text of a fence to [`GhostCodeBlock`](./code-block.md)** as `code`.
  Copy then gives exactly what was sent. The example turns `copyable` on when the
  fence has closed or the reply has ended, so nobody copies half of it.
- **Use the position of a block as its key.** Blocks are only added at the end, so
  finished ones keep their elements, and with them focus and selected text.
- **Do not pass a reply to `v-html`.** It is untrusted text, and markup in it would
  run in your page. The example writes each part as text and makes links only of
  `http` and `https` addresses.
- **Use a Markdown library.** The example reads only paragraphs, lists, inline code,
  links and fences. Take the tokens from a library such as markdown-it or marked
  and write them the same way.

A code block shows its source and never runs it. To show a page that an assistant
wrote, wait until its fence has closed and put it in an `<iframe>` with
`sandbox="allow-scripts"`. Leave out `allow-same-origin`, which would give it access
to your page.

## Days, groups and versions {#history}

<GhostExample id="chat-message/history" />

The example uses the component as it is. What counts as a group or a version is
up to your app.

- **One list per day.** Each day is a section with a heading and its own
  `<ol role="list">`, so a screen reader user can jump by day. Work the day out
  in one time zone that you name, so the server and the browser agree.
- **Groups come from the data.** A message continues a group when the one before
  it has the same author and the same day. Work that out on every render, and a
  message that comes or goes regroups its neighbors.
- **A continued message keeps its name.** It has no `header`, so give it an
  `aria-label` such as "Northstar Studio, 10:43". An empty element of the avatar's size in the
  `avatar` slot keeps the bubbles in line.
- **Keep the id of the chosen version, not its position.** Show the newest
  version until someone chooses. Whoever asks for a new version gets to see it; a
  version that arrives in another way does not replace a chosen one.
- **Say where you are.** The footer shows "2 of 3", and each press announces
  "Version 2 of 3" in the one status region. At either end the button gets
  `aria-disabled="true"`, keeps focus and does nothing.

## Slots

| Slot      | Part     | Use for                                                                       |
| --------- | -------- | ----------------------------------------------------------------------------- |
| `avatar`  | `avatar` | A `GhostAvatar`. Add `aria-hidden="true"` when the header names the author.   |
| `header`  | `header` | Author and `<time datetime>`. Names the message.                              |
| `default` | `bubble` | Message content. Not rendered while `status` is `typing`.                     |
| `footer`  | `footer` | Delivery state, errors (`GhostInlineAlert`), and actions such as Copy, Retry. |

Each part is rendered only when its slot is provided, except `bubble`, which
is always there. Message text is rendered by your slot markup, so Vue escapes
it; if you render HTML from a model with `v-html`, sanitize it yourself.

## Accessibility

- **One article per message.** The root is an `<article>`. With a `header`
  slot it is named by the header (`aria-labelledby`), so screen-reader article
  navigation reads "Northstar Studio, 10:42" for each message. A consumer `aria-label` or
  `aria-labelledby` replaces that name. Without a header the article has no
  name, which is valid. If you regroup messages, the name follows the
  header as it appears or disappears on the same article.
- **No `aria-busy`.** Some screen readers leave busy content out of browse
  mode, which would hide the typing label and the partial reply.
- **Not a live region.** Do not put `role="log"` or `aria-live` on the log: it
  would read a streamed reply as a burst of fragments. Use one status region.
- **Focus.** The message is not focusable and adds no key handlers. Links and
  buttons in slots keep their own tab order. `GhostScrollArea` never scrolls a
  keyboard-focused control in an earlier message out of view.

### Announcements {#announcements}

Render one `<GhostVisuallyHidden role="status" aria-atomic="true">` outside the
log. `role="status"` is polite, so announcements wait for current speech and
never move focus. Write each announcement as a fresh change: clear the
region, set the text on a later tick, and clear it again after a few seconds.
Then two identical announcements in a row are both spoken, and browse mode
does not find a stale copy after the log.

| When                                         | Announce                                        |
| -------------------------------------------- | ----------------------------------------------- |
| Someone else's message arrives complete      | Author and full text ("Ada: The standup…")      |
| Someone else's reply starts typing/streaming | Once: "Assistant is replying"                   |
| A streamed reply completes                   | Author and the start of the text, not all of it |
| A send or stream fails                       | Once: "Reply failed", instead of the arrival    |
| Your own message, each streamed chunk        | Nothing                                         |

Announcements happen whether or not the log is following, so a reader who has
scrolled up still hears new replies.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, the headless `GhostChatMessage`
from `@ghostvue/vue` renders the same article and parts with no styles.
`useGhostChatMessage({ side, status, hasHeader })` returns `rootProps`,
`avatarProps`, `headerProps` (with the generated header id), `bubbleProps`,
`footerProps`, and `typingProps` so a fully custom template can reproduce the
same structure.

<GhostExample id="chat-message/headless" />

The example places the parts with grid areas on the root and colors bubbles
by `data-side` in its own stylesheet. It reads semantic tokens with
system-color fallbacks, so the copied source also works without a theme.

### Styling hooks

Parts are direct children of the root in the order `avatar`, `header`,
`bubble`, `footer`, so place them with grid areas on the root; there are no
wrapper elements. Hooks:

- class `ghost-chat-message` on the root
- `data-part="root" | "avatar" | "header" | "bubble" | "footer" | "typing" | "typing-dot"`
- `data-side="start" | "end"` and `data-status="complete" | "typing" | "streaming"` on the root

```css
.ghost-chat-message[data-side='end'] > [data-part='bubble'] {
  background: var(--brand-bubble-bg);
}
```

<!-- @generated docs-api:styling/ghost-chat-message begin -->

<!-- Source: styling in packages/vue/manifests/ghost-chat-message.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component          | Hook                                             | Description                                                                              |
| ------------------ | ------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `GhostChatMessage` | `data-part="root"`                               | The &lt;article&gt; root with data-side and data-status.                                 |
| `GhostChatMessage` | `data-part="avatar"`                             | Avatar slot wrapper. Rendered only when the avatar slot is provided.                     |
| `GhostChatMessage` | `data-part="header"`                             | Header slot wrapper with a generated id. Rendered only when the header slot is provided. |
| `GhostChatMessage` | `data-part="bubble"`                             | Message content. Always rendered, including while typing.                                |
| `GhostChatMessage` | `data-part="footer"`                             | Footer slot wrapper. Rendered only when the footer slot is provided.                     |
| `GhostChatMessage` | `data-part="typing"`                             | Typing indicator inside the bubble while status is typing.                               |
| `GhostChatMessage` | `data-part="typing-dot"`                         | One of three aria-hidden dots inside the typing part.                                    |
| `GhostChatMessage` | `data-side`: `start`, `end`                      | Inline side on the root. Logical, so end sits on the left in RTL.                        |
| `GhostChatMessage` | `data-status`: `complete`, `typing`, `streaming` | Arrival state on the root.                                                               |

<!-- @generated docs-api:styling/ghost-chat-message end -->

## API

<!-- @generated docs-api:vue/ghost-chat-message begin -->

<!-- Source: packages/vue/manifests/ghost-chat-message.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                                             | Default      | Description                                                                                                                               |
| ------------- | ---------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `side`        | `GhostChatMessageSide` `'end' \| 'start'`                        | `"start"`    | Which inline side the message sits on. Never changes DOM or reading order, only `data-side` and the themed layout.                        |
| `status`      | `GhostChatMessageStatus` `'complete' \| 'streaming' \| 'typing'` | `"complete"` | Arrival state. `typing` renders the typing indicator instead of the default slot. The component never sets `aria-busy`.                   |
| `typingLabel` | `string`                                                         | `"Typing"`   | Visually hidden text read in place of the typing dots while `status` is `typing`. Localize it, usually with the author ("Ada is typing"). |

| Slot      | Slot props | Description                                                                               |
| --------- | ---------- | ----------------------------------------------------------------------------------------- |
| `avatar`  | —          | Avatar part, usually a GhostAvatar. Mark it aria-hidden when the header names the author. |
| `default` | —          | Bubble content. Not rendered while status is typing.                                      |
| `footer`  | —          | Footer part for delivery state, errors, actions, and reactions.                           |
| `header`  | —          | Header part with author and time. Becomes the article's accessible name.                  |

<!-- @generated docs-api:vue/ghost-chat-message end -->

<!-- @generated docs-api:themes/ghost-chat-message begin -->

<!-- Source: packages/themes/manifests/ghost-chat-message.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostChatMessage` API, which it forwards.

<!-- @generated docs-api:themes/ghost-chat-message end -->

See the [GhostChatMessage specification](/specs/chat-message) for the
complete behavior and compatibility contract.
