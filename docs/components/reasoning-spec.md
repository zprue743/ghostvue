---
schemaVersion: 1.0.0
component: GhostReasoning
components:
  - GhostReasoning
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the GhostReasoning specification (R1–R8) for 0.9.0 on 2026-12-25, with the changes from an independent review applied. The specification was merged in PR #1083: https://github.com/zprue743/ghostvue/pull/1083. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-reasoning.manifest.json
  - packages/themes/manifests/ghost-reasoning.manifest.json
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

# GhostReasoning specification

> [!NOTE]
> **Status:** Approved on 2026-12-25 by zprue743 for `0.9.0`. Rules are numbered R1 to R8
> so tests and reviews can cite them.

## Purpose and user problems

While an assistant works, an app often has short progress summaries to show:
"Searched the docs", "Compared three options". They are useful while the reply
is on its way and mostly noise once it has arrived. Readers still want to open
them again later.

`GhostReasoning` is a disclosure for those summaries. It is open while they
stream in, closes when the work is complete, and stops moving by itself as soon
as the reader has opened or closed it.

[`GhostCollapsible`](/specs/collapsible) already gives the button, the
relationships, and the hidden state. What apps get wrong on top of it is the
automatic part: closing over the reader's own choice, hiding content that has
keyboard focus, and announcing every streamed line. This component owns that
part, and gives themes one target for it.

## Non-goals

- **Producing or filtering content.** The component shows what the app puts in
  its slot. It never reads a model's output, and an app should pass summaries
  meant for readers, not raw model internals.
- **Timing.** It does not measure or show how long the work took. An app that
  knows puts it in the label.
- **Steps, a timeline or per-step status.** The slot takes any markup. A single
  tool request is a [`GhostToolCall`](/specs/tool-call).
