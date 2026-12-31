---
schemaVersion: 1.0.0
component: GhostMention
components:
  - GhostMention
  - GhostMentionInput
  - GhostMentionContent
  - GhostMentionOption
  - GhostMentionEmpty
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting the choices listed under "Open architectural questions", after an independent review whose recommended changes were applied. The approved text merged in PR #1088: https://github.com/zprue743/ghostvue/pull/1088. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-mention.manifest.json
  - packages/vue/manifests/ghost-mention-input.manifest.json
  - packages/vue/manifests/ghost-mention-content.manifest.json
  - packages/vue/manifests/ghost-mention-option.manifest.json
  - packages/vue/manifests/ghost-mention-empty.manifest.json
  - packages/themes/manifests/ghost-mention.manifest.json
  - packages/themes/manifests/ghost-mention-content.manifest.json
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

# GhostMention specification

**Status:** Approved for 0.9.0 on 2026-12-25 and implemented. The manual
screen reader checks are open.

**Related:** [GhostTextarea](/specs/textarea), including its
[submit on Enter rules](/specs/textarea#submit-on-enter),
[GhostCombobox](/specs/combobox) and [GhostChatMessage](/specs/chat-message).

## Purpose and user problems

`GhostMention` offers suggestions while someone writes in a text field: people
after `@`, topics after `#`, commands after `/`. Choosing one replaces only the
trigger text at the caret and leaves the rest of the message alone.

`GhostCombobox` treats the whole field as the query, so it cannot do this.
Building it by hand means tracking the caret, keeping `Enter` from sending a
chat message while the list is open, ignoring keys of an input method, and
handling search results that arrive after the caret has moved.

## Non-goals

- Rich text, styled mentions or chips inside the field. The model is a plain
  string.
- Tracking which mentions remain in the text after later edits.
- Filtering, fetching and ranking. The application renders the options, as with
  `GhostCombobox`.
- Queries that contain spaces.
- `contenteditable` hosts and third-party editors.

## Public API

### Parts and exports

- `GhostMention`: root. Owns the text and the suggestion state, and renders no
  element of its own except a live region.
- `GhostMentionInput`: the text field.
- `GhostMentionContent`: the floating list.
- `GhostMentionOption`: one suggestion.
- `GhostMentionEmpty`: text for no results.
- Types for props, exposed refs, messages, `GhostMentionTrigger`,
  `GhostMentionSearch` and `GhostMentionSelection`.

Both packages export the same names.

```vue
<GhostMention
  v-model="message"
  :triggers="[{ char: '@' }, { char: '/', at: 'line' }]"
  :loading="loading"
  @search="search"
>
  <template #default="{ trigger }">
    <GhostMentionInput aria-label="Message" submit-on-enter />
    <GhostMentionContent>
      <template v-if="trigger === '@'">
        <GhostMentionOption v-for="p in people" :key="p.id" :value="p.id" :text-value="p.handle" />
      </template>
      <template v-else>
        <GhostMentionOption
          v-for="c in commands"
          :key="c.id"
          :value="c.id"
          :text-value="c.name"
          insert-text=""
        />
      </template>
      <GhostMentionEmpty>No matches</GhostMentionEmpty>
    </GhostMentionContent>
  </template>
</GhostMention>
```

### Props and configuration

#### `GhostMention` (root)

| Prop           | Type                             | Default           | Contract                                                                                                                      |
| -------------- | -------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `string`                         | omitted           | Controlled text.                                                                                                              |
| `defaultValue` | `string`                         | `''`              | Initial uncontrolled text and form reset baseline, as for `GhostTextarea`.                                                    |
| `triggers`     | `readonly GhostMentionTrigger[]` | `[{ char: '@' }]` | Characters that start a suggestion. See [Trigger rules](#trigger-rules).                                                      |
| `loading`      | `boolean`                        | `false`           | Results are on the way. Announced, sets `aria-busy` on the list, hides `GhostMentionEmpty`, and nothing can be chosen by key. |
| `messages`     | `Partial<GhostMentionMessages>`  | English           | `listLabel` ("Suggestions"), `loading`, `results(count)` and `tooLong` ("Not enough room for this suggestion.").              |

```ts
interface GhostMentionTrigger {
  /** One character that is not a letter, digit or whitespace. */
  readonly char: string
  /** 'word': at the start of the text or after whitespace or an opening bracket or quote.
   *  'line': only at the start of a line. */
  readonly at?: 'word' | 'line' // default 'word'
}
```

#### `GhostMentionInput`

| Prop | Type        | Default         | Contract                                                                 |
| ---- | ----------- | --------------- | ------------------------------------------------------------------------ |
| `as` | `Component` | `GhostTextarea` | The field. `GhostInput`, or an application's own field, is also allowed. |

The attributes of the `as` target are typed with `GhostAsAttributes`. The
component must accept `modelValue` and `update:modelValue`, accept
`defaultValue` and reset to it as `GhostTextarea` does (the root passes its own
down), render one native textarea or text input, call a passed `onKeydown`
before its own key handling and respect a prevented event, and expose `element`.
`GhostTextarea` and `GhostInput` meet this. All other attributes and props fall
through to the field, for example `rows`, `name`, `submit-on-enter` and
`GhostFieldControl`'s bindings. The root's `v-model` is the only model: a
`modelValue` on the input part is ignored with a development warning.

#### `GhostMentionContent` and `GhostMentionOption`

The content takes the positioning and portal props of
[GhostComboboxContent](/specs/combobox#ghostcomboboxcontent), with `placement`
`bottom-start`. With the theme, `offset` defaults to `6`; see [Popup
position](../standards/public-api.md#convention-popup-position).

| Option prop  | Type      | Default                 | Contract                                                                                               |
| ------------ | --------- | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `value`      | `string`  | required                | Identity, reported by `select`. Unique in the open list.                                               |
| `textValue`  | `string`  | required                | The word for this suggestion. Default visible text and the default inserted text.                      |
| `insertText` | `string`  | trigger and `textValue` | Exact replacement for the trigger text. An empty string removes it, for a command that runs an action. |
| `disabled`   | `boolean` | `false`                 | Shown but not chosen.                                                                                  |

### v-model contracts

`v-model` is the whole text. It emits on every native input event, as
`GhostTextarea` does, and once for a chosen suggestion. If a controlled parent
refuses, the field returns to the parent's text.

### Events, callbacks, slots, and exposed methods

- `update:modelValue(value: string)`.
- `search({ trigger, query, requestId })` when a suggestion starts and whenever
  its query changes. `query` excludes the trigger and is empty at first.
  `requestId` increases with every event and works with
  [`useGhostComboboxAsyncSearch`](/specs/combobox#useghostcomboboxasyncsearch)
  to drop old results.
- `select({ trigger, value, text, start, end })` for a chosen suggestion, after
  the next render and only if the field then contains the replacement. A parent
  that refuses the text gets no `select`. `text` is what was inserted, without
  the added space, and `start` and `end` are its positions in the new text. It
  is the only record of the mention.
- Root slot with
  `{ open: boolean, trigger: string | undefined, query: string }`. The last two
  describe the active suggestion, so that the application renders the options of
  the right trigger.
- `GhostMentionOption` slot with `{ highlighted: boolean }`, non-interactive.
- Exposed: the root and the input give `element` (the native field), `focus()`
  and `blur()`. The root also gives `close()`.

## State model

### Trigger rules

A suggestion is active when the field has focus, the selection is a caret, and
the text before the caret has the form _trigger, then zero or more characters
that are not whitespace_, with the trigger in an allowed place. The nearest
trigger before the caret wins. The span runs from the trigger to the caret, and
text after the caret is never part of it.

So `@ja` opens and `name@ja` does not. The rule is checked after input and after
every caret move, including clicks. Moving the caret out closes the list, and
moving it back into the text opens it again with a new `requestId`. Pasted text
that ends in this form also opens it.

`Escape` closes the list and dismisses that trigger. It does not open again
while that trigger character stays in place. Choosing does the same.

### Choosing

Choosing replaces the span with `insertText` and puts the caret behind it. When
the inserted text is not empty and the next character is not whitespace, one
space is added, and the caret goes behind the space. If the next character is
already whitespace, the caret goes behind the inserted text. Everything outside
the span stays the same, character for character.

If the field has a `maxlength` and the replacement does not fit, nothing is
inserted, the list stays open and `messages.tooLong` is announced. A shortened
mention would no longer match the chosen item.

The replacement uses the browser's text editing path where it exists, so one
native undo restores the typed text. Where it does not, undo is not promised.

### Loading, empty, disabled, read-only, and error states

The list is shown while a suggestion is active and there are options, `loading`
is true, or `GhostMentionEmpty` has content. Disabled and read-only are props of
the field. They stop suggestions, and setting either one closes the list.

### Async behavior

The application gates results with `requestId`. A result that arrives after the
suggestion has closed never opens the list, moves the caret or changes the text.
When the trigger changes, the application renders options for the new `trigger`;
the component cannot know which trigger old options belong to.

While `loading` is true, options from the previous query may still be visible,
but none is highlighted, and `Enter`, `Tab` and the arrows stay with the field.
A fast typist therefore keeps the literal text and never gets a person from an
older query. An application with remote search sets `loading` in its `search`
handler. A press on a visible option still chooses it, because the user sees
what they press.

Options may be replaced while the list is open. The highlight stays on its value
if that is still present, and otherwise goes to the first enabled option.

## Consumer data

Options are child components with a string identity. The component reads and
changes no application records. An application that needs ids at submit time
keeps the `select` events and checks them against the final text.

## Accessibility contract

### Semantics and relationships

- The field keeps its native `textbox` role, because a multi-line field cannot
  be a `combobox`. It has `aria-autocomplete="list"` and
  `aria-haspopup="listbox"`. While the list is open it also has `aria-controls`
  and `aria-activedescendant`.
- `aria-expanded` is not allowed on this role, so opening is announced by a
  polite live region with the number of results. Loading is announced there too.
- The list is `role="listbox"` named by `messages.listLabel`. Options are
  `role="option"`, with `aria-selected="true"` on the highlighted one. An open
  list without options drops the listbox role, as `GhostCombobox` does.
- The field's name comes from the consumer or `GhostField`.

### Keyboard interaction

These keys apply while the list is open and has a highlighted option. Otherwise
every key stays with the field, including `Enter` with `submitOnEnter`.

| Key                     | Result                                                                                                                      |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `ArrowDown` / `ArrowUp` | Moves the highlight and wraps. The caret stays.                                                                             |
| `Enter`                 | Chooses. Prevented, so it adds no line break and sends no message.                                                          |
| `Tab`                   | Chooses. Prevented.                                                                                                         |
| `Shift+Tab`             | Native. Leaves the field and closes the list.                                                                               |
| `Escape`                | Closes the list. Prevented, so a surrounding dialog stays open. Also works while the list only shows loading or no results. |
| Other keys              | Native text editing, including `Home`, `End` and horizontal arrows.                                                         |

`Enter`, `Tab`, `Escape` and vertical arrows that belong to an IME composition
are left alone, including the legacy `keyCode` 229 case. The query still follows
the text during composition, because Android keyboards compose ordinary typing.
Keys with `Control`, `Alt` or `Meta` stay native. A consumer `keydown` listener
on the input runs first and can prevent the component's handling.

### Focus behavior

Focus never leaves the field. The first enabled option is highlighted when the
list opens or its results change, except while `loading` is true. A press on an
option chooses it without moving focus. Leaving the field closes the list.

### Assistive technology expectations

A user hears "4 suggestions available", then each option as they move. After a
choice the field reads its own text change as usual.

## Rendering and customization

Classes `ghost-mention-input`, `ghost-mention-content`, `ghost-mention-option`
and `ghost-mention-empty`. Parts `input`, `content`, `listbox`, `option`,
`empty` and `announcer`. Attributes `data-state="open" | "closed"`,
`data-highlighted`, `data-disabled` and `data-placement`. The themed list uses
the Combobox list recipe tokens.

The list is placed at the trigger character, below its line or above it when
there is no room, and follows the field when it scrolls or grows. If the trigger
is scrolled out of the field, the list stays at the nearest visible edge.

## Environment behavior

### SSR and hydration

The server renders the field and an empty live region. Suggestions start only
after a user edit or caret move, so text that already contains `@ja` does not
open on load.

### Mobile and touch

Options meet the control target size. Choosing by touch keeps the on-screen
keyboard open. The list stays inside the visual viewport above the keyboard.

## Performance

Finding the trigger reads backward from the caret to the nearest whitespace. The
caret position is measured only while a suggestion is active. Listeners for
scrolling and resizing exist only while the list is open.

## Composition

Uses `GhostTextarea` or `GhostInput` for the field, `useFloating` with a virtual
anchor, and the dismissable layer. List behavior such as document order and
highlight recovery follows `GhostCombobox`. Its field handling is not shared,
because a combobox input is the query. [GhostChatMessage](/specs/chat-message)
composers use it with `submitOnEnter`.

## Test plan

| Guarantee                                       | A violation looks like                                         | Evidence                                              |
| ----------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------- |
| Only the trigger span changes.                  | "Hi @ja, thanks" loses the comma or changes elsewhere.         | Browser: caret in the start, middle and end           |
| The caret follows the insertion.                | The caret jumps to the end of the message.                     | Browser: `selectionStart` in three engines            |
| `Enter` chooses and does not send.              | A chat message is sent while the list is open.                 | Browser: `submitOnEnter`, open, empty and closed list |
| Late results are harmless.                      | A result opens a closed list, or offers people after `/`.      | Browser: out-of-order responses and a moved caret     |
| Old results cannot be chosen by key.            | After `@m`, typing `ark` and `Enter` inserts Mary.             | Browser: slow response                                |
| `select` describes the real text.               | It fires for a refused update or a mention cut by `maxlength`. | Vue and browser                                       |
| `Escape` dismisses one trigger.                 | The next letter opens the list again, or a dialog closes.      | Browser, inside `GhostDialog`                         |
| IME keys belong to the input method.            | Confirming a candidate chooses a suggestion.                   | Browser: composition events, `keyCode` 229            |
| Text around the caret decides, not only typing. | `name@ja` opens, or clicking back into `@ja` does nothing.     | Vue table of texts and caret positions                |

Also cover several triggers, `insertText` with an empty string, replacing
options with a live highlight, a refusing parent, a custom `as` field,
`GhostField` bindings, form reset with an open list, undo, RTL, axe with the
list open and closed, hydration and type fixtures. Review NVDA with Firefox,
VoiceOver with Safari and TalkBack with Chrome before `stable`.

## Documentation plan

`docs/components/mention.md` with a comment box, a chat composer that has people
and commands, remote search with stale results dropped, and how to resolve ids
on submit.

## Compatibility and release impact

Additive minor Changesets for both packages. `GhostTextarea`, `GhostInput` and
`GhostCombobox` do not change.

## Open architectural questions

None blocking. The approval of 2026-12-25 covers these choices:

1. The model stays plain text, and `select` is the only record of a mention.
2. The first suggestion is highlighted at once, and `Enter` and `Tab` choose it.
3. The application renders the options and does the filtering.
