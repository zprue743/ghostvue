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

| Prop          | Type                          | Default      | Description                                                                            |
| ------------- | ----------------------------- | ------------ | -------------------------------------------------------------------------------------- |
| `as`          | `'div'`                       | `"div"`      | Scroll root host. Closed union; only div is supported initially.                       |
| `label`       | `string`                      | —            | When the root is a tab stop with no inner focusables, sets role=region and aria-label. |
| `orientation` | `GhostScrollAreaOrientation`  | `"vertical"` | Which axes may scroll when content exceeds the box.                                    |
| `type`        | `GhostScrollAreaOverflowType` | `"auto"`     | Native overflow mode on enabled axes: auto or scroll.                                  |

| Slot      | Slot props | Description                                         |
| --------- | ---------- | --------------------------------------------------- |
| `default` | —          | Scrollable content inside the native overflow root. |

<!-- @generated docs-api:vue/ghost-scroll-area end -->

<!-- @generated docs-api:themes/ghost-scroll-area begin -->

<!-- Source: packages/themes/manifests/ghost-scroll-area.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostScrollArea` API, which it forwards.

<!-- @generated docs-api:themes/ghost-scroll-area end -->

Native attributes fall through to the scroll root (`id`, `class`, `dir`,
`aria-labelledby`, sizing styles). There is no v-model.

### Focus and naming

When content overflows and the slot has **no tabbable descendants**, the root
receives `tabindex="0"`. Provide `label` then so the tab stop is named
(`role="region"` and `aria-label`). You can also name the region through
fallthrough `aria-labelledby` together with an explicit `role` when you need a
custom pattern. When buttons, links, or
fields live inside, the root stays out of the tab order and keyboard users scroll
via those controls or pointer.

## Accessibility

A focused native overflow root scrolls with platform keys (arrows, Page Up/Down,
Home/End, Space). The component does not install key handlers. RTL layouts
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
`tabindex`, and `data-*` attributes as `GhostScrollArea`.

### Styling hooks

The scroll root uses class `ghost-scroll-area`, `data-part="root"`,
`data-orientation`, `data-type` (`auto` or `scroll`), and runtime
`data-overflow` (`none`, `vertical`, `horizontal`, or `both`). Target overflow
affordances without replacing native scrollbars:

```css
.ghost-scroll-area[data-overflow='vertical'] {
  max-block-size: var(--panel-scroll-max, 16rem);
}
```
