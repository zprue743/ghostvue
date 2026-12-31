---
schemaVersion: 1.0.0
component: GhostChatMessage
components:
  - GhostChatMessage
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the GhostChatMessage specification and the chat building blocks it defines (CM1–CM10 and the streaming chat trace) on 2026-12-01, directing that every change recommended by the independent first review be applied and then approved; those changes are in PR #706: https://github.com/zprue743/ghostvue/pull/706. Design approval only; not merge approval of any implementation or release inclusion. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1213: https://github.com/zprue743/ghostvue/pull/1213. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-chat-message.manifest.json
  - packages/themes/manifests/ghost-chat-message.manifest.json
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

# GhostChatMessage specification

**Status:** Approved on 2026-12-01 by @zprue743 for 0.4.0 (design approval; see the frontmatter evidence). This spec defines `GhostChatMessage` and the
GhostVue chat building blocks as a set: which pieces ship as components or
props, which stay documented recipes, and how they work together in a
streaming chat. Two amendments ship with it: `stickToBottom` on
[GhostScrollArea](/specs/scroll-area#stick-to-bottom) and `submitOnEnter` on
[GhostTextarea](/specs/textarea#submit-on-enter).

> **Amendment (approved 2026-12-26, implemented):** a caret while a reply
> streams, and examples for stopping a reply, grouping and versions. See the
> [amendment](#chat-0-9-0-amendment), which also says what waits.

## Purpose and user problems

Apps built on GhostVue keep rebuilding the same chat view: a message log that
follows streaming replies, message bubbles that sit on the sender's side, a
composer where `Enter` sends and `Shift+Enter` breaks a line, and a typing
indicator. Without library support, each app styles `GhostCard`s as bubbles,
uses a `GhostBadge` as the typing indicator, writes its own `Enter` handler
(usually without IME handling), and sets `scrollTop` after every chunk
(usually without letting the reader scroll up). Each one also has to work out,
alone, how a screen-reader user hears new messages without hearing every
streamed word.

`GhostChatMessage` is one message in a conversation: who sent it, which side
it sits on, its content, and whether it is still arriving. It gives themes one
styling target for bubbles and gives assistive technology a consistent
per-message structure. The rest of the chat view is composed from existing
components, two small amendments, and the recipe in this spec.

## Non-goals

- A chat container, message list, or conversation component. The log is a
  `GhostScrollArea` with `stickToBottom` around a consumer list.
- A composer component. The composer is a form with `GhostTextarea`
  (`submitOnEnter`) and a submit button. A composer with attachments and a stop
  button has its own contract, [GhostPromptComposer](/specs/prompt-composer).
- Transport, streaming, message storage, retries, or optimistic updates. The
  app owns data; components render what they are given.
- Markdown rendering, syntax highlighting, attachments, reactions, threads,
  read receipts, or presence. Consumers put those in the default or `footer`
  slot.
- Message grouping (collapsing consecutive messages from one sender), date
  separators, and "new messages" dividers. These are recipe-level layout; a
  later spec can add them if apps keep rebuilding them.
- Virtualized history and loading older messages on scroll. See the
  ScrollArea non-goals.
- Announcing messages. The component adds no live region; the recipe owns one
  status region for the whole log (see [Announcements](#announcements)).

## Chat building blocks

Each piece from the app-builder report, and what ships for it:

| Piece                    | Ships as                                                                                        | Why                                                                                                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Log that follows streams | `stickToBottom` on `GhostScrollArea` ([ST1–ST12](/specs/scroll-area#stick-to-bottom))           | The hard part is telling the reader's scroll from content growth without racing. It needs the scroll area's own observers, so it is a prop, not a recipe.                |
| Message bubble           | `GhostChatMessage` (new, headless and themed)                                                   | Side, status, and part structure must be the same in every app for themes and assistive technology. A recipe from `GhostCard` gave the wrong semantics and no side hook. |
| Typing indicator         | `status="typing"` on `GhostChatMessage`                                                         | The indicator is a message that has not arrived yet. Modeling it as a message state keeps it in the log's order and lets it become the streaming reply in place.         |
| Composer                 | `submitOnEnter` on `GhostTextarea` ([SE1–SE7](/specs/textarea#submit-on-enter)) plus the recipe | The `Enter` rules (IME, key repeat, read-only while sending) are easy to get wrong and are useful outside chat. The rest is an ordinary form, so no composer component.  |
| Jump to latest           | Recipe: `GhostButton` bound to `v-model:stuck`                                                  | Placement and wording vary by app; the state it needs is the `stuck` model.                                                                                              |
| New-message announcement | Recipe: one `GhostVisuallyHidden` `role="status"` region                                        | What to announce (author, full text, a summary) is app policy. The spec fixes the pattern; see [Announcements](#announcements).                                          |

The smallest slice that removes most custom code in the report is
`stickToBottom` alone. This spec ships it with the message component and the
composer prop because the maintainer chose to ship chat blocks in 0.4.0, and
because those two are small, separable, and testable on their own.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostChatMessage` / `useGhostChatMessage`:

| Prop          | Type                                    | Default      | Contract                                                                                                                                                                             |
| ------------- | --------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `side`        | `'start' \| 'end'`                      | `'start'`    | Which inline side the message sits on. Logical, so `end` is the right side in LTR and the left in RTL. Conventionally `end` is the current user. Sets `data-side`.                   |
| `status`      | `'complete' \| 'typing' \| 'streaming'` | `'complete'` | Arrival state ([CM2](#message-status)). `typing` renders the typing indicator instead of the default slot. Sets `data-status`. No `aria-busy` ([CM5](#semantics-and-relationships)). |
| `typingLabel` | `string`                                | `'Typing'`   | Visually hidden text read in place of the dots while `status` is `typing`. Consumers localize it, usually with the author ("Ada is typing").                                         |

```ts
type GhostChatMessageSide = 'start' | 'end'
type GhostChatMessageStatus = 'complete' | 'typing' | 'streaming'
```

`status` describes arrival only. Delivery state (sent, failed, read) is app
data and goes in the `footer` slot; a later prop for it would be additive.

Named ESM exports: `GhostChatMessage`, `useGhostChatMessage`, and the types
above. Headless behavior lives in the composable; the SFC is a thin root that
spreads `rootProps` and renders the parts.

Native attributes and listeners fall through to the root (`id`, `class`,
`style`, `data-*`, `lang`, `dir`, `aria-label`, `aria-labelledby`). The
component owns `class`, `data-part`, `data-side`, `data-status`,
and the default `aria-labelledby` ([CM4](#semantics-and-relationships)). A
consumer `aria-label` or `aria-labelledby` replaces the default name.

Themed `@ghostvue/themes` `GhostChatMessage` wraps the unstyled component with
the same props and no extra visual props. Importing it loads the default
stylesheet and wraps the instance in `.ghost-themed-scope`.

### v-model contracts

No model. `side` and `status` are consumer-owned configuration.

### Events, callbacks, slots, and exposed methods

Slots, all optional:

| Slot      | Part     | Content                                                                                                                                                                     |
| --------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `avatar`  | `avatar` | Usually a `GhostAvatar`. When the header names the author, mark the avatar `aria-hidden="true"`; `alt=""` alone hides only an image, and initials fallbacks are still read. |
| `header`  | `header` | Author name and time (`<time datetime>`). Becomes the message's accessible name.                                                                                            |
| `default` | `bubble` | Message content. Not rendered while `status` is `typing`.                                                                                                                   |
| `footer`  | `footer` | Delivery state, actions (copy, retry), reactions.                                                                                                                           |

A part's element is rendered only when its slot is provided, except `bubble`,
which is always rendered so a typing message still has a bubble. No slot
receives slot props.

No events. No exposed methods: the message has no imperative behavior, and
consumers reach the root through an ordinary template ref on the component's
`$el`.

`useGhostChatMessage(options)` returns `rootProps`, `headerProps` (which
carries the generated header id), `bubbleProps`, `avatarProps`,
`footerProps`, and `typingProps`, so a fully custom template can reproduce
the same structure.

```ts
interface UseGhostChatMessageOptions {
  side?: MaybeRefOrGetter<GhostChatMessageSide | undefined>
  status?: MaybeRefOrGetter<GhostChatMessageStatus | undefined>
  /** Whether a header is rendered; controls the default `aria-labelledby`. */
  hasHeader?: MaybeRefOrGetter<boolean | undefined>
}
```

## State model

### Message status

- **CM1. Side is static configuration.** `side` never changes the DOM order or
  the reading order, only `data-side` and the themed layout.
- **CM2. Status.** `complete` and `streaming` render the default slot in
  `bubble`. `typing` renders the typing indicator in `bubble` instead of the
  default slot. Only `data-status` differs between `complete` and
  `streaming`. Any transition is valid; the
  usual path for a reply is `typing → streaming → complete` on the same
  component instance (same `key`), so the message keeps its place in the log
  and its DOM identity.
- **CM3. No timers.** The component never changes `status` itself. An app
  that stops receiving a stream sets `complete` (and shows an error in the
  `footer`); the component does not time out.

### Loading, empty, disabled, read-only, and error states

- Loading is `status="typing"` or `"streaming"`.
- Empty: a `complete` message with an empty default slot renders an empty
  bubble. That is a consumer bug, not a state; the dev build does not warn
  because slot emptiness is unreliable to detect.
- Disabled and read-only do not apply.
- Errors are app content in the `footer` slot (for example a
  `GhostInlineAlert` and a retry `GhostButton`). The component has no error
  state; `status` stays about arrival.

### Async behavior

None. Streaming is the consumer updating slot content while `status` is
`streaming`.

## Consumer data

The component takes no data props beyond `side`, `status`, and
`typingLabel`, and mutates nothing. Message text, authors, and times stay in
the consumer's data and reach the component through slots. Message content is
rendered by the consumer's slot markup, so the usual Vue escaping applies; a
consumer that renders HTML from a model (`v-html`) owns sanitizing it.

## Accessibility contract

### Semantics and relationships

- **CM4. One article per message.** The root is a native `<article>`. When the
  `header` slot is provided and the consumer passes neither `aria-label` nor
  `aria-labelledby`, the root gets `aria-labelledby` pointing at the header
  part's generated id (`useGhostId`), so screen-reader article navigation
  reads "Ada, 10:42" for each message. Without a header the article has no
  name, which is valid for `article`.
- **CM5. No `aria-busy`.** The component does not set `aria-busy` in any
  status. ARIA lets assistive technology withhold busy content, and some
  screen readers leave busy subtrees out of their browse buffer, which would
  hide the typing label and the partial reply exactly when CM6 and CM9 say
  they can be read. The log is not a live region (see
  [Announcements](#announcements)), so `aria-busy` has nothing to hold back.
  Adding it later for `streaming` is additive and needs the manual
  assistive-technology evidence in the [test plan](#test-plan) first.
- **CM6. Typing indicator.** The dots are `aria-hidden="true"`. The
  indicator's accessible content is `typingLabel` in a visually hidden span,
  so a reader moving through the log hears "Ada, Typing".
- The recipe wraps messages in a list (`<ol role="list">`, one `<li>` per
  message) so assistive technology reports the count and position. The
  explicit `role="list"` keeps list semantics in WebKit when the themed log
  removes list markers.

### Keyboard interaction

None. The message is not focusable and adds no key handlers. Interactive
content in slots (links, buttons) keeps its native keyboard behavior and tab
order.

### Focus behavior

The component never moves or traps focus. In the recipe, focus stays in the
composer while messages arrive. When a keyboard user activates "Jump to
latest" (the button matches `:focus-visible`), the recipe moves focus to the
composer before the button hides (see the [trace](#end-to-end-streaming-chat),
step 7). A pointer or touch activation leaves focus alone, so a phone's
virtual keyboard does not open and shrink the log. ScrollArea ST6 keeps a
keyboard-focused control inside an earlier message on screen while new content
arrives.

### Assistive technology expectations

A reader moving through the log hears, per message, the list position, the
article name from the header, the content, and the footer. A message still
arriving reads its current text; a typing message reads its `typingLabel`.

### Announcements

The log must not be a live region. A `role="log"` or `aria-live` container
announces every appended text node, so a streamed reply is read as a burst of
fragments, and `aria-busy` does not reliably hold those back. Instead:

- **CM7. One status region.** The recipe renders one
  `<GhostVisuallyHidden role="status" aria-atomic="true">` outside the scroll
  area. `role="status"` is a polite live region, so announcements wait for the
  reader's current speech and never move focus. Each announcement is written
  as a fresh change: the recipe clears the region, sets the new text on a
  later tick, and clears it again after a few seconds. That way two identical
  announcements in a row ("Message not sent" twice) are both spoken, and a
  browse-mode reader does not find a stale copy of the last message after the
  log.
- **CM8. Announce arrivals once.** When a message from someone else arrives
  `complete` in one piece, the app announces the author and the full text
  ("Ada: The standup starts at nine."). When a streamed reply becomes
  `complete`, the app announces the author and a short notice or the start of
  the text ("Assistant replied: The standup starts…"), not the whole reply,
  which can be long. Messages the user sent are not announced; they just typed
  them.
- **CM9. Announce a reply starting, never its chunks.** When someone else's
  reply starts (`typing` or the first `streaming` chunk), the app may announce
  it once ("Assistant is replying"), so a screen-reader user is not left in
  silence until it completes. Streamed chunks and later typing changes are
  never announced. A reader who wants the partial reply can move into the log
  and read it.
- **CM10. Announce failures.** When a send or a stream fails, the app
  announces it once through the same region ("Reply failed"). For a message
  that fails, the failure announcement replaces that message's arrival
  announcement rather than following it.

Announcements happen whether or not the log is following, so a reader who has
scrolled up still hears new arrivals. The "Jump to latest" button also counts
unread arrivals for sighted readers.

## Rendering and customization

Single `<article>` root. Parts are direct children of the root in this DOM
order: `avatar`, `header`, `bubble`, `footer`. Themes place them with CSS
grid areas on the root; there are no wrapper elements to target.

Stable styling hooks:

- class `ghost-chat-message` on the root
- `data-part="root" | "avatar" | "header" | "bubble" | "footer" | "typing" | "typing-dot"`
- `data-side="start" | "end"` on the root
- `data-status="complete" | "typing" | "streaming"` on the root

The typing indicator is a `typing` part inside `bubble` holding three
`typing-dot` spans (all under `aria-hidden="true"`) and the visually hidden
`typingLabel`.

Themed CSS under `.ghost-theme` / `.ghost-themed-scope`:

- Grid layout with the avatar at the top of the message's side, beside the
  header or the first line when there is no header. Growing replies and
  footers leave it there. `end` messages align to the inline end.
- Bubble: `--ghost-surface-muted-bg` / `--ghost-surface-fg` for `start`,
  `--ghost-action-primary-bg` / `--ghost-action-primary-fg` for `end`, radius
  `--ghost-radius-lg`, capped at 80% of the log and 40rem. With an avatar,
  the bubble can use 90% of the remaining column up to 40rem and has
  `--ghost-radius-xl` corners with a smaller one pointing toward the avatar.
  A `start` reply with direct prose,
  reasoning, a tool call or a code block uses a transparent column up to
  48rem wide so the code can use the available space. At viewport widths up
  to 30rem, a structured reply with a header spans both columns below it.
  Links inside an `end` bubble use
  `currentColor` and stay underlined so they keep contrast on the primary
  background. `pnpm contrast` must pass for both pairs in every theme and
  mode.
- A 1px transparent border keeps filled bubbles outlined in forced colors.
  The transparent reading column keeps the same inset without an outline,
  so its text and controls stay clear of the edges.
- Long unbroken strings (URLs, tokens) wrap with `overflow-wrap: anywhere`.
- Typing dots rise and fade in sequence within a single line. Under
  `prefers-reduced-motion: reduce` they are static, as `GhostSpinner`'s
  reduced-motion rule does for rotation.
- Logical properties only, so RTL mirrors sides without extra rules.

The themed recipe adds no component tokens. If the build finds a theme where a
pair fails contrast, it adds semantic `chat` tokens through the token
pipeline in the same PR rather than hard-coding colors.

## Environment behavior

### SSR and hydration

All markup is deterministic from props and slots. The header id comes from
`useGhostId`, which is SSR-stable. No browser APIs are used, so there is no
mount-time work. An integration test uses `expectSsrHydration` for each
status.

### Mobile and touch

No gestures. Themed bubbles cap their width relative to the log, so narrow
screens keep a visible side offset. Touch targets inside slots keep their own
sizes; the recipe's footer actions use `GhostButton` sizes that meet
`--ghost-control-touch-min` on coarse pointers.

## Performance

A message is one element plus up to four parts, with no watchers beyond its
props and no observers. Streaming re-renders only the slot content of the one
streaming message when the consumer keys messages by id. The recipe keys
`<li>` elements by message id so appends never re-render earlier messages.
Logs of a few thousand messages are the expected ceiling, the same as
ScrollArea's.

## Composition

- `GhostScrollArea` with `stickToBottom` and `v-model:stuck` is the log.
  The executable example binds `useGhostScrollArea` directly to the same
  named region so Vue can memoize the list outside a component slot.
  The region keeps its name when a disclosure becomes the tab stop.
- `GhostTextarea` with `submitOnEnter`, `autoResize`, and `maxRows` inside a
  `<form>` or `GhostForm` is the composer.
- `GhostAvatar` goes in the `avatar` slot; `GhostButton` for "Jump to latest",
  send, and footer actions; `GhostInlineAlert` for failed messages;
  `GhostVisuallyHidden` for the status region and the typing label.
- `useGhostId` names the header. No new shared primitive is added.

`GhostCard` is deliberately not reused for bubbles: a card is a sectioning
surface with its own padding and elevation recipe, and a bubble needs side
alignment, tighter spacing, and a different surface per side.

## End-to-end streaming chat

This trace is the acceptance scenario for the build. It uses the themed
components:

```vue
<template>
  <section class="chat" aria-labelledby="chat-title">
    <h2 id="chat-title">Support chat</h2>
    <GhostScrollArea
      ref="log"
      v-model:stuck="following"
      stick-to-bottom
      label="Conversation"
      class="chat-log"
    >
      <ol class="chat-messages" role="list">
        <li v-for="message in messages" :key="message.id">
          <GhostChatMessage
            :side="message.mine ? 'end' : 'start'"
            :status="message.status"
            :typing-label="`${message.author} is typing`"
          >
            <template #avatar>
              <GhostAvatar :name="message.author" aria-hidden="true" />
            </template>
            <template #header>
              {{ message.author }}
              <time :datetime="message.at">{{ formatTime(message.at) }}</time>
            </template>
            {{ message.text }}
            <template v-if="message.failed" #footer>
              <GhostInlineAlert tone="danger">
                <template #message>Not delivered.</template>
              </GhostInlineAlert>
            </template>
          </GhostChatMessage>
        </li>
      </ol>
    </GhostScrollArea>
    <GhostButton v-if="!following" @click="jumpToLatest">
      Jump to latest<template v-if="unread"> ({{ unread }} new)</template>
    </GhostButton>
    <GhostVisuallyHidden role="status" aria-atomic="true">
      {{ announcement }}
    </GhostVisuallyHidden>
    <form class="chat-composer" @submit.prevent="send">
      <GhostTextarea
        ref="composer"
        v-model="draft"
        submit-on-enter
        auto-resize
        :max-rows="6"
        :readonly="sending"
        enterkeyhint="send"
        aria-label="Message"
        aria-describedby="composer-hint"
      />
      <p id="composer-hint">Enter to send, Shift+Enter for a new line</p>
      <GhostButton type="submit" :loading="sending">Send</GhostButton>
    </form>
  </section>
</template>
```

The script (not shown) keeps `messages`, `draft`, `sending`, `following`,
`unread`, and `announcement` in refs. The exact prop names of `GhostAvatar`,
`GhostInlineAlert`, and `GhostButton` follow their current manifests; the
build's executable example is the source of truth. The log takes the remaining
height in a `minmax(0, 1fr)` grid row. It shrinks as the composer grows.
The heading reserves room for Jump to latest so it never obscures a message.

1. **Open.** The log mounts with `following` true and scrolls to the newest
   message before the first client paint (ST3). "Jump to latest" is hidden.
   Nothing is announced.
2. **Send.** The user types and presses `Enter`. SE1 calls `requestSubmit()`;
   the form's `submit` handler ignores an empty or whitespace-only draft, and
   otherwise appends the user's message (`side="end"`,
   `complete`), clears `draft`, and sets `sending` while the request is in
   flight, which makes a second `Enter` a no-op (SE6). Focus stays in the
   composer. The new message grows the log, and the composer shrinking back to
   one row grows the log's box; both keep the view at the bottom (ST4). The
   user's own message is not announced (CM8).
3. **Typing.** The app appends the reply as `status="typing"`. The view
   follows. The status region says "Assistant is replying" once (CM9).
4. **Streaming.** The first chunk switches the same message to `streaming`
   and each chunk appends text. Every chunk grows the content, and the view
   follows in the same frame (ST4). Nothing is announced (CM9).
5. **Reader scrolls up.** Mid-stream, the user scrolls up with the wheel. The
   wheel starts a hold that pauses following before the browser scrolls, and
   the resulting upward scroll releases (ST5); `update:stuck(false)` sets
   `following` false, and "Jump to latest" appears. Later chunks grow the
   content below the viewport and the view stays where the reader put it.
6. **Reply completes.** The app sets `status="complete"`, writes
   "Assistant replied: …" with the start of the text into the status region
   (CM7, CM8), and,
   because `following` is false, increments `unread`. The button reads
   "Jump to latest (1 new)". Screen-reader users hear the reply even though
   the view is not at the bottom.
7. **Return.** The user activates "Jump to latest". If the button matches
   `:focus-visible` (keyboard activation), `jumpToLatest` first focuses the
   composer through its exposed `focus()`; a tap or click leaves focus alone.
   It then sets `following` to true and `unread` to 0. Setting the model
   scrolls to the bottom instantly (ST8) and the button disappears. A
   keyboard user's focus is already somewhere that persists.
8. **Keyboard reading.** A keyboard user tabs back from the composer into a
   link in an earlier message. The browser scrolls the link into view, which
   moves the view up and releases following (ST5 item 2); later chunks do not
   pull the link away (ST6 covers the case where keyboard focus lands without
   a scroll). In a log with no tabbable content, the root is the tab stop and
   `ArrowUp` releases, `End` re-engages.
9. **Failure.** A stream drops. The app sets the reply `complete`, renders the
   footer alert, and announces "Reply failed" once in place of the arrival
   announcement (CM10).

## Test plan

- Composable tests: `rootProps` defaults (`article` attributes,
  `data-side="start"`, `data-status="complete"`); each status, none of which
  sets `aria-busy`;
  `aria-labelledby` only when `hasHeader` and no consumer name; part props.
- Vue tests: each slot renders its part only when provided, in DOM order
  avatar, header, bubble, footer; `bubble` always present; `typing` renders
  the dots with `aria-hidden` and the `typingLabel` text, and does not render
  the default slot; `streaming` renders the default slot;
  `typing → streaming → complete` keeps the same root element; consumer
  `aria-label` and `aria-labelledby` win over the default; attribute and class
  fallthrough; header id stable between SSR and client.
- Integration: `expectSsrHydration` for each status, with and without a
  header.
- Browser (Playwright) on the streaming chat example: steps 1–9 of the trace,
  asserting visible last line while following, release on wheel and on `Home`
  in a text-only log, the button's unread count, focus on the composer after
  a keyboard activation of "Jump to latest" (`toBeFocused()`) and no focus
  move after a click, `Enter` and `Shift+Enter` in the composer, an empty
  draft not sending, and the status region's text after a reply starts, after
  it completes, after a failure, and for two identical announcements in a row
  (both written as fresh changes, region cleared afterwards). The avatar is
  absent from the accessibility tree when the header names the author. Axe scans with a typing message, a streaming message, and a failed
  message, following on and off. RTL run asserting `end` bubbles sit on the
  left.
- Themed checks: `pnpm contrast` for both bubble pairs; computed bubble
  colors per side; forced-colors emulation shows a bubble border; reduced
  motion stops the dots.
- Type tests: `side` and `status` reject other strings; slot names are typed.
- Visual baselines: the registered chat examples via
  `pnpm test:visual:docker`.
- Framework-neutral unit tests: none; the component owns no core logic.
- Manual assistive-technology matrix (planned for the build, recorded in the
  manifest's `accessibility.verification` when run): NVDA with Firefox and
  Chrome, JAWS with Chrome, VoiceOver on macOS Safari and iOS Safari, and
  TalkBack with Chrome. On the streaming example, check one announcement per
  reply start and completion, no chunk announcements, the typing label and
  the partial streaming text readable in browse mode, and article navigation
  reading the header name.

## Documentation plan

- New `docs/components/chat-message.md`: API reference (generated tables),
  sides, statuses including typing, slots, styling hooks, and accessibility
  notes covering CM4–CM10.
- A "Build a chat" section on that page with the full streaming chat example
  (`examples/chat-message/streaming-chat.vue`), which simulates a stream with
  timers and covers every step of the trace. Smaller examples:
  `examples/chat-message/sides.vue` and `examples/chat-message/typing.vue`.
- Cross-links from the ScrollArea "Stick to bottom" and Textarea "Submit on
  Enter" sections to the chat page.
- Playground: a chat exercise using the streaming example.
- Roadmap: the build adds a row for `GhostChatMessage` and changes only that
  row.

## Compatibility and release impact

Additive. `GhostChatMessage` and `useGhostChatMessage` are new exports in
`@ghostvue/vue`, and the themed `GhostChatMessage` is new in
`@ghostvue/themes`, each with a minor Changeset and `experimental` manifest
status. The ScrollArea and Textarea amendments are opt-in props on existing
components and do not change existing behavior.

Public contracts introduced: the three props and their unions, the four
slots, the part names and `data-*` hooks above, the `article` root, the
default `aria-labelledby`, and the absence of `aria-busy`. Changing the
root element, the part order, or the default name later needs a compatibility
review.

## Open architectural questions

None blocking.

- **Delivery status.** Deferred. `status` covers arrival only; sent, failed,
  and read states are footer content for now. A `delivery` prop could be added
  without breaking anything if apps converge on one model.
- **Grouping and separators.** Deferred to a later spec if the recipe proves
  repetitive (see Non-goals).

## Streaming caret, stopping and history amendment {#chat-0-9-0-amendment}

> [!IMPORTANT] **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1213](https://github.com/zprue743/ghostvue/pull/1213), design approval
> only. It is implemented. Where it differs from the sections above, this section
> applies.

### What changes

| Need                                            | Answer                                     | Cost                            |
| ----------------------------------------------- | ------------------------------------------ | ------------------------------- |
| See that a reply is still arriving              | [Theme style](#chat-caret), no new API     | About 0.15 kB of CSS (estimate) |
| Stop a reply, and ignore chunks that come later | [Example](#chat-stop), with today's API    | Documentation                   |
| Group messages by author and day                | [Example](#chat-history), with today's API | Documentation                   |
| Move between versions of a reply                | [Example](#chat-history), with today's API | Documentation                   |
| Reveal text at an even pace                     | [Not now](#chat-not-now)                   | None                            |

`GhostChatMessage` gets no new prop, slot, event or element, and its JavaScript
does not change.

### Streaming caret {#chat-caret}

**Today** a `streaming` message looks exactly like a `complete` one. When chunks
pause, a sighted reader cannot tell a slow reply from a finished one.

**CM11. A caret marks the end of a streaming reply.** The themed recipe draws a
thin bar in the text color after the last character of the bubble while
`data-status` is `streaming`.

- **It does not blink.** The arriving text already moves. Content that blinks
  for more than five seconds next to other content needs a way to stop it (WCAG
  2.2.2), and a reply often takes longer. So there is nothing to change under
  reduced motion either.
- **It moves no text.** With text, inline elements or a `.ghost-prose` block in
  the slot, lines wrap the same with and without it, so everything stays in
  place when the status becomes `complete`. A bubble that has no text yet is one
  line tall because of it.
- **It follows the text.** In a plain string the first strong character
  determines each paragraph's direction, independent of the message side.
  With text or inline elements in the slot the caret sits
  after the last one. When the last element in the slot is a `.ghost-prose`
  block, as with rendered Markdown, it sits at the end of that block's last
  paragraph, heading or list item. After a code block or a table there is no
  caret. After any other block element it stands on a line of its own, and the
  bubble loses that line on `complete`. The documentation says to put such
  content in `.ghost-prose` or to turn the caret off.
- **It is decoration.** It is generated content without text, so it is neither
  read out nor copied, and it keeps the text color in forced colors. What a
  screen reader user hears stays with CM7 to CM10.
- **It can be turned off** with one rule on the existing hooks, because the
  recipe has no specificity:

```css
.ghost-chat-message[data-status='streaming'] > [data-part='bubble']::after,
.ghost-chat-message[data-status='streaming']
  > [data-part='bubble']
  > .ghost-prose
  :is(p, li, h1, h2, h3, h4, h5, h6)::after {
  content: none;
}
```

The headless component draws nothing, as with the typing dots.

### Stopping a reply {#chat-stop}

[`GhostPromptComposer`](/specs/prompt-composer#while-a-reply-is-on-its-way)
already has a Stop button and says that the application ends the reply. Its
`prompt-composer/text-only` example, which stops a simulated reply, gets the
part that is easy to get wrong, and the chat page links to it. The
`streaming-chat` example and its [trace](#end-to-end-streaming-chat) stay as
they are.

- Each reply has its own message id and its own `AbortController`. A chunk is
  written to the message with that id, and only while that controller is not
  aborted. A chunk that comes after Stop, or after the next reply has started,
  is dropped.
- Stop aborts the controller, sets the message to `complete`, keeps the text
  that has arrived, writes "Stopped" in the `footer`, and announces "Reply
  stopped" once in place of the arrival (CM10 has the same rule for failures).
- A reply that is stopped while it is still `typing` has nothing to show, so its
  message is removed. Once anything is visible, progress steps included, the
  message stays.
- Unmounting the chat aborts the reply.

Nothing is exported for this. The fetch, the abort and the message list belong
to the application, and a helper that owned them would be a transport, which is
a [non-goal](#non-goals).

### Groups, days and versions {#chat-history}

One new example, `chat-message/history`, with today's API. It adds no export.

- **Days.** Each day is a section with a heading and its own `<ol role="list">`.
  A screen reader user can jump by day, and the list count is the number of
  messages on that day. The day comes from the message's time in one stated time
  zone, so the server and the browser agree.
- **Groups.** A message continues a group when the one before it is from the
  same author and on the same day. It leaves out the `header`, passes an empty
  element of the avatar's size in the `avatar` slot so the bubbles stay aligned,
  and gets its name from `aria-label` ("Ada, 10:43"). CM4 allows this: a message
  without a header and without a label has no name. Groups are worked out from
  the data on each render, so a message that is inserted or removed regroups its
  neighbors.
- **Versions.** A reply with several versions has "Previous version" and "Next
  version" buttons and the text "2 of 3" in its `footer`. The application keeps
  the **id** of the chosen version for each message, not its index, so other
  messages do not change what is shown. Until someone chooses, the newest
  version is shown. A person who asks for a new version gets to see it; a
  version that arrives in another way does not replace a chosen one. Each press
  announces "Version 2 of 3" in the one status region. At either end the button
  gets `aria-disabled="true"`, keeps focus and does nothing, so a repeated press
  does not go back. If the chosen version is removed, the next one is shown, or
  the one before at the end.

### Not now {#chat-not-now}

- **Text revealed at an even pace.** It holds back text that has already
  arrived. The message would have to stay `streaming` after the stream has
  ended, copying would miss text that exists, and Stop would need a rule for the
  part held back. It is also the only item here that needs new JavaScript in the
  package. An application that gets many small chunks can collect them and write
  once per animation frame.
- **A version or group component.** Both are a few lines of application code,
  and what counts as a group or a version differs between products. Look at it
  again if applications copy the example unchanged.

### Evidence {#chat-0-9-0-evidence}

| Invariant                                          | Violating example                                                                | Evidence the build supplies                                                                                                                                                     |
| -------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Only a streaming message has a caret               | The bar stays after `complete`, or shows next to the typing dots                 | Browser: each status, from the computed `::after`                                                                                                                               |
| The caret moves no text                            | The last word wraps to a new line while streaming and jumps back                 | Browser, three engines: equal bubble height and text position with and without the caret, over a range of widths, for text, and in `.ghost-prose` a paragraph and a nested list |
| The caret is not content                           | A screen reader says a character, or it ends up in the copied text               | Accessibility tree and a copied selection                                                                                                                                       |
| The headless output does not change                | A new element or attribute                                                       | Existing tests, unchanged                                                                                                                                                       |
| A late chunk changes nothing                       | Text appears in a stopped reply or in the next one                               | Browser, on the composer example: uneven chunks, Stop between two of them, a new reply at once, then the late chunk                                                             |
| Focus stays where the person is while text arrives | Focus moves to the new message                                                   | Browser: focus in the composer and on a link in an earlier message                                                                                                              |
| A chosen version stays chosen                      | A new message switches the text, or a second press at the last version goes back | Browser, on the example, with insertion before and after, and removal of the chosen version                                                                                     |
| A group follows the data                           | The first message after midnight has no author, or an avatar is missing          | Browser, on the example: change of author, change of day, and removal of the first message in a group                                                                           |

A draft of the caret was tried in Chromium with 1,926 combinations of text and
bubble width, as plain text and as prose paragraphs. No bubble changed height.
The test in `tests/e2e/chat-message.spec.ts` does the same for text, inline
elements, a prose paragraph and a nested list in three engines. A line moved only
in Firefox and WebKit, and only where the text box was narrower than one
character.

### Compatibility and release

- Patch-level change of one theme style, released as a minor for
  `@ghostvue/themes` because streaming messages look different.
- An application that already draws its own caret on the bubble's `::after`
  keeps it where it sets the same properties, and should check it. The Changeset
  says so.
- Turning the caret off touches nothing else. A block inside the message that
  draws with `::after`, such as the fade of a folded code block, keeps it.

### Approved choices

1. The caret is on by default in the themed recipe and does not blink.
2. Stopping, grouping and versions are examples and not API.
3. Paced text waits.
