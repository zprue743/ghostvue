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

| Prop            | Type                         | Default           | Description                                                                                                                                          |
| --------------- | ---------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ariaLabel`     | `string`                     | `"Pagination"`    | `aria-label` on the `nav` root.                                                                                                                      |
| `boundaryCount` | `number`                     | `1`               | Pages pinned at each end.                                                                                                                            |
| `defaultPage`   | `number`                     | `1`               | Initial page when uncontrolled.                                                                                                                      |
| `disabled`      | `boolean`                    | `false`           | Disable every control.                                                                                                                               |
| `ellipsisLabel` | `string`                     | `"More pages"`    | Accessible name of each ellipsis marker (`role="img"`); the visible glyph is `aria-hidden`.                                                          |
| `firstLabel`    | `string`                     | `"First page"`    | Accessible name of the first-page control when `showEdges` is `true`.                                                                                |
| `getPageLabel`  | `((page: number) => string)` | —                 | Formats the accessible name of a numbered page control. Defaults to `Page ${page}`; the current page is marked with `aria-current`, not in the name. |
| `lastLabel`     | `string`                     | `"Last page"`     | Accessible name of the last-page control when `showEdges` is `true`.                                                                                 |
| `modelValue`    | `number`                     | —                 | Controlled current page (1-based).                                                                                                                   |
| `nextLabel`     | `string`                     | `"Next page"`     | Accessible name of the next-page control.                                                                                                            |
| `pageCount`     | `number`                     | Required          | Total pages (`≥ 1`).                                                                                                                                 |
| `previousLabel` | `string`                     | `"Previous page"` | Accessible name of the previous-page control.                                                                                                        |
| `showEdges`     | `boolean`                    | `true`            | Render first and last controls.                                                                                                                      |
| `siblingCount`  | `number`                     | `1`               | Pages beside the current page.                                                                                                                       |

| Slot       | Slot props                         | Description                                                                                                |
| ---------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `ellipsis` | `placement: 'end' \| 'start'`      | Visible glyph inside each ellipsis marker; defaults to an `aria-hidden` `…`.                               |
| `page`     | `current: boolean`, `page: number` | Visible content of a numbered page button; defaults to the page number. The button keeps its `aria-label`. |

<!-- @generated docs-api:vue/ghost-pagination end -->

Native attributes fall through to the `nav`. Template refs expose `element`,
`focus()`, and `blur()`. Optional slots: `page` and `ellipsis`.

## Keyboard and focus

Each control stays in the native tab order (no roving tabindex). `Enter` /
`Space` activate the focused button. Inactive edge controls use
`aria-disabled="true"` so focus is not lost when a control becomes inactive.
The current page is marked with `aria-current="page"` only. Native `disabled` is
reserved for the whole component.

Setting `disabled` while a page loads takes focus from the control that was just
used; it gets focus back when you enable the pagination again. If the focused
page goes away because `pageCount` shrinks, focus moves to the current page.

## Advanced: headless composition {#advanced-headless-composition}

The headless component from `@ghostvue/vue` renders the same `<nav>` and
buttons with no styles. Use it with your own control CSS, or reach for
`useGhostPagination` to bind the contract to markup you already render.

### Headless pager {#basic-use}

<GhostExample id="pagination/basic" />

The root is a `<nav>` landmark. Numbered controls expose `aria-current="page"`
on the active page. Edge controls use visible glyphs with configurable accessible
names (`firstLabel`, `previousLabel`, `nextLabel`, `lastLabel`).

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
