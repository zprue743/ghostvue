# GhostMention

`GhostMention` offers suggestions while someone writes in a text field: people
after `@`, topics after `#`, commands after `/`. Choosing one replaces only the
text at the caret. Import it from `@ghostvue/themes` for the styled field and
list, or from `@ghostvue/vue` for your own.

## Comment box {#themed-use}

<GhostExample id="mention/comment-box" />

```vue
<GhostMention v-model="comment" @search="query = $event.query">
  <GhostMentionInput aria-label="Comment" />
  <GhostMentionContent>
    <GhostMentionOption
      v-for="person in matches"
      :key="person.id"
      :value="person.id"
      :text-value="person.handle"
    />
    <GhostMentionEmpty>No one with that name</GhostMentionEmpty>
  </GhostMentionContent>
</GhostMention>
```

`search` fires when a suggestion starts and whenever its query changes. You
filter and render the options; the component does not search. The first option
is highlighted at once, so `Enter` or `Tab` chooses it.

An option inserts the trigger, its `text-value` and a space. Set `insert-text` to
insert something else. The default slot of an option replaces only what is
visible.

The list opens when there is something to show: an option, `loading`, or
`GhostMentionEmpty`. Without `GhostMentionEmpty`, it closes when nothing matches.

The themed list opens 6px from the character that opened it, lined up with the start
edge of that character (the right edge in RTL). Set `placement` or `offset` on
`GhostMentionContent` to move it.

## The text {#text}

