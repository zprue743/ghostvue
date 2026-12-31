# GhostCommandPalette

`GhostCommandPalette` is a modal command surface for jumping to pages, running
editor actions, or switching settings from one searchable list. Import it and
its parts from `@ghostvue/themes` for the default scrim, elevation-4 surface,
input, and option styles. It composes the `GhostDialog` shell (focus trap,
scroll lock, inert background, dismissal, and focus restoration) with
`useGhostCombobox` (item registry, keyboard highlight, loading and empty
announcements), and follows the APG
[combobox with list autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/)
pattern inside a modal dialog.

You own the data and the behavior: you filter the items, load async results,
run the command in a `command` handler, and register any keyboard shortcut. The
palette ships no global listener, command registry, or fuzzy search. To style
the parts yourself or window very large catalogs, see
[Advanced: headless composition](#advanced-headless-composition).

## Search and run commands {#basic-use}

<GhostExample id="command-palette/themed" />

Every part in this example comes from `@ghostvue/themes`. Open the palette with
**Search commands** or press <kbd>Ctrl</kbd>+<kbd>J</kbd>
(<kbd>⌘</kbd>+<kbd>J</kbd> on macOS), type to filter, move with the arrow keys,
and press <kbd>Enter</kbd>. The palette closes, focus returns to where it was,
and the page shows the command you ran. Type a query that matches nothing, such
as `zzz`, to see the empty message.

Render `GhostCommandPaletteItem` children for the commands that match the
current query. Every item needs a stable, unique `id`. That `id` is the only
value the `command` event carries (`{ id }`), so key your handlers and your
command catalog by it. Two items with the same `id` log
[GHOST012](../warnings.md#ghost012) in development.

`GhostCommandPaletteGroup` with a `GhostCommandPaletteLabel` names a set of
related commands. `GhostCommandPaletteSeparator` draws a divider with
`role="none"`, so it is never a highlight or focus target. Groups never filter
or sort, and they do not nest. Item order in the DOM is the highlight order.

### Let Enter run the best match {#best-match}

By default, typing highlights nothing, so people press an arrow key before
<kbd>Enter</kbd>. Set `highlight-first` to highlight the first enabled item for each
query. Put the best match first, because the palette does not rank your items:

```vue
<GhostCommandPalette v-model:search="search" highlight-first @command="run">
  <!-- parts -->
</GhostCommandPalette>
```

- An empty query highlights nothing, so <kbd>Enter</kbd> runs nothing right after opening.
- An item that the person highlights with a key or the pointer stays highlighted when only
  the items change. Typing starts again at the first item.
- While `loading` is `true`, the palette highlights nothing. If you search on a server, set
  `loading` in your `search` handler, before a delay of your own such as a debounce, and not
  when the request starts. Otherwise <kbd>Enter</kbd> can run a result of the last query.
  Apply `search` itself at once, and delay only the request.

[Nested pages](#nested-pages) and [Large command sets](#large-command-sets) use it.

### Open with a keyboard shortcut {#keyboard-shortcut}

The palette does not intercept keys while it is closed. Register the shortcut
with [`useGhostHotkeys`](../hotkeys.md). The example's handler calls the exposed
`open()` from a template ref (setting `v-model:open` works too), and
`allowInEditable` lets it answer from a text field.

Mod+K is the usual binding. This docs site already uses Mod+K for its own
search, so the examples bind Mod+J. Give each shortcut a single owner, so one
press never opens two surfaces.

Focus returns to whatever was focused when the shortcut fired, even when that
is not the trigger. Use `returnFocus` on `GhostCommandPaletteContent` to send
it somewhere else. Advertise the shortcut with a visible `GhostKbd` hint and
`aria-keyshortcuts` on the trigger, as the example does. The headless
`command-palette/shortcut` example on the
[GhostCommandPalette reference page](/reference/vue/ghost-command-palette)
opens the palette from a text area and returns focus to it.

### Empty results

Render `GhostCommandPaletteEmpty` inside the list. It shows only when no items
are mounted and the palette is not loading. The list then drops its listbox
role so the message reads as plain text, and the polite live region announces
"No results available". Write the visible message for the task, for example by
suggesting a shorter query.

### Activation and close

`Enter` on the highlighted item, or a primary click, emits `command`
synchronously. The event is not cancelable. With `closeOnSelect` (the default)
the palette then requests close: it emits `update:open` with `false`, and
uncontrolled palettes close. Focus returns to the opener.

Activation never commits a selection and never copies the item's text into the
query. The query stays as typed for as long as the palette stays open, which
covers `closeOnSelect: false` and a controlled `open` that the parent keeps
`true`. When the palette actually closes, the query resets to `defaultSearch`
and `update:search` and `search` are emitted once, so your filtered or async
results match what the input shows on the next open. A parent that controls
`search` can keep its own value.

When the same action also sits in a toolbar or a menu, define its label, its
state and its handler once in your app, and check permission again when it
runs, because a palette can stay open while a role or a record changes. The
[Billing & Invoices example](../examples/billing.md) does this in
`invoice-actions.ts`.

### Nested pages {#nested-pages}

<GhostExample id="command-palette/nested-pages" />

You keep the current page and render its commands. Set `:close-on-select="false"`, and
close the palette yourself after a command that does something. The other rules:

- Clear the query when the page changes, and give commands on different pages different
  ids, so the new page starts with nothing highlighted.
- `Backspace` goes back only when the input was already empty. Ignore `event.repeat`, or
  holding the key clears the text and then leaves the page. `Escape` closes the palette
  from every page.
- Show a Back button or a breadcrumb for people who do not know the key. Call
  `focusInput()` from the default slot afterwards, because the button goes away.
- Focus stays in the input, so nothing tells a screen reader user that the page changed.
  Put the page's name in `messages.results`.
- Go to the first page when `open` becomes `true`.

### Accessible name

The palette must have a name. Render `GhostCommandPaletteTitle`, or pass
`aria-label` or `aria-labelledby` to `GhostCommandPaletteContent`. Without
either, development builds log [GHOST002](../warnings.md#ghost002). There is no
hidden default title. For a design without a visible heading, render the title
inside `GhostVisuallyHidden`. When the input has no `aria-label` of its own, it
is labelled by the title as well.

### Hints, footer, and theme tokens {#themed-use}

The example shows `GhostKbd` hints inside items and a key-hint footer. The
palette has no footer slot: render your own markup after
`GhostCommandPaletteList`, outside the listbox.

Importing from `@ghostvue/themes` loads `default.css`. The themed overlay and
content set `data-themed`, so the portaled palette uses `--ghost-scrim`, the
elevation-4 surface tokens, the control tokens for the input, and the combobox
option recipe for items. The highlighted item draws the token focus ring inset,
because DOM focus stays in the input. Set
`--ghost-command-palette-list-max-size` to change how tall the list grows
before it scrolls (default `min(50dvh, 22rem)`).

## Async search

<GhostExample id="command-palette/async" />

The example searches pages through a fake server with the themed parts. Each
query change emits `search` with `{ query, requestId }`. The `requestId`
increases monotonically, including the reset on close. Pass it to `begin()`
from `useGhostCommandPaletteAsyncSearch`, and apply a response only while
`isLatest(requestId)` is true. A slow response for an older query then never
replaces newer results or clears `loading` early. The example answers shorter
queries more slowly, so typing quickly resolves out of order.

Until the latest search answers, the mounted items belong to an older query. The
palette does not know which of your items came from a search, so `Enter` would
still run one. Bind `:disabled="loading"` on every item that came from the
search, as the example does. The items stay visible, the highlight clears, and
neither `Enter` nor a click runs them. Items that do not depend on the query, such
as **Try again** after a failed search, can stay enabled. Turn on **Fail searches
until I retry** to see it: the example keeps the palette open for that command
with `:close-on-select="!failed"`.

Set `loading` while a request is in flight. With
[`highlight-first`](#best-match), set it as soon as the query changes. The list then
keeps any mounted items (stale results), sets `aria-busy`, hides `GhostCommandPaletteEmpty`, and
announces "Loading results". The visible "Searching pages…" line in the example
is hidden from assistive technology because the palette already announces the
loading state. When loading ends with no items, the empty message appears and
"No results available" is announced. Type `zzz` to see it.

## Accessibility

| Key                     | Behavior                                                                   |
| ----------------------- | -------------------------------------------------------------------------- |
| `ArrowDown` / `ArrowUp` | Moves the highlight among enabled items (wraps); focus stays in the input. |
| `Home` / `End`          | Highlights the first or last enabled item.                                 |
| `Enter`                 | Activates the highlighted command.                                         |
| `Escape`                | Closes the palette (unless `closeOnEscape` is `false`) and restores focus. |
| `Tab` / `Shift+Tab`     | Cycles inside a modal palette.                                             |
| Printable keys          | Edit the query; you update the items.                                      |

- Focus moves to the input on open and stays there. The highlighted item is
  referenced with `aria-activedescendant` and reports `aria-selected="true"`;
  pressing items, labels, or separators does not move focus. The item that
  [`highlight-first`](#best-match) highlights works the same way.
- Arrow keys, `Home`, `End`, `Enter`, and `Escape` belong to an active input
  method editor (IME) composition. The palette ignores them until the
  composition ends.
- The polite live region inside the content announces "Loading results", the
  enabled result count, or "No results available". Override the strings with
  `messages`.
- A modal palette stays open while a nested portaled overlay (for example a
  `GhostPopover` opened from an item) takes focus. A non-modal palette
  (`modal: false`) closes when focus leaves it, without pulling focus back,
  following the combobox focus-departure rules. A modal palette never closes
  on focus departure.

## Advanced: headless composition {#advanced-headless-composition}

This section is for teams that bring their own design system or need to window
a very large catalog. The headless parts from `@ghostvue/vue` render the same
markup, roles, and keyboard behavior with no styles, so you write the CSS.

### Headless palette

<GhostExample id="command-palette/basic" />

Import the same parts from `@ghostvue/vue` instead of `@ghostvue/themes`. The
example groups static commands with a separator and filters them itself. The
headless overlay and content portal to `<body>` with no position or surface,
so the example brings its own unscoped `command-palette-demo` stylesheet: a
fixed scrim, an opaque surface near the top of the viewport, and item states
keyed on `data-highlighted` and `aria-disabled`. It reads semantic tokens with
system-color fallbacks, so it also works without a theme. The large command
set and shortcut examples share the same block.

### Large command sets

<GhostExample id="command-palette/virtualized" />

There is no `virtualized` prop. Render the first matches of each group and let typing
reach the rest, as in the example. Avoid a scroll virtualizer: `End`, wrapping and the
announced count know only the items that are mounted.

- Put the count in the group's `GhostCommandPaletteLabel`, such as "Records, 40 of
  1,960". The label names the group, so screen readers announce it too.
- Keep each command's `id` stable while the mounted items change.
- The keyboard highlight, `aria-activedescendant`, and the result-count
  announcement only cover mounted items. Unmounting the highlighted item clears
  the highlight; it never emits `command`.
- The list scrolls to the highlight as you move it with the keyboard. A pointer
  highlight never scrolls it.

The [GhostCommandPalette reference page](/reference/vue/ghost-command-palette)
also renders this example with a link to its source.

### Styling hooks

Every part carries `data-part` (`trigger`, `overlay`, `content`, `title`,
`input`, `list`, `item`, `group`, `label`, `separator`, `empty`). Items also
carry `data-state` (`active` or `disabled`) and `data-highlighted` while they
are highlighted; the trigger and input carry `data-state="open"`. The list sets
`aria-busy="true"` while loading.

<!-- @generated docs-api:styling/ghost-command-palette begin -->

<!-- Source: styling in packages/vue/manifests/ghost-command-palette.manifest.json, packages/vue/manifests/ghost-command-palette-content.manifest.json, packages/vue/manifests/ghost-command-palette-empty.manifest.json, packages/vue/manifests/ghost-command-palette-group.manifest.json, packages/vue/manifests/ghost-command-palette-input.manifest.json, packages/vue/manifests/ghost-command-palette-item.manifest.json, packages/vue/manifests/ghost-command-palette-label.manifest.json, packages/vue/manifests/ghost-command-palette-list.manifest.json, packages/vue/manifests/ghost-command-palette-overlay.manifest.json, packages/vue/manifests/ghost-command-palette-separator.manifest.json, packages/vue/manifests/ghost-command-palette-title.manifest.json, packages/vue/manifests/ghost-command-palette-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                      | Hook                    | Description                                                                                                                                                      |
| ------------------------------ | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostCommandPaletteContent`   | `data-part="content"`   | Surface with class ghost-command-palette-content and data-part="content".                                                                                        |
| `GhostCommandPaletteContent`   | `data-part="announcer"` | Visually hidden polite live region for loading, empty, and result-count messages.                                                                                |
| `GhostCommandPaletteContent`   | `data-state="open"`     | data-state="open" while mounted.                                                                                                                                 |
| `GhostCommandPaletteContent`   | `data-state="closed"`   | Applied on data-state while the surface plays its exit motion after logical close; the surface is also inert with inline pointer-events: none until it unmounts. |
| `GhostCommandPaletteEmpty`     | `data-part="empty"`     | Message with class ghost-command-palette-empty and data-part="empty".                                                                                            |
| `GhostCommandPaletteGroup`     | `data-part="group"`     | Group with class ghost-command-palette-group and data-part="group".                                                                                              |
| `GhostCommandPaletteInput`     | `data-part="input"`     | Field with class ghost-command-palette-input and data-part="input".                                                                                              |
| `GhostCommandPaletteInput`     | `data-state="open"`     | data-state="open" while the palette is open.                                                                                                                     |
| `GhostCommandPaletteItem`      | `data-part="item"`      | Option with class ghost-command-palette-item, data-part="item", and data-value set to the id.                                                                    |
| `GhostCommandPaletteItem`      | `data-state="active"`   | Highlighted (also data-highlighted).                                                                                                                             |
| `GhostCommandPaletteItem`      | `data-state="disabled"` | Cannot be highlighted or activated.                                                                                                                              |
| `GhostCommandPaletteLabel`     | `data-part="label"`     | Label with class ghost-command-palette-label and data-part="label".                                                                                              |
| `GhostCommandPaletteList`      | `data-part="list"`      | Listbox with class ghost-command-palette-list and data-part="list"; scrolls in the themed recipe.                                                                |
| `GhostCommandPaletteOverlay`   | `data-part="overlay"`   | Backdrop with class ghost-command-palette-overlay and data-part="overlay".                                                                                       |
| `GhostCommandPaletteOverlay`   | `data-state="open"`     | data-state="open" while mounted.                                                                                                                                 |
| `GhostCommandPaletteOverlay`   | `data-state="closed"`   | Applied on data-state while the backdrop plays its exit fade after logical close; inline pointer-events: none lets clicks reach the page.                        |
| `GhostCommandPaletteSeparator` | `data-part="separator"` | Divider with class ghost-command-palette-separator and data-part="separator".                                                                                    |
| `GhostCommandPaletteTitle`     | `data-part="title"`     | Heading with class ghost-command-palette-title and data-part="title".                                                                                            |
| `GhostCommandPaletteTrigger`   | `data-part="trigger"`   | Opener with class ghost-command-palette-trigger and data-part="trigger".                                                                                         |
| `GhostCommandPaletteTrigger`   | `data-state="open"`     | The palette is open.                                                                                                                                             |
| `GhostCommandPaletteTrigger`   | `data-state="closed"`   | The palette is closed.                                                                                                                                           |

The components on this page also set `[aria-expanded]`, `[aria-selected]`, `[aria-disabled]`, `[aria-busy]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-command-palette end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

### `GhostCommandPalette` (root)

`GhostCommandPalette` renders no element, so `class`, `style` and other
attributes on it have nowhere to go and are dropped. Put them on
`GhostCommandPaletteContent` or another part. In development, passing them logs
[GHOST124](../warnings.md#ghost124).

<!-- @generated docs-api:vue/ghost-command-palette begin -->

<!-- Source: packages/vue/manifests/ghost-command-palette.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                    | Default | Description                                                              |
| ---------------- | ----------------------- | ------- | ------------------------------------------------------------------------ |
| `closeOnEscape`  | `boolean`               | `true`  | Whether `Escape` closes the palette.                                     |
| `closeOnSelect`  | `boolean`               | `true`  | Requests close after a command is activated.                             |
| `defaultOpen`    | `boolean`               | `false` | Initial open state when `open` is omitted.                               |
| `defaultSearch`  | `string`                | `""`    | Initial query and the value it resets to on close.                       |
| `disabled`       | `boolean`               | `false` | Blocks opening, search, and command activation.                          |
| `highlightFirst` | `boolean`               | `false` | Highlights the first enabled item for a query, so that Enter can run it. |
| `loading`        | `boolean`               | `false` | Loading presentation: hides empty, sets `aria-busy`, announces loading.  |
| `messages`       | `GhostComboboxMessages` | —       | Overrides loading, empty, and results-count announcements.               |
| `modal`          | `boolean`               | `true`  | Modal shell (focus trap, scroll lock, inert background, overlay).        |
| `open`           | `boolean`               | —       | Controlled open state. Omit for uncontrolled mode.                       |
| `search`         | `string`                | —       | Controlled query text. Omit for uncontrolled mode.                       |

| Event     | Payload                             | Description                                                                                                            |
| --------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `command` | `GhostCommandPaletteCommandPayload` | Emitted synchronously with { id } when an enabled command is activated. Not cancelable; runs before any close request. |
| `search`  | `GhostComboboxSearchPayload`        | Emitted after each query change, including the reset on close, with a monotonic requestId for stale-response guards.   |

| Slot      | Slot props                                                                                           | Description                             |
| --------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `default` | `close: () => void`, `focusInput: () => void`, `loading: boolean`, `open: boolean`, `search: string` | Palette parts composed by the consumer. |

<!-- @generated docs-api:vue/ghost-command-palette end -->

<!-- @generated docs-api:themes/ghost-command-palette begin -->

<!-- Source: packages/themes/manifests/ghost-command-palette.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostCommandPalette` API, which it forwards.

<!-- @generated docs-api:themes/ghost-command-palette end -->

Events: `update:open`, `update:search`, `search` (`{ query, requestId }`), and
`command` (`{ id }`). The default slot receives
`{ open, search, loading, close, focusInput }`. A template ref exposes
`open()`, `close()`, `focusInput()`, and the `{ element, focus, blur }`
contract for the input.

`useGhostCommandPalette(options)` returns the same state and methods for a
custom root. `useGhostCommandPaletteAsyncSearch()` returns `{ begin, isLatest }`.

### Parts

- `GhostCommandPaletteTrigger`: same contract as `GhostDialogTrigger` (`as`,
  `disabled`). It is optional, and the root `disabled` disables it.
- `GhostCommandPaletteOverlay`: modal backdrop (`as`, `portal`, `portalTo`).
- `GhostCommandPaletteContent`: the `role="dialog"` surface. It takes `as`,
  `closeOnEscape` (overrides the root), `closeOnOutsideClick` (default `true`),
  `portal`, `portalTo`, `focusReady`, `initialFocus` (defaults to the input),
  and `returnFocus`. It also hosts the polite live region.
- `GhostCommandPaletteTitle`: the accessible name (`as`, default `h2`).
- `GhostCommandPaletteInput`: the `role="combobox"` query field (`as`,
  `disabled`). `placeholder` and other attributes fall through.
- `GhostCommandPaletteList`: the in-flow listbox. Style its height and
  scrolling with `class` or `style`.
- `GhostCommandPaletteItem`: `id` (required), `disabled`, `textValue`, and `as`.
- `GhostCommandPaletteGroup`, `GhostCommandPaletteLabel`,
  `GhostCommandPaletteEmpty`, and `GhostCommandPaletteSeparator`.

Every part merges your `class` and `style` and exposes
`{ element, focus, blur }`. The `data-*` styling hooks are listed under
[Styling hooks](#styling-hooks).

## Specification

See the [GhostCommandPalette specification](/specs/command-palette) for the
full contract and resolved decisions.
