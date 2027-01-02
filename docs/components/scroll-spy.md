# GhostScrollSpy

`GhostScrollSpy` keeps an in-page table of contents in step with the reader's
scroll position. Import it from `@ghostvue/themes` for a styled vertical
section rail. The rail marks the section being read, scrolls to a section when
a link is activated, and moves focus there.

Teams that bring their own design system can compose the same behavior from
`@ghostvue/vue`; see [Advanced: custom layout](#custom-layout).

## Navigate an article {#themed-rail}

<GhostExample id="scroll-spy/themed" />

The example imports every part from `@ghostvue/themes` and renders the rail
beside a short feature-flag rollout article. The article scrolls inside its own
panel, so the example passes that panel's template ref as `container`.

The ScrollSpy parts make up the navigation only. Each `GhostScrollSpyItem`
wraps one `GhostScrollSpyLink`, and the link's `target` names a section's `id`.
The sections are plain elements with ids, such as
`<section id="rollout-ramp">`, and need no ScrollSpy part.

Try it:

- **Jump to a section.** `Tab` to a link such as **Ramp up traffic** and press
  `Enter`. The panel scrolls the section to its top, focus moves into the
  section, the URL hash becomes `#rollout-ramp`, and the link turns active.
- **Keep reading.** Scroll the panel with the wheel, or focus it and use the
  arrow keys. The active link follows the section under the reading line.
- **Narrow the preview.** Below 34rem the rail stacks above the panel, so
  every link stays on screen while the article scrolls.

The panel is a named `role="region"` with `tabindex="0"`, so keyboard users can
scroll it. Each section has `tabindex="-1"` so link activation can focus it.
`:probe-offset="64"` puts the reading line 64px below the top of the panel, and
the last section is at least one panel tall, so a jump to any section brings it
to the top and keeps its link active.

Without `container`, ScrollSpy tracks and scrolls the window. Pass an element
or a template ref for a nested scroll area; tracking follows the ref when it
resolves or changes. Navigation honors the container's vertical scroll padding
and the section's scroll margin, so the example's `scroll-padding-block-start`
keeps each heading clear of the panel edge.

## Active section behavior {#active-section}

The active link has `aria-current="location"` and `data-state="active"`. The
themed recipe paints it in the default text color, with a mark on the line at
the start edge, while the other links stay muted. No link changes its width
when it becomes active. To indent the links of a deeper level, set
`padding-inline-start` on the link and not on the item, so that the mark stays
on the line.

- **Reading line.** The active section is the last one, in link order, whose
  start edge has crossed the probe line. `probeOffset` defaults to `0.4`:
  values in `(0, 1]` are a fraction of the container height, and `0` or values
  above `1` are pixel offsets from the start edge.
- **Before scrolling.** The first enabled link is active, including in
  server-rendered markup. Set `before-first="none"` to keep every link
  inactive until the first section reaches the reading line; see
  [Hero above the first section](#hero).
- **At the end.** When overall scroll progress reaches `endThreshold` (default
  `0.995`, the very end of the container), the last section becomes active even
  if its start never reaches the probe line, so short final sections still get
  their turn. A jump to an earlier section that cannot scroll to the top of the
  container also lands at the end, so the last link is marked. Leave enough
  content after the sections, as the example does, when every jump should mark
  the chosen link.
- **During a jump.** Activating a link or calling `scrollTo()` marks the chosen
  section at once and keeps it active while the container scrolls, so sections
  passed on the way are never marked. Progress and `data-travel` still update.
  Tracking resumes when the scroll ends, after 200ms without a scroll event
  where `scrollend` is unsupported, or as soon as the reader starts their own
  scroll with the wheel, touch, a key, or a pointer press.
- **Disabled and shared targets.** Disabled links are skipped when choosing the
  active section. If several links share a target, the first enabled link in
  DOM order owns the active state and the section counts once toward progress.
- **Refreshes.** Viewport and observed content resizes refresh tracking, and so
  does adding or removing a target section in the scroll container. Changing
  `probeOffset` or `endThreshold` refreshes the active section at the current
  scroll position.
- **Controlled state.** With a controlled `modelValue`, ScrollSpy requests a
  selection change once for consecutive measurements of the same section while
  the current value stays the same.

## Hero above the first section {#hero}

<GhostExample id="scroll-spy/hero" />

When a hero or intro sits above the first section, the default rail marks the
first link as the current location while the reader is still on the hero.
Set `before-first="none"` to leave every link inactive while the reading line
is above the first section:

- No link has `aria-current` or `data-state="active"`, and no item has
  `data-state="active"`, at load, in server-rendered markup, and again after
  the reader scrolls back up to the hero. Scrolling the first section to the
  reading line marks it as usual.
- `activeId` is `undefined` there, and `v-model` receives `undefined` when the
  reader scrolls back above the first section. A controlled parent that keeps
  its value keeps that link marked.
- `defaultValue` still marks its link in server markup and the first render;
  the first measurement after mount then clears it if the reader is above the
  first section. Leave `defaultValue` out to render no active link.
- `--ghost-scroll-spy-section-progress` stays `0` until the first section
  becomes active, then moves towards the second marker from there.
  `--ghost-scroll-spy-progress` still reports overall scroll progress.
- The end-of-container rule still applies, and a container that cannot scroll
  uses the reading line too, so a hero that fills it keeps every link
  inactive.

The default, `before-first="first"`, keeps the first link active above the
first section.

## Under a sticky header {#sticky-header}

<GhostExample id="scroll-spy/sticky-header" />

A sticky header covers the top of the page, so two numbers belong together:

```css
html {
  scroll-padding-top: 80px; /* header 64px, plus space */
}
```

```vue
<GhostScrollSpy :probe-offset="88">
  <!-- list, items and links -->
</GhostScrollSpy>
```

- **`scroll-padding-top`** is where a linked section stops. Links, `scrollTo()`
  and the browser's own jump to a hash all respect it.
- **`probe-offset`** is the reading line, a few pixels below that place. The
  default is 40% of the height. A short section stops at the top with the next
  one already above that line, so the wrong link would be marked.

Keep both in pixels, and the header's height too. With `rem`, a larger browser
font size moves the stop below the line, and the section before the linked one is
marked. A header that grows with its text has to pass its measured height to
both. The last sections of a page, which cannot reach the line, follow the
[end rule](#active-section).

### Links from your headings {#links-from-headings}

The example builds its links with a `v-for` over ids and titles that come from the
same data as the article, so the server's HTML has them too. For Markdown or a
CMS, use the outline it gives you. Only when there is none, read
`h2[id], h3[id]` from the rendered article after mount: the server then sends a
table of contents without links.

## Keyboard and focus

- `Tab` / `Shift+Tab` move between section links.
- `Enter` scrolls to the target, updates the URL hash (`historyMode` defaults to
  `replace`; see [Routers and the URL hash](#routers)), and moves focus into
  the section (`focusTarget` defaults to `true`).

Link activation and `scrollTo()` jump to the section immediately when reduced
motion is requested, even if the scroll container uses CSS smooth scrolling.

## Routers and the URL hash {#routers}

Link activation scrolls to the section without following the link, then writes
the section id to the URL hash. `historyMode` controls that write:

- `replace` (default) swaps the current history entry for the current path and
  query plus `#section-id`, so Back does not step through sections.
- `push` adds a history entry for each activation.
- `none` leaves the URL alone. Scrolling, focus, and the active link work the
  same.

A hash-mode router, such as vue-router's `createWebHashHistory()`, keeps its
route in the hash (`/#/settings`). The default write replaces that route with
the section id, so the app loses its route. In those apps, set
`history-mode="none"`:

```vue
<GhostScrollSpy history-mode="none">
  <!-- list, items, and links as usual -->
</GhostScrollSpy>
```

Path-based routing, such as `createWebHistory()`, keeps the route in the path,
so the default only changes the hash after it.

## Advanced: custom layout {#custom-layout}

This section is for teams that bring their own design system and style the
navigation themselves. Import the same parts from `@ghostvue/vue`; they render
semantic markup and state attributes but no visual styles.

### Headless list markup {#basic-navigation}

<GhostExample id="scroll-spy/basic" />

The compound parts render `<nav>` → `<ol>` → `<li>` → `<a href="#...">` via
`GhostScrollSpyLink`. Style them through `data-part` and `data-state`. Progress
is exposed as `--ghost-scroll-spy-progress` and
`--ghost-scroll-spy-section-progress` on the root without per-frame Vue
re-renders. Both progress values stay at zero when there are no
measurable targets. The example's short style block is a starting point to
copy: it marks the current section's link through `[data-state="active"]` with
an accent bar and bold text.

When enabled, `GhostScrollSpyLink` forwards its default fragment or explicit
`href` to a custom link component passed through `as`.

### Composable layout {#composable-layout}

<GhostExample id="scroll-spy/composable" />

Use the root scoped slot (`activeId`, `scrollTo`, `travelDirection`,
`itemCount`) or `useGhostScrollSpy` when the default list markup is not enough.

The [docs homepage](/) uses `--ghost-scroll-spy-section-progress` to move a
ghost between markers on the right-hand rail. With reduced motion, the active
ring updates immediately and the traveling ghost is hidden.

## Styling hooks

<!-- @generated docs-api:styling/ghost-scroll-spy begin -->

<!-- Source: styling in packages/vue/manifests/ghost-scroll-spy.manifest.json, packages/vue/manifests/ghost-scroll-spy-item.manifest.json, packages/vue/manifests/ghost-scroll-spy-link.manifest.json, packages/vue/manifests/ghost-scroll-spy-list.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component            | Hook                                  | Description                                                                  |
| -------------------- | ------------------------------------- | ---------------------------------------------------------------------------- |
| `GhostScrollSpy`     | `data-part="root"`                    | Navigation landmark hosting scroll measurement and CSS custom properties.    |
| `GhostScrollSpy`     | `data-travel`: `up`, `down`           | On the root while the scroll container is moving.                            |
| `GhostScrollSpy`     | `--ghost-scroll-spy-progress`         | Overall normalized scroll progress (0..1).                                   |
| `GhostScrollSpy`     | `--ghost-scroll-spy-section-progress` | Interpolated marker position between registered sections (0..1).             |
| `GhostScrollSpyItem` | `data-part="item"`                    | Wrapper for one entry in the scroll spy list.                                |
| `GhostScrollSpyItem` | `data-state="active"`                 | The item's target section is the active one; absent otherwise.               |
| `GhostScrollSpyLink` | `data-part="link"`                    | The link to a section; it also sets aria-current="location" while active.    |
| `GhostScrollSpyLink` | `data-state="active"`                 | The link's section is active and the link is not disabled; absent otherwise. |
| `GhostScrollSpyList` | `data-part="list"`                    | The list element that groups the scroll spy items.                           |

<!-- @generated docs-api:styling/ghost-scroll-spy end -->

## API

See the [specification](/specs/scroll-spy).

<!-- @generated docs-api:vue/ghost-scroll-spy begin -->

<!-- Source: packages/vue/manifests/ghost-scroll-spy.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                                                     | Default           | Description                                                                                                                                                                                                                                                                                                                 |
| ---------------- | -------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`             | `GhostScrollSpyElement`                                  | `"nav"`           | Element or component rendered as the root navigation landmark.                                                                                                                                                                                                                                                              |
| `beforeFirst`    | `GhostScrollSpyBeforeFirst` `'first' \| 'none'`          | `"first"`         | What is active while the reading line is above the first section: `first` keeps the first section active, and `none` leaves every link inactive (no `aria-current`), including in server-rendered markup when neither `modelValue` nor `defaultValue` is set. Use `none` when a hero or intro sits above the first section. |
| `container`      | `HTMLElement \| null \| Window`                          | —                 | Scroll container to observe and scroll. Omit it to track the viewport (`window`).                                                                                                                                                                                                                                           |
| `defaultValue`   | `string`                                                 | —                 | Initial active section id in uncontrolled mode. When neither this nor `modelValue` is set, the first enabled link starts active unless `beforeFirst` is `none`.                                                                                                                                                             |
| `endThreshold`   | `number`                                                 | —                 | Overall scroll progress (`0`-`1`) at or above which the last section becomes active, so short trailing sections stay reachable. Defaults to `0.995`.                                                                                                                                                                        |
| `focusTarget`    | `boolean`                                                | `true`            | Whether plain link activation moves focus to the target section so the next `Tab` continues inside it. A section without a `tabindex` gets `tabindex="-1"` the first time it receives focus.                                                                                                                                |
| `historyMode`    | `'none' \| 'push' \| 'replace'`                          | `"replace"`       | How plain link activation updates the URL hash: `replace` rewrites the current history entry, `push` adds one, and `none` leaves the URL unchanged.                                                                                                                                                                         |
| `label`          | `string`                                                 | `"Page sections"` | Accessible name applied as `aria-label` when neither `aria-label` nor `aria-labelledby` is passed through attrs.                                                                                                                                                                                                            |
| `modelValue`     | `string`                                                 | —                 | Controlled active section id, without a leading `#`. The active link gets `aria-current="location"`.                                                                                                                                                                                                                        |
| `orientation`    | `GhostScrollSpyOrientation` `'horizontal' \| 'vertical'` | `"vertical"`      | Layout axis of the rail, exposed as `data-orientation` on the root.                                                                                                                                                                                                                                                         |
| `probeOffset`    | `number`                                                 | —                 | Activation line measured from the container's start edge. Values in `(0, 1]` are a fraction of the container height; `0` or values above `1` are pixels. The active section is the last one whose start edge has crossed this line. Defaults to `0.4`.                                                                      |
| `scrollBehavior` | `ScrollBehavior` `'auto' \| 'instant' \| 'smooth'`       | `"smooth"`        | Scroll behavior for link activation and `scrollTo()`. Navigation is instant while `prefers-reduced-motion: reduce` matches.                                                                                                                                                                                                 |
| `travelSettleMs` | `number`                                                 | `180`             | Milliseconds without a scroll frame before `data-travel` and the `travelDirection` slot prop clear.                                                                                                                                                                                                                         |

| Event      | Payload                                                                             | Description                                                                                                                                                                                                                                              |
| ---------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activate` | `{ id: string; element: HTMLElement \| null; event: MouseEvent \| KeyboardEvent; }` | Fires on plain primary activation (unmodified left click or `Enter`) of a link whose target section exists, before any scrolling. Calling `detail.event.preventDefault()` in the handler skips the scroll, hash update, focus move and active-id change. |

| Slot      | Slot props                                                                                                                                                                                                             | Description                                                                                                                                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` | `activeId: string \| undefined`, `itemCount: number`, `scrollTo: (targetId: string, options?: { behavior?: ScrollBehavior; focus?: boolean; }) => void`, `travelDirection: GhostScrollSpyTravelDirection \| undefined` | Navigation content, usually a `GhostScrollSpyList` of `GhostScrollSpyItem` and `GhostScrollSpyLink` parts. Scroll progress is written to CSS custom properties on the root rather than slot props, so scrolling does not re-render the slot. |

<!-- @generated docs-api:vue/ghost-scroll-spy end -->

<!-- @generated docs-api:themes/ghost-scroll-spy begin -->

<!-- Source: packages/themes/manifests/ghost-scroll-spy.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostScrollSpy` API, which it forwards.

<!-- @generated docs-api:themes/ghost-scroll-spy end -->

| Part                 | Element | Key semantics               |
| -------------------- | ------- | --------------------------- |
| `GhostScrollSpy`     | `nav`   | `aria-label`, CSS variables |
| `GhostScrollSpyList` | `ol`    | ordered section sequence    |
| `GhostScrollSpyItem` | `li`    | list item wrapper           |
| `GhostScrollSpyLink` | `a`     | `aria-current="location"`   |
