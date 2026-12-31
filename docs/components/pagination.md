# GhostPagination

`GhostPagination` navigates a bounded page sequence for tables and lists. Import
it from `@ghostvue/themes` for the default control styling; the page logic and
semantics come from the headless component in `@ghostvue/vue`. Fetching,
totals, and URL sync stay outside the component. To style the controls
yourself, see [Advanced: headless composition](#advanced-headless-composition).

## Page through records {#themed-use}

<GhostExample id="pagination/themed" />

The pager sits in the card footer, below the rows it controls. `v-model` binds
a **1-based** page index, and the example slices five invoices for that page,
so choosing **Page 4** shows invoices 16–20. A polite status reads the new
range once, and focus stays on the button that was pressed, so keyboard users
can keep paging with `Enter` or `Space`. Each invoice number is a
[row header](./table.md#row-headers), and the table sits in a named scroll
region so the narrowest phones scroll the rows instead of the page.

In a real app, fetch one page at a time and pass `pageCount` from the
response's total. When `modelValue` is omitted, the component is uncontrolled
and starts at `defaultPage` (default `1`).

<!-- @generated docs-api:themes/ghost-pagination begin -->

<!-- Source: packages/themes/manifests/ghost-pagination.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostPagination` API, which it forwards:

| Prop   | Type                   | Default | Description                              |
| ------ | ---------------------- | ------- | ---------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Control sizing. Default omits data-size. |

<!-- @generated docs-api:themes/ghost-pagination end -->

## Controlled state

<GhostExample id="pagination/controlled" />

Here the parent owns both the page and `pageCount`. Changing **Events per
page** changes the page count, so the example moves to the page that holds the
first event that was on screen. That page is always within the new bounds.
Passing `:model-value` with `@update:model-value` instead of `v-model` lets
the parent decide whether to apply each change.

## Page size, range text and jump field {#page-size}

<GhostExample id="pagination/page-size" />

The pager has no page size of its own. `pageCount` is a computed over the total
and the size, and two rules keep the page on rows that exist:

- **Changing the size** goes to the page that holds the first visible row.
  Page 26 of 128 rows at 5 per page becomes page 3 at 50 per page.
- **When the total shrinks**, the pager shows the last page but does not emit.
  Clamp your own `page` where you set the total.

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

A `GhostSelect` holds a string, so turn its value into a number first.

## Page links {#page-links}

Set `getPageHref` when a page is a place that people open in a new tab, share,
or go back to. Every control is then a link instead of a button:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { GhostPagination } from '@ghostvue/themes'

const route = useRoute()
const page = computed(() => Number(route.query.page ?? 1))
</script>

<template>
  <GhostPagination
    :model-value="page"
    :page-count="12"
    :get-page-href="(target) => `/reports?page=${target}`"
  />
</template>
```

- The address is the state. Links emit no `update:modelValue`, so bind
  `:model-value` to the page in the address, not `v-model`.
- Links go through your router when a
  [`GhostConfigProvider`](./config-provider.md#links) sets `resolveLink`.
  Without one they are native anchors and load a new document. Return a full
  path such as `/reports?page=2`: a resolver that only knows paths starting with
  `/` leaves `?page=2` to the browser.
- Only the current page has `aria-current`, also with Vue Router, which marks a
  link by its path and would mark every `?page=n`.
- A control without a destination, such as **Previous page** on page 1, has no
  address but stays focusable.
- If your own CSS selects `button` inside the pager, add `a`.

For your own markup, `useGhostPagination` returns the `range` to render links
from.

## Icons {#icons}

The themed pager draws its arrows in CSS, in the color of the text and the size
of `--ghost-action-icon-size`. The headless one renders `«`, `‹`, `›` and `»`. The
`first`, `previous`, `next` and `last` slots replace either. The control keeps
its accessible name, so hide the icon:

```vue
<GhostPagination v-model="page" :page-count="12">
  <template #previous><ChevronLeft aria-hidden="true" /></template>
  <template #next><ChevronRight aria-hidden="true" /></template>
</GhostPagination>
```

If a slot holds text, the name must contain it: write
`previous-label="Previous page"` for "Previous". The default arrows mirror in
right-to-left text. Flip your own icons yourself.

## Narrow containers {#narrow-containers}

When the row of the themed pager does not fit its container, five controls stay:
first, previous, the current page, next and last. The other pages and the
ellipses are hidden, also from the keyboard and from screen readers, and come
back when there is room. With `show-edges="false"` the numbers of the first and
the last page stay instead. A page that has focus stays until focus moves on.

The width of the container counts, not the width of the window, so a pager in a
narrow card makes room on a wide screen too. Five controls that still don't fit
wrap onto a second row.

## Ellipsis

<GhostExample id="pagination/ellipsis" />

`getPaginationRange` (exported from `@ghostvue/vue`) builds the numbered range
and ellipsis markers from `siblingCount` and `boundaryCount` (both default `1`).
With 40 pages, the pager keeps the first and last page and one page on each
side of the current page. Ellipses mark the hidden runs and are not buttons;
use **Previous page** and **Next page**, or a visible number, to move.

## API

<!-- @generated docs-api:vue/ghost-pagination begin -->

<!-- Source: packages/vue/manifests/ghost-pagination.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop            | Type                               | Default  | Description                                                                                                                                                                                                 |
| --------------- | ---------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ariaLabel`     | `string`                           | —        | `aria-label` on the `nav` root. Wins over `messages.label`. Falls back to 'Pagination'.                                                                                                                     |
| `boundaryCount` | `number`                           | `1`      | Pages pinned at each end.                                                                                                                                                                                   |
| `defaultPage`   | `number`                           | `1`      | Initial page when uncontrolled.                                                                                                                                                                             |
| `disabled`      | `boolean`                          | `false`  | Disable every control.                                                                                                                                                                                      |
| `ellipsisLabel` | `string`                           | —        | Accessible name of each ellipsis marker (`role="img"`); the visible glyph is `aria-hidden`. Wins over `messages.ellipsis`. Falls back to 'More pages'.                                                      |
| `firstLabel`    | `string`                           | —        | Accessible name of the first-page control when `showEdges` is `true`. Wins over `messages.first`. Falls back to 'First page'.                                                                               |
| `getPageHref`   | `((page: number) => string)`       | —        | Address of a page. When set, every control is a link instead of a button and emits nothing: bind `modelValue` to the page in the address. Links use the `resolveLink` of the nearest `GhostConfigProvider`. |
| `getPageLabel`  | `((page: number) => string)`       | —        | Formats the accessible name of a numbered page control; the current page is marked with `aria-current`, not in the name. Wins over `messages.page`. Falls back to `Page ${page}`.                           |
| `lastLabel`     | `string`                           | —        | Accessible name of the last-page control when `showEdges` is `true`. Wins over `messages.last`. Falls back to 'Last page'.                                                                                  |
| `messages`      | `Partial<GhostPaginationMessages>` | —        | Built-in names. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults.                                                                                                |
| `modelValue`    | `number`                           | —        | Controlled current page (1-based).                                                                                                                                                                          |
| `nextLabel`     | `string`                           | —        | Accessible name of the next-page control. Wins over `messages.next`. Falls back to 'Next page'.                                                                                                             |
| `pageCount`     | `number`                           | Required | Total pages (`≥ 1`).                                                                                                                                                                                        |
| `previousLabel` | `string`                           | —        | Accessible name of the previous-page control. Wins over `messages.previous`. Falls back to 'Previous page'.                                                                                                 |
| `showEdges`     | `boolean`                          | `true`   | Render first and last controls.                                                                                                                                                                             |
| `siblingCount`  | `number`                           | `1`      | Pages beside the current page.                                                                                                                                                                              |

| Slot       | Slot props                         | Description                                                                                                                    |
| ---------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `ellipsis` | `placement: 'end' \| 'start'`      | Visible glyph inside each ellipsis marker; defaults to an `aria-hidden` `…`.                                                   |
| `first`    | —                                  | Glyph of the first page control; defaults to `«`. The control keeps its `aria-label`, so give an icon `aria-hidden="true"`.    |
| `last`     | —                                  | Glyph of the last page control; defaults to `»`. The control keeps its `aria-label`, so give an icon `aria-hidden="true"`.     |
| `next`     | —                                  | Glyph of the next page control; defaults to `›`. The control keeps its `aria-label`, so give an icon `aria-hidden="true"`.     |
| `page`     | `current: boolean`, `page: number` | Visible content of a numbered page control; defaults to the page number. The control keeps its `aria-label`.                   |
| `previous` | —                                  | Glyph of the previous page control; defaults to `‹`. The control keeps its `aria-label`, so give an icon `aria-hidden="true"`. |

<!-- @generated docs-api:vue/ghost-pagination end -->

Native attributes fall through to the `nav`. Template refs expose `element`,
`focus()`, and `blur()`. Optional slots: `page`,
`ellipsis`, `first`, `previous`, `next` and `last`.

## Keyboard and focus

Each control stays in the native tab order (no roving tabindex). `Enter` /
`Space` activate the focused button. Inactive edge controls use
`aria-disabled="true"` so focus is not lost when a control becomes inactive.
With [page links](#page-links), `Enter` follows the focused link.
The current page is marked with `aria-current="page"` only. Native `disabled` is
reserved for the whole component.

Setting `disabled` while a page loads takes focus from the control that was just
used; it gets focus back when you enable the pagination again. If the focused
page goes away because `pageCount` shrinks, focus moves to the current page. The
same happens when a router link you just used has nowhere left to go.

## Advanced: headless composition {#advanced-headless-composition}

The headless component from `@ghostvue/vue` renders the same `<nav>` and
controls with no styles. Use it with your own control CSS, or reach for
`useGhostPagination` to bind the contract to markup you already render.

### Headless pager {#basic-use}

<GhostExample id="pagination/basic" />

The root is a `<nav>` landmark. Numbered controls expose `aria-current="page"`
on the active page. Edge controls use visible glyphs with accessible names.
Change or translate the names with `messages`, for one pager or for a whole app
through [`GhostConfigProvider`](./config-provider.md#messages):

```vue
<GhostPagination
  v-model="page"
  :page-count="12"
  :messages="{ previous: 'Newer orders', next: 'Older orders' }"
/>
```

### Styling hooks

<!-- @generated docs-api:styling/ghost-pagination begin -->

<!-- Source: styling in packages/vue/manifests/ghost-pagination.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component         | Hook                       | Description                                                                                                                                                                                    |
| ----------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostPagination` | `data-part="root"`         | Navigation landmark.                                                                                                                                                                           |
| `GhostPagination` | `data-part="list"`         | Horizontal list of page controls.                                                                                                                                                              |
| `GhostPagination` | `data-part="item"`         | List item wrapping a control or ellipsis.                                                                                                                                                      |
| `GhostPagination` | `data-part="first"`        | First page control.                                                                                                                                                                            |
| `GhostPagination` | `data-part="previous"`     | Previous page control.                                                                                                                                                                         |
| `GhostPagination` | `data-part="next"`         | Next page control.                                                                                                                                                                             |
| `GhostPagination` | `data-part="last"`         | Last page control.                                                                                                                                                                             |
| `GhostPagination` | `data-part="page"`         | Numbered page control.                                                                                                                                                                         |
| `GhostPagination` | `data-part="ellipsis"`     | Non-interactive ellipsis affordance.                                                                                                                                                           |
| `GhostPagination` | `data-state="disabled"`    | Root while every control is disabled.                                                                                                                                                          |
| `GhostPagination` | `data-disabled` (presence) | Present on a first, previous, next, last, or page control while it cannot be activated, either because the whole pagination is disabled or because the control points at the current boundary. |

The components on this page also set `[aria-current]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-pagination end -->

## See also

- [`GhostTable`](./table.md) — the themed table the lead example pages through.
- [`GhostDataTable`](./data-table.md) — sorting, selection, and paging built in.
- [`GhostButton`](./button.md) — shared action semantics for custom layouts.
- [Specification](/specs/pagination)
