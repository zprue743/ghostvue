# GhostScrollArea

`GhostScrollArea` is a bounded native overflow container. Import it from
`@ghostvue/themes` for scrollbar containment and token-colored native
scrollbars. The themed wrapper adds styling only: overflow measurement,
focus, and naming come from the headless component in `@ghostvue/vue`. To
style the region yourself or bind the contract to your own element, see
[Advanced: headless composition](#advanced-headless-composition).

## Workspace activity feed

<GhostExample id="scroll-area/activity-feed" />

A bounded `GhostScrollArea` inside a `GhostCard` keeps a fixed height while
scrolling through deterministic activity entries. Because there are no
focusable controls inside, `label` names the region (`role="region"` +
`aria-label`) so keyboard users can focus and scroll it.

## Horizontal strip

<GhostExample id="scroll-area/horizontal" />

Set `orientation="horizontal"` when a row of items is wider than its card. Each
environment tile is at most 85% of the region's width, so a phone shows one
whole tile with the next one peeking in, and the rest scroll on the inline axis
inside the region. The page itself never scrolls sideways. Tab to the
**Deployment environments** region, then press the left and right arrow keys to
scroll to the last tile. Use `orientation="both"` for content that is wide and
tall, such as a table preview.

## Size the region {#themed-use}

<GhostExample id="scroll-area/themed" />

The component never picks a size. Set a block-size constraint for vertical
overflow, or an inline-size constraint for horizontal overflow, on the root
(`style`, `class`) or through the layout parent. The root applies native
`overflow-y: auto` by default and exposes `data-overflow` when content exceeds
the box. The themed wrapper adds `data-themed`, `overscroll-behavior: contain`,
and `scrollbar-color` where the engine supports it.

### Scrollbar clearance

The themed wrapper keeps content clear of the scrollbar. Overlay scrollbars
(macOS, iOS, Android) draw on top of the content and ignore
`scrollbar-gutter`, so the root reserves `--ghost-space-inset-scrollbar` on the
side where each scrollbar sits:

| `orientation` | Reserved space                               |
| ------------- | -------------------------------------------- |
| `vertical`    | `padding-inline-end`                         |
| `horizontal`  | `padding-block-end`                          |
| `both`        | `padding-inline-end` and `padding-block-end` |

The space is there whether or not the content overflows, so nothing moves when
the scrollbar appears. Classic scrollbars take their own track next to the
padding, and `type="scroll"` also reserves that track with
`scrollbar-gutter: stable`. Logical properties keep the space on the scrollbar
side in right-to-left layouts. Do not add your own padding for the scrollbar.
If you set `padding` on the root, your value replaces the reserved space, so
include `var(--ghost-space-inset-scrollbar)` on those edges.

## Stick to bottom {#stick-to-bottom}

<GhostExample id="scroll-area/stick-to-bottom" />

Set `stick-to-bottom` on a log, build output, or chat so the view follows new
content while the reader is at the bottom. Press **Run build**, then scroll up
with the wheel, a scrollbar drag, a touch drag, or `ArrowUp` / `PageUp` /
`Home` on the focused region: following stops at once and later lines arrive
below the view without pulling the reader back. Scrolling back to the bottom
(or pressing `End`) resumes following.

- **`v-model:stuck`** is `true` while the view follows and `false` after the
  reader scrolls up. Bind it to show a "Jump to latest" button, as above.
  Setting it to `true` scrolls to the bottom instantly and resumes following;
  setting it to `false` stops following and leaves the position alone. Omit it
  for uncontrolled mode, which starts `true`. A parent that ignores
  `update:stuck(false)` keeps the view following, so the reader's next scroll
  is undone by the next content change. Only do that on purpose, for example
  for a kiosk log.
- **`scrollToBottom(options?)`** on a template ref scrolls to the bottom and
  resumes following. `{ behavior: 'smooth' }` animates, except under
  `prefers-reduced-motion: reduce`. It also works without `stickToBottom`.
- **Following is always instant** and ignores `scroll-behavior: smooth` on the
  root. It never moves focus, never changes the selection, and adds no live
  region. Announcing new messages is up to you; the
  [chat recipe](./chat-message.md#build-a-chat) shows the pattern.
- **Focus and pointers win.** A keyboard-focused control inside the log is
  never scrolled out of view: following stops instead. While a mouse button or
  finger is down inside the log, following pauses, so a click lands on what
  you pressed; it catches up when you let go.
- **Keep one growing child.** Put the content in one direct element child,
  such as the example's `<ol>`, so growth is followed before the next paint.
  Text placed directly in the root is still followed, one frame later.
- `data-stuck` (`"true"` or `"false"`) is on the root only while
  `stickToBottom` is active. `stickToBottom` applies to `vertical` and `both`;
  with `horizontal` it is ignored and a development warning (`GHOST028`) is
  logged.

With server rendering, the HTML first paints at the top of the content and
jumps to the bottom when the component hydrates, because the server cannot set
a scroll position. Render the log on the client only if that jump is not
acceptable. For a full chat view with message bubbles, a composer, and
announcements, see [GhostChatMessage](./chat-message.md#build-a-chat).

## Load older messages above the reader {#load-older}

<GhostExample id="scroll-area/older-messages" />

When rows are added above the ones on screen, the reader should keep looking at the
same line. Browsers try to do this themselves, but none does it for a reader at the
very top, and Safari does not do it at all. Measure one message before and after the
change:

```ts
async function keepPlace(
  scroller: HTMLElement,
  anchor: HTMLElement,
  change: () => void,
): Promise<void> {
  const before = anchor.getBoundingClientRect().top
  change()
  await nextTick()
  const moved = anchor.getBoundingClientRect().top - before
  scroller.scrollTo({ top: scroller.scrollTop + moved, behavior: 'instant' })
}
```

- `anchor` is the first message in view. Key the messages by id, so it is the same
  element after the change.
- Set `overflow-anchor: none` on the scroller, so the browser does not correct a
  second time.
- Call it when the data has arrived, not before the request. The reader may have
  moved on.
- `stick-to-bottom` can stay on. It follows only a reader who is at the end.
- Keep the button that loads more in place above the messages, so it keeps focus,
  and say in a polite status how many were added.
- Images without a known height still move the text when they load. Give them a
  size.

Load a long history in pages: the scroll area does not skip messages that are out
of view.

## When native scrolling is enough

`GhostScrollArea` is native scrolling with the bookkeeping done for you. It
measures overflow and makes the root a named tab stop only while content
overflows and nothing inside can take focus. A plain element with
`overflow: auto` is enough when:

- **The content has its own controls.** Links, buttons, and fields inside the
  box are reachable with `Tab`, and the browser scrolls each one into view when
  it gains focus. `GhostScrollArea` also leaves its root out of the tab order
  in this case.
- **Nothing is clipped.** Content that can grow with the page, or wrap to the
  available width, does not need a scroll region at all. Prefer wrapping to
  sideways scrolling for text.

Reach for `GhostScrollArea` when the overflow depends on data or viewport size
and the content is static text or media, as in the examples above.

## API

<!-- @generated docs-api:vue/ghost-scroll-area begin -->

<!-- Source: packages/vue/manifests/ghost-scroll-area.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop            | Type                                                                | Default      | Description                                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`            | `'div'`                                                             | `"div"`      | Scroll root host. Closed union; only div is supported initially.                                                                                                                                          |
| `label`         | `string`                                                            | —            | When the root is a tab stop with no inner focusables, sets role=region and aria-label.                                                                                                                    |
| `orientation`   | `GhostScrollAreaOrientation` `'both' \| 'horizontal' \| 'vertical'` | `"vertical"` | Which axes may scroll when content exceeds the box.                                                                                                                                                       |
| `stickToBottom` | `boolean`                                                           | `false`      | Follow new content at the bottom while the reader is at the bottom, and stop following when the reader scrolls up. Applies to `vertical` and `both`; ignored with a development warning for `horizontal`. |
| `stuck`         | `boolean`                                                           | —            | Whether the view is following new content (`v-model:stuck`). Omit for uncontrolled mode, which starts `true`. Ignored while `stickToBottom` is not effective.                                             |
| `type`          | `GhostScrollAreaOverflowType` `'auto' \| 'scroll'`                  | `"auto"`     | Native overflow mode on enabled axes: auto or scroll.                                                                                                                                                     |

| Slot      | Slot props | Description                                         |
| --------- | ---------- | --------------------------------------------------- |
| `default` | —          | Scrollable content inside the native overflow root. |

<!-- @generated docs-api:vue/ghost-scroll-area end -->

<!-- @generated docs-api:themes/ghost-scroll-area begin -->

<!-- Source: packages/themes/manifests/ghost-scroll-area.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostScrollArea` API, which it forwards.

<!-- @generated docs-api:themes/ghost-scroll-area end -->

Native attributes fall through to the scroll root (`id`, `class`, `dir`,
`aria-labelledby`, sizing styles). The only model is `v-model:stuck`, used with
[`stickToBottom`](#stick-to-bottom).

### Focus and naming

When content overflows and the slot has **no tabbable descendants**, the root
receives `tabindex="0"`. Provide `label` then so the tab stop is named
(`role="region"` and `aria-label`). You can also name the region through
fallthrough `aria-labelledby` together with an explicit `role` when you need a
custom pattern. When buttons, links, or
fields live inside, the root stays out of the tab order and keyboard users scroll
via those controls or pointer. If such content arrives while the root itself
has focus, the root keeps its `tabindex`, role, and name until it loses focus,
so focus never drops to the page.

## Accessibility

A focused native overflow root scrolls with platform keys (arrows, Page Up/Down,
Home/End, Space). The component never handles or cancels keys. With
`stickToBottom`, it only observes `ArrowUp`, `PageUp`, `Home`, and
`Shift+Space` on the focused root to stop following before the browser
scrolls; `End` (or any scroll that reaches the bottom) resumes it. RTL layouts
inherit native horizontal scroll direction from `dir` on the root or document.

The root has no focus style of its own. Keyboard focus shows the browser's
`:focus-visible` outline (or your app's) around the whole region, so keep
ancestors from clipping the root's outer edge.

SSR renders `data-overflow="none"` and omits `tabindex` until the client
measures layout.

## Advanced: headless composition {#advanced-headless-composition}

The headless component from `@ghostvue/vue` renders the same root with no
styles. Use it with your own scrollbar and spacing rules, or use
`useGhostScrollArea` to apply the contract to an element you already render.

### Headless region {#vertical-region}

<GhostExample id="scroll-area/basic" />

The example sets `max-block-size` inline. Everything else, including the native
scrollbar, comes from the browser.

### Composable path

<GhostExample id="scroll-area/composable" />

`useGhostScrollArea(options, element)` returns `rootProps` to bind on your own
host element. The returned props carry the same `role`, `aria-label`,
`tabindex`, and `data-*` attributes as `GhostScrollArea`. Pass
`stickToBottom`, `stuck`, and `onStuckChange` to opt in to following; the
composable also returns a read-only `stuck` ref and `scrollToBottom()`.

### Styling hooks

The scroll root uses class `ghost-scroll-area`, `data-part="root"`,
`data-orientation`, `data-type` (`auto` or `scroll`), runtime
`data-overflow` (`none`, `vertical`, `horizontal`, or `both`), and, with
`stickToBottom`, `data-stuck` (`true` or `false`). Target overflow
affordances without replacing native scrollbars:

```css
.ghost-scroll-area[data-overflow='vertical'] {
  max-block-size: var(--panel-scroll-max, 16rem);
}
```

<!-- @generated docs-api:styling/ghost-scroll-area begin -->

<!-- Source: styling in packages/vue/manifests/ghost-scroll-area.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component         | Hook                                                 | Description                                                                                                                                                                                                       |
| ----------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostScrollArea` | `data-part="root"`                                   | Native overflow host. data-orientation and data-type configure axes; data-overflow reflects measured overflow (none, vertical, horizontal, both); data-stuck reflects following while stickToBottom is effective. |
| `GhostScrollArea` | `data-orientation`: `vertical`, `horizontal`, `both` | Resolved orientation on the root. Always present.                                                                                                                                                                 |
| `GhostScrollArea` | `data-stuck`: `true`, `false`                        | Present only while stickToBottom is effective: true while following new content, false after the reader scrolls up.                                                                                               |

<!-- @generated docs-api:styling/ghost-scroll-area end -->
