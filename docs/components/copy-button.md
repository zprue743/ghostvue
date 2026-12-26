# GhostCopyButton

`GhostCopyButton` copies one text, such as an invite link, an API key or an id
in a table row. It shows whether the copy worked and tells screen readers,
while focus stays on the button. Import it from `@ghostvue/themes` for the
default look, or see
[Advanced: headless composition](#advanced-headless-composition).

```vue
<GhostCopyButton :text="inviteLink">Copy invite link</GhostCopyButton>
```

## Copy an invite link {#invite-link}

<GhostExample id="copy-button/invite-link" />

The mark before the label turns into a check for two seconds after a copy, and
into a cross when the copy failed. The label stays the same.

A write can fail on an insecure origin, without permission, or inside a frame
without `allow="clipboard-write"`. The button announces `messages.failed` and
stays enabled, so pressing it again is the retry. It does not know where the
text is on your page, so finish the job in `copySettled`: this example moves
focus to the link, selects it and says how to copy it by hand.

## Icon-only buttons in a table {#table-rows}

<GhostExample id="copy-button/table-rows" />

`icon-only` shows only the mark. Give each button an `aria-label` that says
what it copies, so a list of buttons does not read "Copy, Copy, Copy". Without
one, the development build logs a
[missing-name warning](../warnings.md#ghost161).

## What gets copied {#text}

`text` is written exactly as given, including line breaks and spaces. It is not
put in the DOM or logged.

Pass a function when the text is expensive to build. It runs once per press:

```vue
<GhostCopyButton :text="() => toCsv(rows)">Copy as CSV</GhostCopyButton>
```

- **It must return the text itself, not a promise.** Browsers can reject a
  write that starts after the click has finished. If you have to fetch the
  text, fetch it before the user presses the button.
- **Use a function when your own `click` listener changes the value.** A string
  is read as last rendered, so the listener's change would come too late.
- **Give a reused button a `key`.** When a string `text` changes, the button
  goes back to idle, so it never says "Copied" about a value nobody copied. A
  function can't be compared like that. If the button moves on to another
  record, set `:key="record.id"`.

If the function throws, nothing is copied and the error reaches Vue's error
handling.

To stop a copy, call `event.preventDefault()` in a `click` listener.

## Labels and messages {#messages}

`messages` replaces the built-in English texts. Say what was copied when a page
has more than one copy button:

```vue
<GhostCopyButton :text="key" :messages="{ copied: 'API key copied' }">
  Copy API key
</GhostCopyButton>
```

Do not change the label to "Copied". The announcement already says it, so a
screen reader would say it twice, and the layout would move. To show the state
yourself, swap an icon, as the
[headless example](#advanced-headless-composition) does.

## Styling the button {#themed-use}

The themed button takes the visual props of [`GhostButton`](./button.md), with
`outline` as the default variant:

<!-- @generated docs-api:themes/ghost-copy-button begin -->

<!-- Source: packages/themes/manifests/ghost-copy-button.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostCopyButton` API, which it forwards:

| Prop       | Type                                        | Default     | Description                                                                                                                   |
| ---------- | ------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `variant`  | `'solid' \| 'soft' \| 'outline' \| 'ghost'` | `"outline"` | Visual treatment, as on the themed GhostButton, except that the default is outline.                                           |
| `tone`     | `'accent' \| 'neutral' \| 'danger'`         | `"accent"`  | Semantic color intent, independent of variant. The default omits data-tone.                                                   |
| `size`     | `'sm' \| 'md' \| 'lg'`                      | `"md"`      | Control size. The default omits data-size so CSS can treat a missing hook as md.                                              |
| `block`    | `boolean`                                   | `false`     | Stretch to the available inline size via data-block.                                                                          |
| `iconOnly` | `boolean`                                   | `false`     | Square button that shows only the mark. It does not render messages.copy, so it needs an aria-label that says what it copies. |

<!-- @generated docs-api:themes/ghost-copy-button end -->

An element with `data-part="icon"` in the slot, such as a `GhostIcon`, turns the
built-in mark off.

Importing from `@ghostvue/themes` loads every style it needs. If you import it
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, `@ghostvue/themes/recipes/button.css` and
`@ghostvue/themes/recipes/copy-button.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## When not to use it

- **Code samples.** [`GhostCodeBlock`](./code-block.md) has its own copy button,
  which also selects the code when a copy fails.
- **Rich content.** It copies text only, not HTML, images or files.
- **A copy control that isn't a button**, such as a menu item. Use
  [`useGhostClipboard`](./code-block.md#clipboard).

## Accessibility

| Topic         | Behavior                                                                                                                                                  |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keyboard      | `Enter` and `Space` copy, as on any button.                                                                                                               |
| Focus         | Stays on the button after success and failure, unless your app moves it.                                                                                  |
| Name          | The slot text or `aria-label`. It is the same in every state.                                                                                             |
| Announcements | A visually hidden `role="status"` element beside the button announces each result once. Copying twice announces twice. Nothing is said when it times out. |
| Color         | The mark changes shape, so the result does not depend on color. It uses system colors in forced colors.                                                   |

NVDA and VoiceOver checks of the announcement have not been done yet.

The server renders the idle button and an empty status element. No browser API
is read before a press.

See the [GhostCopyButton specification](/specs/copy-button) for the complete
contract.

## Advanced: headless composition {#advanced-headless-composition}

`GhostCopyButton` from `@ghostvue/vue` has the same behavior and no styles.

<GhostExample id="copy-button/headless" />

It renders two elements side by side, the button and the status element.
Attributes, classes and listeners go to the button. The status element is
hidden with inline styles and takes no space in a flex or grid parent.

`v-show` and `<Transition>` need a single element, so put them on a wrapper
around the headless component:

```vue
<div v-show="canCopy">
  <GhostCopyButton :text="link" />
</div>
```

### Styling hooks

<!-- @generated docs-api:styling/ghost-copy-button begin -->

<!-- Source: styling in packages/vue/manifests/ghost-copy-button.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component         | Hook                  | Description                                                                                                                                                  |
| ----------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GhostCopyButton` | `data-part="button"`  | The native button. Consumer attributes, class and listeners land here. data-state carries the result of the latest copy.                                     |
| `GhostCopyButton` | `data-part="status"`  | Polite role=status live region, a sibling right after the button, in the server markup. Always visually hidden, and takes no space in a flex or grid parent. |
| `GhostCopyButton` | `data-state="idle"`   | data-state before a copy, after copiedDuration, and after text changes.                                                                                      |
| `GhostCopyButton` | `data-state="copied"` | data-state after a successful write, for copiedDuration.                                                                                                     |
| `GhostCopyButton` | `data-state="failed"` | data-state after a failed write, until the next press or until text changes.                                                                                 |

<!-- @generated docs-api:styling/ghost-copy-button end -->

## API

<!-- @generated docs-api:vue/ghost-copy-button begin -->

<!-- Source: packages/vue/manifests/ghost-copy-button.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                               | Default  | Description                                                                                                                                                                                                                      |
| ---------------- | ---------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `copiedDuration` | `number`                           | `2000`   | How long `copied` lasts, in ms. `0`, a negative number, or a non-finite number keeps it until the next copy or until `text` changes.                                                                                             |
| `disabled`       | `boolean`                          | `false`  | Native `disabled` on the button. `copy()` then writes nothing.                                                                                                                                                                   |
| `messages`       | `Partial<GhostCopyButtonMessages>` | `"{}"`   | Text overrides, merged over the defaults.                                                                                                                                                                                        |
| `text`           | `(() => string) \| string`         | Required | What to copy, written exactly as given. A string is read as last rendered. A function is called once per activation; it must return the text itself, not a promise, because a write that starts after the click can be rejected. |

| Event         | Payload                           | Description                                                                           |
| ------------- | --------------------------------- | ------------------------------------------------------------------------------------- |
| `copySettled` | `GhostCopyButtonCopySettledEvent` | After the latest write settles, with the text that was written and whether it worked. |

| Slot      | Slot props                   | Description                                                                                                       |
| --------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `default` | `state: GhostClipboardState` | Button content. Falls back to messages.copy. Keep its text the same in every state; an icon can follow the state. |

<!-- @generated docs-api:vue/ghost-copy-button end -->