`v-model` on `GhostMention` is the whole text, as a plain string. Use
`default-value` for a field that keeps its own text; a form reset returns to it.
Do not bind a value on `GhostMentionInput`: it is ignored, and development builds
log [GHOST195](../warnings.md#ghost195).

`GhostMentionInput` renders a [GhostTextarea](./textarea.md) and passes it every
other attribute, such as `rows`, `name`, `maxlength` or the bindings of
`GhostFieldControl`. For one line of text, set `:as="GhostInput"`. Your own
component works too if it

- takes `modelValue` and `defaultValue` and emits `update:modelValue`,
- calls the `onKeydown` it receives before it handles a key, and does nothing
  for an event that is already prevented,
- exposes its native text field as `element`.

## People and commands in a chat {#chat-composer}

<GhostExample id="mention/chat-composer" />

`triggers` lists the characters that start a suggestion. By default a trigger
counts at the start of the text and after a space, an opening bracket or a quote,
so `name@example` opens nothing. With `at: 'line'` it counts only at the start of
a line, which suits commands.

The default slot of `GhostMention` receives the active `trigger`. Use it to
render the options that belong to that character.

With `submit-on-enter`, `Enter` chooses while an option is highlighted and sends
the message otherwise. A command here has `insert-text=""`, which removes `/mute`
from the message, and runs in the `select` handler.

## Search on a server {#remote-search}

<GhostExample id="mention/remote-search" />

Set `loading` in the `search` handler. While it is true, `Enter`, `Tab` and the
arrow keys stay with the field, so someone who types fast never gets a person
from an older search.

Every `search` event has a new `requestId`. Drop an answer that does not belong
to the latest one; `useGhostComboboxAsyncSearch` does the bookkeeping. A late
answer never opens a list that has closed.

## Know who was mentioned {#resolve-ids}

<GhostExample id="mention/resolve-ids" />

The `select` event is the only record of a mention: `value` is the option's
identity, and `text`, `start` and `end` say what was inserted and where. People
can delete or change that text later. Keep the events, and compare them with the
final text when the form is submitted.

`select` does not fire when your `v-model` refuses the change.

## Inside a dialog {#in-a-dialog}

<GhostExample id="mention/in-dialog" />

`Escape` closes the list first. It does not open again for the same `@`, and the
next `Escape` closes the dialog.

## Translate it {#translate}

```vue
<GhostMention
  :messages="{
    listLabel: t('mention.list'),
    loading: t('mention.loading'),
    results: (count) => t('mention.results', { count }),
    tooLong: t('mention.tooLong'),
  }"
/>
```

`tooLong` is announced when the field has a `maxlength` and the suggestion does
not fit. Nothing is inserted then.

## Keyboard and screen readers {#keyboard-and-screen-readers}

These keys work while an option is highlighted. At any other time, every key
belongs to the field.

| Key                     | Result                                               |
| ----------------------- | ---------------------------------------------------- |
| `ArrowDown` / `ArrowUp` | Highlights the next or previous option, and wraps    |
| `Enter` / `Tab`         | Chooses the highlighted option                       |
| `Shift+Tab`             | Leaves the field and closes the list                 |
| `Escape`                | Closes the list, also while it shows no option       |
| Other keys              | Edit the text. `Shift+Enter` still starts a new line |

- Focus stays in the field. A press on an option does not move it, so the
  on-screen keyboard stays open.
- The field needs a name: a `GhostField` label, `aria-label` or
  `aria-labelledby`.
- A screen reader hears "4 suggestions available" when the list opens, then each
  option.
- Keys of an input method, and keys with `Ctrl`, `Alt` or `Cmd`, are left alone.
- Your own `keydown` listener on `GhostMentionInput` runs first. Prevent the
  event to keep a key for yourself.

NVDA with Firefox, VoiceOver with Safari, and TalkBack with Chrome have not been
checked by hand yet. See the [GhostMention specification](/specs/mention) for the
full contract.

## When not to use it

- **When the whole field is the search.** Use a
  [GhostCombobox](./combobox.md).
- **When the chosen people belong in a separate list.** A multiple
  `GhostCombobox` submits them as values.
- **For rich text.** The field holds plain text, without styled mentions.

## Advanced: headless use {#advanced-headless-use}

<GhostExample id="mention/headless" />

The parts from `@ghostvue/vue` have the same behavior without styles. Show the
option with `data-highlighted` clearly, because focus stays in the field.

## Styling hooks

<!-- @generated docs-api:styling/ghost-mention begin -->

<!-- Source: styling in packages/vue/manifests/ghost-mention.manifest.json, packages/vue/manifests/ghost-mention-content.manifest.json, packages/vue/manifests/ghost-mention-empty.manifest.json, packages/vue/manifests/ghost-mention-input.manifest.json, packages/vue/manifests/ghost-mention-option.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component             | Hook                               | Description                                                                                                                                                |
| --------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostMention`        | `data-part="announcer"`            | Visually hidden polite live region for the number of suggestions, loading, and a suggestion that does not fit.                                             |
| `GhostMentionContent` | `data-part="content"`              | Floating surface. data-placement names the resolved side while open.                                                                                       |
| `GhostMentionContent` | `data-part="listbox"`              | The element with role=listbox. It drops the role while open without options and not loading.                                                               |
| `GhostMentionContent` | `data-state="open"`                | The list is shown.                                                                                                                                         |
| `GhostMentionContent` | `data-state="closed"`              | A suggestion is active but there is nothing to show, so the content is hidden.                                                                             |
| `GhostMentionContent` | `--ghost-mention-available-height` | Set by the component while open: room in pixels between the trigger and the end of the window or clipping ancestor. Cap the list's max-block-size with it. |
| `GhostMentionEmpty`   | `data-part="empty"`                | The text element.                                                                                                                                          |
| `GhostMentionInput`   | `data-part="input"`                | The native text field. Its data-state is the one of the field component.                                                                                   |
| `GhostMentionOption`  | `data-part="option"`               | The element with role=option.                                                                                                                              |
| `GhostMentionOption`  | `data-highlighted` (presence)      | Present on the option that Enter would choose.                                                                                                             |
| `GhostMentionOption`  | `data-disabled` (presence)         | Present on an option that cannot be chosen.                                                                                                                |

The components on this page also set `[aria-selected]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-mention end -->

`data-state` on the field belongs to the field component, for example `readonly`
on a `GhostTextarea`.

## API

<!-- @generated docs-api:vue/ghost-mention begin -->

<!-- Source: packages/vue/manifests/ghost-mention.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                             | Default | Description                                                            |
| -------------- | -------------------------------- | ------- | ---------------------------------------------------------------------- |
| `defaultValue` | `string`                         | `""`    | Initial uncontrolled text and form reset baseline. Read once at setup. |
| `loading`      | `boolean`                        | `false` | Results are on the way, so no suggestion can be chosen by key.         |
| `messages`     | `Partial<GhostMentionMessages>`  | —       | Text overrides.                                                        |
| `modelValue`   | `string`                         | —       | Controlled text.                                                       |
| `triggers`     | `readonly GhostMentionTrigger[]` | —       | Characters that start suggestions. Defaults to `@`.                    |

| Event    | Payload                 | Description                                                                                                |
| -------- | ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `search` | `GhostMentionSearch`    | A suggestion started or its query changed. `requestId` lets you drop late results.                         |
| `select` | `GhostMentionSelection` | The field contains a chosen suggestion. The only record of the mention, with its value, text and position. |

| Slot      | Slot props                                                       | Description                                |
| --------- | ---------------------------------------------------------------- | ------------------------------------------ |
| `default` | `open: boolean`, `query: string`, `trigger: string \| undefined` | GhostMentionInput and GhostMentionContent. |

<!-- @generated docs-api:vue/ghost-mention end -->

<!-- @generated docs-api:themes/ghost-mention begin -->

<!-- Source: packages/themes/manifests/ghost-mention.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostMention` API, which it forwards.

<!-- @generated docs-api:themes/ghost-mention end -->

`GhostMention` renders no element around its parts, so put `class` and other
attributes on `GhostMentionInput` or `GhostMentionContent`.

### `GhostMentionInput`

<!-- @generated docs-api:vue/ghost-mention-input begin -->

<!-- Source: packages/vue/manifests/ghost-mention-input.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop | Type                  | Default | Description                                                                                                                                                                             |
| ---- | --------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as` | `Component \| TField` | —       | The text field: `GhostTextarea` when omitted. A component must take `modelValue`, `defaultValue` and `onKeydown` as `GhostTextarea` does and expose its native text field as `element`. |

<!-- @generated docs-api:vue/ghost-mention-input end -->

### `GhostMentionContent`

<!-- @generated docs-api:vue/ghost-mention-content begin -->

<!-- Source: packages/vue/manifests/ghost-mention-content.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop        | Type                                                                                                                                                                             | Default          | Description                                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `flip`      | `boolean \| GhostComboboxFlipOptions`                                                                                                                                            | `true`           | Moves the list above the line when it would overflow below. With `true`, it counts the last 8px before the edge as full. |
| `offset`    | `boolean \| GhostComboboxOffsetOptions`                                                                                                                                          | —                | Distance from the trigger character, in pixels or as Floating UI offsets.                                                |
| `placement` | `Placement` `'bottom' \| 'bottom-end' \| 'bottom-start' \| 'left' \| 'left-end' \| 'left-start' \| 'right' \| 'right-end' \| 'right-start' \| 'top' \| 'top-end' \| 'top-start'` | `"bottom-start"` | Side and alignment of the list at the trigger character.                                                                 |
| `portal`    | `boolean`                                                                                                                                                                        | `true`           | Renders the list in `portalTo` instead of in place.                                                                      |
| `portalTo`  | `GhostPortalTarget`                                                                                                                                                              | —                | Where the open list is rendered. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.                 |
| `shift`     | `boolean \| GhostComboboxShiftOptions`                                                                                                                                           | `true`           | Moves the list sideways to keep it in view. With `true`, it stays 8px away from the edge.                                |
| `strategy`  | `Strategy` `'absolute' \| 'fixed'`                                                                                                                                               | `"absolute"`     | CSS positioning strategy.                                                                                                |

| Slot      | Slot props | Description                                         |
| --------- | ---------- | --------------------------------------------------- |
| `default` | —          | GhostMentionOption parts and one GhostMentionEmpty. |

<!-- @generated docs-api:vue/ghost-mention-content end -->

<!-- @generated docs-api:themes/ghost-mention-content begin -->

<!-- Source: packages/themes/manifests/ghost-mention-content.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostMentionContent` API, which it forwards.

<!-- @generated docs-api:themes/ghost-mention-content end -->

### `GhostMentionOption`

<!-- @generated docs-api:vue/ghost-mention-option begin -->

<!-- Source: packages/vue/manifests/ghost-mention-option.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop         | Type      | Default  | Description                                                                                                                        |
| ------------ | --------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `disabled`   | `boolean` | `false`  | Shown but not chosen.                                                                                                              |
| `insertText` | `string`  | —        | Exact replacement for the trigger text. Defaults to the trigger followed by `textValue`. An empty string removes the trigger text. |
| `textValue`  | `string`  | Required | The word for this suggestion: visible and inserted text by default.                                                                |
| `value`      | `string`  | Required | Identity, reported by `select`. Unique in the open list.                                                                           |

| Slot      | Slot props             | Description                                                          |
| --------- | ---------------------- | -------------------------------------------------------------------- |
| `default` | `highlighted: boolean` | Visible content. Defaults to `textValue`. Must not contain controls. |

<!-- @generated docs-api:vue/ghost-mention-option end -->
