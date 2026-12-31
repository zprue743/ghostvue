---
schemaVersion: 1.0.0
component: GhostPagination
components:
  - GhostPagination
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the disclosure and navigation family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1212: https://github.com/zprue743/ghostvue/pull/1212. Design approval only. On 2026-12-31 zprue743 approved the amendment for quieter pages and one phone row, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-pagination.manifest.json
  - packages/themes/manifests/ghost-pagination.manifest.json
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

# GhostPagination specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the disclosure and navigation family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-26 and implemented):** icon slots and opt-in page links are specified in the
> [Icons and page links amendment](#icons-and-links-amendment).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented in
> [PR #PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM)):** quiet pages, drawn arrows and one row on a phone. See
> [Quieter pages and one phone row](#quiet-pages-amendment).

## Purpose and user problems

`GhostPagination` navigates a bounded sequence of pages (for example table
results or paged lists). It exposes first, previous, next, and last actions plus
numbered page controls with ellipsis when the page count is large. Consumers
own fetching, server totals, and page-size math; the component only maps user
intent to a page index.

## Non-goals

- Data loading, caching, optimistic updates, and error UI stay outside the
  component.
- Page size selection, “showing X–Y of Z results” copy, and URL/router
  synchronization are consumer-owned.
- Infinite scroll, load-more, and virtualized lists are separate patterns.
- Composing `GhostButton` is optional; headless pagination uses native
  `button` hosts with the same activation contract as other interactive parts.
- Custom per-page rendering beyond optional `page` / `ellipsis` slots is out of
  scope for the initial API.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostPagination` / `useGhostPagination`:

| Prop            | Type                               | Default           | Contract                                                                                                                                                                                                 |
| --------------- | ---------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`    | `number`                           | omitted           | Controlled current page (1-based). Omit for uncontrolled mode.                                                                                                                                           |
| `defaultPage`   | `number`                           | `1`               | Initial page when `modelValue` is omitted. Later changes are ignored. Clamped to `[1, pageCount]`.                                                                                                       |
| `pageCount`     | `number`                           | required          | Total pages. Values below `1` are treated as `1`.                                                                                                                                                        |
| `siblingCount`  | `number`                           | `1`               | Pages shown on each side of the current page in the numeric range. Non-negative integers; a fraction is floored and a negative or non-finite value falls back to `1`.                                    |
| `boundaryCount` | `number`                           | `1`               | Pages always visible at the start and end of the numeric range. Same validation as `siblingCount`.                                                                                                       |
| `showEdges`     | `boolean`                          | `true`            | When `true`, render first and last controls in addition to previous and next.                                                                                                                            |
| `disabled`      | `boolean`                          | `false`           | Disables all pagination controls. Current page semantics remain visible.                                                                                                                                 |
| `messages`      | `Partial<GhostPaginationMessages>` | omitted           | Built-in names: `label`, `first`, `previous`, `next`, `last`, `page` and `ellipsis`, by the [messages convention](../standards/public-api.md#convention-messages). Each prop below wins over its member. |
| `ariaLabel`     | `string`                           | `'Pagination'`    | Accessible name for the root `navigation` landmark (`aria-label`). Written `aria-label="…"` in a template, like the native attribute.                                                                    |
| `getPageLabel`  | `(page: number) => string`         | omitted           | Optional formatter for numbered page accessible names. Default: `` `Page ${page}` ``. `aria-current` marks the current page.                                                                             |
| `getPageHref`   | `(page: number) => string`         | omitted           | Address of a page. Every control is then a link, by the rules of [page links](#pagination-links).                                                                                                        |
| `previousLabel` | `string`                           | `'Previous page'` | Accessible name for the previous control.                                                                                                                                                                |
| `nextLabel`     | `string`                           | `'Next page'`     | Accessible name for the next control.                                                                                                                                                                    |
| `firstLabel`    | `string`                           | `'First page'`    | Accessible name for the first control when `showEdges` is `true`.                                                                                                                                        |
| `lastLabel`     | `string`                           | `'Last page'`     | Accessible name for the last control when `showEdges` is `true`.                                                                                                                                         |
| `ellipsisLabel` | `string`                           | `'More pages'`    | Accessible name for each ellipsis marker (`role="img"` `span`; the glyph itself is `aria-hidden`).                                                                                                       |

Named ESM exports: `GhostPagination`, `useGhostPagination`,
`getPaginationRange`, and the types `GhostPaginationProps`,
`GhostPaginationExposed`, `GhostPaginationRangeEntry`,
`UseGhostPaginationOptions`, and `GhostPaginationRootProps`. The other
attribute-object types that `useGhostPagination` returns (list, control, and
ellipsis marker) and the deprecated `GhostPaginationItem` alias are not
exported from the package entry; they are inferred from the composable's
return type.
`getPaginationRange({ page, pageCount, siblingCount?, boundaryCount? })` is a
pure helper with unit tests; it is the only public ellipsis implementation.
It returns `GhostPaginationRangeEntry[]`: `{ type: 'page', page }` or
`{ type: 'ellipsis', placement }`.

**Range rule.** Every page is listed when `pageCount` is at most
`2 * siblingCount + 2 * boundaryCount + 3` (7 with the defaults). Above that,
the range is the boundary pages, the current page with its siblings, and one
ellipsis for each gap between them.

`useGhostPagination(options)` takes the same options as the props (each a
value, ref, or getter) plus `onChange(page)`, and returns `page`,
`pageCount`, `range`, `isDisabled`, `goToPage(page)`, and the attribute
objects the component binds: `rootProps`, `listProps`, `firstProps`,
`previousProps`, `nextProps`, `lastProps`, `pageButtonProps(page)`, and
`ellipsisMarkerProps`. `goToPage` clamps its target and does nothing while
disabled or when the target is the current page.

Native attributes and listeners fall through to the root `nav`, and a
consumer `class` is merged with `ghost-pagination`. The component
owns list structure, control labels, `aria-current`, and disabled states on
items it renders, and its own root attributes (`aria-label`, `data-part`,
`data-state`, `data-ghost-pagination`) win over a consumer value. The nav's
name is the one ARIA value declared as a prop (`ariaLabel`), so that it has a
default; no other `aria-*` attribute is redeclared.

Themed `@ghostvue/themes` `GhostPagination` wraps the unstyled component. Same
behavioral props; these exist only on the themed wrapper:

| Prop   | Type                   | Default | Contract                                                                               |
| ------ | ---------------------- | ------- | -------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'`  | Control sizing. The default omits `data-size` so CSS can treat a missing hook as `md`. |

The themed wrapper sets `data-size` on the inner root and wraps the instance in
a `<span class="ghost-themed-scope">` (`display: contents`). Consumer
attributes and `class` land on the inner `nav`, not on the wrapper. It
forwards `element`, `focus`, and `blur`, and passes every slot with its slot
props to the headless component.

### v-model contracts

`v-model` binds `modelValue` / `update:modelValue` with a **1-based** page
number. `useControllableState` is the write path:

- Omitted `modelValue` is uncontrolled. Local state starts at `defaultPage`
  clamped to `[1, pageCount]` and updates immediately on activation.
- A defined `modelValue` is controlled. Activation emits `update:modelValue`
  with the target page and does not write local state synchronously.
- After emit, if the parent has not updated the prop yet, getters still read
  the previous controlled value (stale prop until re-render). Do not
  synchronously rewrite DOM checked/pressed state in that window; defer any
  focus or scroll reconciliation with `nextTick` when needed.
- When `pageCount` shrinks below the current page, clamp the effective page to
  `pageCount` for rendering and disabled logic without emitting until the user
  activates a control (consumers may react to `pageCount` separately).

### Events, callbacks, slots, and exposed methods

- Emits `update:modelValue` with `[page: number]` on user-driven page changes.
  The payload is always within `[1, pageCount]`.
- Slots (headless component):
  - `first`, `previous`, `next`, `last` — optional content instead of the arrow
    glyph, see [icon slots](#pagination-icons).
  - `page` — `{ page: number, current: boolean }` — optional custom content for
    a numbered page button (default: decimal page number as text). The button
    keeps its `aria-label`.
  - `ellipsis` — `{ placement: 'start' | 'end' }` — optional custom ellipsis
    glyph (default: `…` with `aria-hidden` on the glyph). Slot content sits
    inside the `role="img"` marker, so it is not exposed to assistive
    technology separately. `placement` says whether the gap is before
    (`start`) or after (`end`) the current page, so a single gap after the
    current page (page 1 of 20) reports `end`. At most one gap falls on each
    side.

Exposed instance API:

- `element: HTMLElement | null` — root `nav`
- `focus(options?: FocusOptions): void` — focuses the current page control,
  or the first enabled control when no current page control renders. It does
  nothing while the component is `disabled`, because every control is then
  natively disabled.
- `blur(): void` — blurs the focused control inside the list, if any

## State model

Effective page is always clamped to `[1, pageCount]`. Edge controls become
visually inactive with `aria-disabled="true"` and `data-disabled` when their
action would not change the page, but they stay focusable. The current numbered
page uses `aria-current="page"` only (no `aria-disabled`). Native `disabled`
applies only when the whole component `disabled` prop is `true`.

### Loading, empty, disabled, read-only, and error states

No loading or error states. `pageCount === 1` still renders a valid control set
with navigation actions disabled as appropriate. There is no read-only mode
beyond `disabled`.

### Async behavior

None. The consumer applies `update:modelValue` and performs fetches externally.

## Consumer data

No consumer-owned collections. `pageCount` is a number, not derived data.

## Accessibility contract

### Semantics and relationships

- Root: native `nav` with `aria-label` from `ariaLabel`.
- List: `ul` / `li` structure (`data-part="list"` / `data-part="item"`) with
  explicit `role="list"` / `role="listitem"`.
- Controls: native `button type="button"`. First, previous, next, and last
  show `«`, `‹`, `›`, and `»` as visible text; their `aria-label` is the
  accessible name.
- Current page: `aria-current="page"` on the active numbered button (name does
  not repeat “current page” in `aria-label`).
- Ellipsis: `role="img"` and `aria-label` on the ellipsis `span`; the glyph is
  `aria-hidden="true"`.

APG reference: no dedicated pagination pattern; behavior follows the
[navigation landmark](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/)
and link-button conventions for paged collections.

### Keyboard interaction

Each control remains a normal tab stop (no roving tabindex). `Enter` / `Space`
activate the focused control (native button behavior). Inactive controls still
receive focus but ignore activation. Activating the current page emits
nothing. With the component `disabled`, every control is natively disabled
and leaves the tab order.

### Focus behavior

When the current page changes, focus stays on the activated control. The exposed
`focus()` method targets the current page button when present.

When a focused control loses focus because the component is `disabled`, it gets
focus back once the component is enabled again. When its button is removed, for
example because `pageCount` shrinks, focus moves to the current page button.
Neither happens if focus has moved elsewhere in the meantime.

### Assistive technology expectations

Control names convey destination (“Page 3”, “Next page”). The current page is
announced with `aria-current`. The component does not use a live region; result
counts and fetch status are consumer-owned.

## Rendering and customization

Stable styling hooks (ADR 0004):

- class `ghost-pagination` on `nav`; `data-ghost-pagination` on root; class
  `ghost-pagination__list` on the `ul`
- `data-part`: `root` (nav), `list`, `item`, `first`, `previous`, `next`,
  `last`, `page`, `ellipsis`
- `data-state="disabled"` on the root while `disabled` is `true`
- `data-disabled` on individual disabled controls (inactive edge controls,
  and every control while the component is `disabled`)

The unstyled component ships no CSS: without the theme the `ul` renders as a
plain list, and the consumer supplies the layout (for example `display: flex`
and `list-style: none` on `.ghost-pagination__list`). The horizontal layout
comes from the themed recipe.

## Environment behavior

### SSR and hydration

Markup is deterministic from props. IDs are not generated (`useGhostId` unused).

### Mobile and touch

Native buttons satisfy target sizing when themed. No custom gestures.

## Performance

`getPaginationRange` is O(pageCount) worst case but typically outputs a small
fixed number of items. No virtualization.

## Composition

Reuses `useControllableState`. Does not reuse `GhostButton`
in the headless tree (keeps pagination self-contained); themed styles mirror
button tokens.

## Test plan

- Unit tests for `getPaginationRange` (boundaries, ellipsis placement, small
  counts, invalid counts).
- Vue tests for clamping, controlled/uncontrolled updates, disabled edges,
  `aria-current`, emit timing, exposed members, and server rendering.
- Integration: themed wrapper `size`, `update:modelValue`, exposed root, and
  `page` / `ellipsis` slots with their slot props
  (`tests/integration/ghost-pagination-themed.test.ts`).
- Browser tests: focus retention, activation, axe on playground and examples.
  `ghost-pagination-keyboard.spec.ts` presses `Tab`, `Enter`, and `Space`,
  including on inactive edge controls; the manifest maps all three keys to it.
- Type: checked through `pnpm typecheck` and the typed examples. There is no
  dedicated consumer type fixture for pagination yet.

## Documentation plan

- API reference `docs/components/pagination.md`
- Examples: `pagination/basic`, `pagination/controlled`, `pagination/ellipsis`
- Playground section with unique group names and status text
- Roadmap status update

## Compatibility and release impact

New public API in `@ghostvue/vue` and `@ghostvue/themes`. Changeset: minor on both
packages.

## Open architectural questions

No open design question. Whether themed pagination should share `GhostButton`
visuals is deferred; the wrapper uses pagination-local CSS hooks aligned with
button tokens.

## Icons and page links amendment {#icons-and-links-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in [PR #1212](https://github.com/zprue743/ghostvue/pull/1212). Implemented for 0.9.0. Four slots, one opt-in prop and one guide recipe.

### Icon slots {#pagination-icons}

First, previous, next and last show `«`, `‹`, `›` and `»`, and nothing can replace them. An
app with its own icon set has to rebuild the component on `useGhostPagination` for that.

Four slots are added: `first`, `previous`, `next` and `last`. Each takes no slot props and
replaces only the glyph. The control keeps its element, its `aria-label` and its states, so
an icon needs `aria-hidden="true"` and no text. The label also wins over visible text, so
text in the slot must appear in the label (`previous-label="Previous page"` for "Previous").
The default glyphs mirror in right-to-left text. An app's own icons are the app's to flip.

### Page links {#pagination-links}

Pages of a public list are places: people open one in a new tab, share it, and expect Back to
work. The component renders buttons only, and a button cannot do any of that.

| Prop          | Type                       | Default | Contract                                                                                  |
| ------------- | -------------------------- | ------- | ----------------------------------------------------------------------------------------- |
| `getPageHref` | `(page: number) => string` | omitted | Address of a page. When set, every control is a link instead of a button (details below). |

```vue
<GhostPagination
  :model-value="Number(route.query.page ?? 1)"
  :page-count="12"
  :get-page-href="(page) => `/reports?page=${page}`"
/>
```

- **The address is the state.** Page links emit no `update:modelValue`: following one
  navigates, and the app derives `modelValue` from the address. Bind `:model-value`, not
  `v-model`. With `defaultPage` alone the mark stays where it started until the page loads
  again.
- **Routers.** Links use `resolveLink` of the nearest
  [config provider](/specs/config-provider#links), so an app that set it gets client-side
  navigation. Without one they are native anchors. If the resolver returns
  `target="_blank"`, `rel` is made safe as in `GhostLink`, but there is no new-tab hint. Return a full path such as
  `/reports?page=2`. A resolver that only knows paths starting with `/` leaves `?page=2` to
  the browser, which reloads the page.
- **Native link behavior is untouched.** The component adds no click handler to a link, so
  modified clicks, the middle button and the context menu work.
- **Only the current page has `aria-current`.** The component sets or clears it on every
  link itself, the first, previous, next and last links included. This matters with Vue Router: its link compares the path without the
  query, and marks all of `?page=1`, `?page=2` and `?page=3` as the current page. This was
  reproduced with the version the repository uses.
- **No destination, no address.** First and previous on page 1, and next and last on the last
  page, are anchors without `href`, with `role="link"`, `aria-disabled="true"` and
  `tabindex="0"`. They stay focusable, as the buttons do. While the component is `disabled`
  every control is like that with `tabindex="-1"`.
- **Focus** follows [today's rules](#focus-behavior). If a control's element is replaced while
  it has focus, for example when a router link becomes a plain anchor on page 1, focus moves
  to the current page link.
- `getPageHref` is called only for pages the component shows or that a control leads to, with
  a page from 1 to `pageCount`. Keep it free of side effects.
- `data-part`, `data-disabled` and the look are those of the buttons. Theme rules that select
  `button` are widened to the links. App styles that select `button` are the app's to widen.
- `useGhostPagination` does not change. Custom markup renders its own links from `range`.

### Page size, range text and jump field {#pagination-page-size}

The guide gets one example with a `GhostSelect` for the page size (its string value is turned
into a number), the text "41–60 of 128" ("No results" for none),
and a `GhostNumberInput` that jumps to a page. It uses one rule: `pageCount` is a computed
over the total and the size, and changing the size sets the page that holds the first row the
user was looking at.

```ts
const pageCount = computed(() =>
  Math.max(1, Math.ceil(total.value / size.value)),
)
function setSize(next: number): void {
  const firstRow = (page.value - 1) * size.value
  size.value = next
  page.value = Math.floor(firstRow / next) + 1
}
```

When `total` shrinks, the component shows the last page but does not emit, so the app clamps
its own `page` in the same place it sets `total`.

### Not now {#pagination-not-now}

| Request                             | Why not, and what to use                                                                                                                            |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `total` and `pageSize` props        | They save one `Math.ceil` and would be a second way to state `pageCount`.                                                                           |
| Page size and jump parts            | They are a select and a number input with a label. The example shows the two rules that are easy to miss.                                           |
| `defaultValue` beside `defaultPage` | The [shared conventions](../standards/public-api.md#convention-models) keep `defaultPage` as an exception. An alias would give one state two props. |

### Tests {#icons-and-links-tests}

| Must hold                                         | Broken if                                                          | Evidence                                                                        |
| ------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| An icon slot changes only the glyph               | The name or `data-part` changes, or a themed slot is not forwarded | Vue test in both packages; axe                                                  |
| Without `getPageHref` the markup is the same      | Any difference in the rendered HTML                                | Existing tests, unchanged                                                       |
| A link goes to its page, and Back returns         | The marked page and the address differ                             | Browser test with Vue Router through `resolveLink`, and one with native anchors |
| One link is marked current                        | A router link marks every page                                     | The same test, counting `aria-current`                                          |
| Modified clicks reach the browser                 | A Ctrl or Command click changes this page                          | Browser test                                                                    |
| Edges have no address and keep focus              | Page 0 is linked, or focus is lost when Previous reaches page 1    | Browser test in all three engines, with and without a resolver                  |
| Page links emit nothing                           | One click navigates twice                                          | Vue test                                                                        |
| A size change keeps the first visible row in view | The last page of 128 rows at size 10 shows nothing at size 50      | Browser test of the example, and a shrinking total                              |

### Compatibility and size {#icons-and-links-compatibility}

A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. Nothing changes for an app that
uses neither. Estimates: 80 B gzip for the slots, 250 B for links including the shared
resolver code, and 40 B of theme CSS.

## Quieter pages and one phone row (approved) {#quiet-pages-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457). Implemented in
> [PR #PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM).
> Where the text above differs, this section replaces it.

Today each page is a filled box, so the current page has eight competitors. The arrows are small text characters,
and at 375px nine buttons wrap onto two rows. This changes the themed recipe. The headless
part, its slots and its names stay as they are.

- **Pages.** A page has no fill and no border until hover or press. The current page keeps its
  fill. The size of the target does not change.
- **Arrows.** First, previous, next and last show a mark painted in CSS, as
  [ADR 0013](../adr/0013-icon-strategy.md) describes: sized by `--ghost-action-icon-size`, colored by
  `currentColor`, turned around in RTL. Content in an [icon slot](#pagination-icons) replaces the
  mark. The headless part still renders `«`, `‹`, `›` and `»`.
- **Narrow container.** When the row does not fit, five controls stay: first, previous, the current
  page, next and last. With `showEdges` off there is no first and last control, so the
  numbers of the first and the last page stay instead. The other pages and the ellipses
  are hidden with `display: none`, also for screen readers.
- The width of the component's container decides, not the width of the window. Five controls that still don't fit, for example
  with page numbers of six digits, wrap as today.

| Must hold                                                                                      | Would break it                        | Evidence                                                 |
| ---------------------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------- |
| The themed examples show one row at 320px and 375px, and each target is at least 44px on touch | The last button drops to a second row | Browser test of the boxes, with a coarse pointer         |
| A hidden page has no Tab stop and is not in the accessibility tree                             | Tab lands on a page one cannot see    | Browser test of the Tab order and the accessibility tree |
| Focus is not lost when the container gets narrow while a page that will be hidden has focus    | Focus falls back to the document      | Browser test that resizes the container                  |
| Beside other content in a flex row the component does not shrink to nothing                    | A data table footer shows no pages    | Browser test on the table examples with a footer         |
| Content in a slot replaces the mark                                                            | An app's icon stands beside our arrow | Browser test on an example with the four slots           |
| The current page has 3:1 against its neighbors, and marks show in forced colors                | A pale current page                   | `pnpm contrast`, screenshots                             |

**Compatibility.** Minor for `@ghostvue/themes`. Apps see a different look, and fewer pages in a narrow container.

**Alternative:** let the row scroll sideways. Then the next and last buttons start outside the view.