- **Announcements.** It adds no live region. See
  [Assistive technology expectations](#assistive-technology-expectations).
- **A group in which only one is open.** That is `GhostAccordion`.

## Public API

### Props and configuration

| Prop                 | Type                              | Default      | Contract                                                                                               |
| -------------------- | --------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------ |
| `status`             | `'streaming' \| 'complete'`       | `'complete'` | Whether summaries are still arriving. The same words as `GhostChatMessage`. Sets `data-status`.        |
| `open`               | `boolean \| undefined`            | `undefined`  | Controlled open state (`v-model:open`). Omit it to let the component keep the state.                   |
| `defaultOpen`        | `boolean \| undefined`            | `undefined`  | First state when `open` is omitted. Without it, the first state follows `status` ([R1](#open-policy)). |
| `collapseOnComplete` | `boolean`                         | `true`       | Whether completing closes the disclosure ([R2](#open-policy)). `false` leaves it as it is.             |
| `messages`           | `Partial<GhostReasoningMessages>` | `{}`         | Default label text, merged over the defaults. A reactive object updates the label.                     |

```ts
type GhostReasoningStatus = 'streaming' | 'complete'

interface GhostReasoningMessages {
  /** Label while streaming. Default: 'Reasoning in progress'. */
  streaming: string
  /** Label once complete. Default: 'Reasoning'. */
  complete: string
}
```

A stopped or failed run is `complete`: nothing more will arrive. The app says
what happened in the label or next to the reply.

Native attributes and listeners fall through to the root element. The component
owns `data-part`, `data-status` and `data-state` there.

Exports from `@ghostvue/vue`: `GhostReasoning`, `useGhostReasoning`, and the
types `GhostReasoningProps`, `GhostReasoningStatus`, `GhostReasoningMessages`,
`GhostReasoningSlotProps`, `GhostReasoningExposed`, `UseGhostReasoningOptions`
and `UseGhostReasoningReturn`. `@ghostvue/themes` exports a themed
`GhostReasoning` with the same props, events, slots and exposed members.

### v-model contracts

`open` follows `useControllableState`. When it is omitted, the component keeps
the state and still emits `update:open`. When it is bound, every change below is
a request: the component emits and the parent decides. Bind a ref that already
holds `true` or `false`.

### Events, callbacks, slots, and exposed methods

| Event         | Payload           | Timing                                                             |
| ------------- | ----------------- | ------------------------------------------------------------------ |
| `update:open` | `[open: boolean]` | When the reader toggles, and when R2 or R3 changes the open state. |

| Slot      | Slot props         | Contract                                                                                                                           |
| --------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `default` | `{ status, open }` | The summaries. Any markup.                                                                                                         |
| `label`   | `{ status, open }` | Replaces the label text, for example "Worked for 12 seconds". Rendered inside the button, so it takes text and inline markup only. |

Exposed: `element` (the root, `null` when unmounted), `focus(options?)` and
`blur()`, which act on the button and do nothing when there is none
([R7](#empty-content)).

`useGhostReasoning({ status, open, defaultOpen, collapseOnComplete, onOpenChange, contentElement })`
returns `isOpen`, `toggle()`, and the ids for the button and the content, so
custom markup gets the same policy. `toggle()` counts as the reader's choice.

## State model

### Open policy

- **R1. First state.** With `open` and `defaultOpen` omitted, the disclosure
  starts open when `status` is `streaming` and closed when it is `complete`. A
  restored conversation therefore starts with everything closed. Mounting emits
  nothing. `defaultOpen` replaces only this first state. It is not the reader's
  choice, so R2 and R3 still apply.
- **R2. Completing closes it.** When `status` changes from `streaming` to
  `complete`, an open disclosure closes, unless `collapseOnComplete` is `false`,
  the reader has made a choice (R4), or focus is inside the content (R5).
- **R3. Starting again opens it.** When `status` changes from `complete` to
  `streaming`, a closed disclosure opens, unless the reader has made a choice.
- **R4. The reader's choice wins.** Toggling with the button ends the automatic
  behavior for this instance, in both directions, until it unmounts. With `open`
  bound, a change of its value that the component did not request counts as a
  choice too. A request is what the last `update:open` asked for, and it lapses
  after the next render update. When the parent changes `open` and `status`
  together, `open` is handled first. Setting `open` to the value it already has
  is not a change, so an "Expand all" button also turns `collapseOnComplete`
  off. Give each instance the key of its message, so one message's choice is
  never applied to another.
- **R5. Focus is never hidden.** If focus is inside the content at the moment of
  completion, the disclosure stays open. It does not close later when focus
  leaves; the reader closes it.
- **R6. Only `status` moves it.** New or changed slot content never opens,
  closes, scrolls or refocuses anything.

### Loading, empty, disabled, read-only, and error states

`streaming` is the loading state. There is no disabled, read-only or error
state.

#### Empty content

- **R7. No button without content.** Until the default slot has content, the
  component renders the label as plain text, with no button and no content
  element, so there is no control that opens nothing. The rule for "empty" is
  the one `GhostCodeBlock` uses: no slot, or only comments and whitespace. An
  empty element such as a `<ul>` counts as content, so put the `v-if` on it. A
  message without any reasoning leaves the component out. Once content has
  rendered, the button stays until unmount even if the content is removed again,
  so focus on it is not lost.

### Async behavior

The component starts no asynchronous work and sets no timers. A late chunk
changes only the content it is rendered into.

## Consumer data

Nothing beyond the props. The summaries stay in the app and reach the component
through the slot, with Vue's normal escaping. The component never uses `v-html`.

## Accessibility contract

### Semantics and relationships

The [disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/),
from `GhostCollapsible`: a native `<button type="button">` with `aria-expanded`
and `aria-controls`, and a content element with `hidden` while closed. The root
is a `<div>` without a role. The button's name is the visible label. No
`aria-busy`, for the reason given in the
[chat message specification](/specs/chat-message#semantics-and-relationships).

### Keyboard interaction

| Key                 | Target | Behavior                                                 |
| ------------------- | ------ | -------------------------------------------------------- |
| `Enter`, `Space`    | button | Toggles. Focus stays on the button.                      |
| `Tab` / `Shift+Tab` | any    | Native order: the button, then controls in open content. |

### Focus behavior

The component never moves focus. The button is the same element in both
statuses, so a label that changes on completion does not move or drop focus.

One exception was approved by @zprue743 on 2026-12-26 with
[PR #1212](https://github.com/zprue743/ghostvue/pull/1212): when the app closes
the summary from code while focus is inside it, focus moves to the button
instead of being lost. See the
[focus fix in the collapsible specification](/specs/collapsible#collapsible-close-focus).

### Assistive technology expectations

- **R8. Silent streaming.** Neither the label change nor new summaries are
  announced. The app's one status region says that a reply has started and that
  it is complete, as described in
  [chat message announcements](/specs/chat-message#announcements).
- A reader who reaches the button hears the label and whether it is expanded,
  and can read partial summaries while they stream.

## Rendering and customization

```html
<div
  class="ghost-reasoning"
  data-part="root"
  data-status="streaming"
  data-state="open"
>
  <button
    type="button"
    data-part="trigger"
    data-state="open"
    aria-expanded="true"
    aria-controls="c"
  >
    Reasoning in progress
  </button>
  <div id="c" data-part="content" data-state="open">…</div>
</div>
```

Without content, a `<span data-part="label">` takes the place of the button and
the content element, and `data-state` is left off the root.

Stable hooks: the class `ghost-reasoning`, `data-part` (`root`, `trigger`,
`label`, `content`), `data-status` and `data-state`.

The themed recipe uses muted text one step smaller than the reply, a start-side
rule beside the content, a CSS-drawn chevron, and `GhostCollapsible`'s open and
close transition. The label reserves the trigger's touch height and the space
for its chevron. A narrow label wraps the same way before and after the first
step arrives. A point above the rule is solid while streaming and hollow on
completion. While streaming, the label pulses. The pulse and the
transition are off under `prefers-reduced-motion: reduce`, and the label text
carries the state by itself. Tokens only, logical properties only.

## Environment behavior

### SSR and hydration

Markup depends only on props and slots, and ids come from `useGhostId`. Closed
content is in the server markup with `hidden`.

### Mobile and touch

A tap toggles. The themed button meets `--ghost-control-touch-min` on coarse
pointers.

## Performance

One watcher on `status` and `open`. Streaming re-renders the slot only.

Closing makes the page shorter. In a log that follows new messages, the
[scroll area](/specs/scroll-area#stick-to-bottom) stays at the bottom. In a log
the reader has scrolled up, holding their place is left to the browser's scroll
anchoring, as for any other content change there.

## Composition

`GhostCollapsible` parts, `useControllableState` and `useGhostId`. No new shared
primitive, except that the "automatic until the reader chooses" state is an
internal helper shared with [`GhostToolCall`](/specs/tool-call).

In a chat, it goes in the default slot of `GhostChatMessage`, before the reply
text. That slot is not rendered while a message is `typing`, so the app switches
the message to `streaming` when the first summary arrives.

```vue
<GhostChatMessage :status="message.status">
  <GhostReasoning :status="message.reasoningStatus">
    <template v-if="message.seconds" #label>
      Worked for {{ message.seconds }} seconds
    </template>
    <ul v-if="message.summaries.length">
      <li v-for="step in message.summaries" :key="step.id">{{ step.text }}</li>
    </ul>
  </GhostReasoning>
  {{ message.text }}
</GhostChatMessage>
```

The reasoning is `complete` when the reply text starts, which is usually before
the message itself is.

## Test plan

| Rule  | What would break it                                                 | Evidence                                                                     |
| ----- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| R1    | A restored conversation opens every past disclosure.                | Vue test for each status, and that mounting emits nothing.                   |
| R2 R3 | Completion leaves it open, or a second run stays closed.            | Vue test, controlled and uncontrolled, and with `collapseOnComplete` off.    |
| R4    | The reader closes it, then a new run opens it again.                | Vue tests: toggle before, during and between runs, and a parent-set value.   |
| R5    | A link inside the content has focus and disappears.                 | Browser test with `toBeFocused()` across completion.                         |
| R6    | A chunk arriving after the reader closed it opens it.               | Browser test that streams with focus on the button and compares its element. |
| R7    | A button that opens nothing, or focus lost when content is cleared. | Vue test: empty, `v-if` false, then content, then empty again.               |
| R8    | A screen reader reads each summary as it arrives.                   | Browser test that no live region exists in the component. Manual check.      |

- Unit tests for the shared policy helper. No framework-neutral core logic.
- SSR and hydration for both statuses, with and without content.
- Browser: `Enter` and `Space` with real focus and `aria-expanded`, axe open and
  closed, reduced motion, in Chromium, Firefox and WebKit.
- Types: `status` rejects other strings, slot props are typed.
- Visual baselines from the examples, with `pnpm test:visual:docker`.
- Manual before `stable`: NVDA with Firefox, VoiceOver with Safari.

## Documentation plan

`docs/components/reasoning.md` with a streaming example driven by timers, a
controlled "Expand all" example and a headless example. It tells the reader to
key instances by message, when to switch the message from `typing`, and to show
summaries written for readers. The streaming chat example gains one.

## Compatibility and release impact

Additive: a new component and a new recipe in `default.css`. Minor Changesets
for `@ghostvue/vue` and `@ghostvue/themes`. No existing component changes. After
release, R1 to R5 are public behavior: changing when it opens or closes is
breaking.

## Open architectural questions

None. The choices a reviewer may want to change are that completing closes it by
default (R2), and that one toggle ends the automatic behavior for good (R4).
