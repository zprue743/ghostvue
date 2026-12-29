# GhostDataTableViewport

`GhostDataTableViewport` adds row virtualization to
[GhostDataTable](/components/data-table). It becomes the table's scroll
container and mounts only the rows near the visible area, so a list of 10,000
rows stays responsive. Import it from the same package as
your table; it is the same component in both. If you use
`GhostDataTablePreset`, set its [`virtualization` prop](#preset) instead of
placing a viewport yourself.

## Scroll a ledger {#scroll-a-ledger}

<GhostExample id="data-table/virtual-ledger" />

Scroll, sort, or search the 10,000 entries. The line above the table shows
which rows are in view. **Select all matching entries** selects every row
without mounting them.

## When to turn it on {#when-to-use}

Keep [pagination](/components/data-table#pagination), the default, unless
people need one continuous list. Screen reader users who read a table row by
row are better served by pages, because only mounted rows can be read that way
(see [Screen readers](#screen-readers)).

- **Use it** for an audit log, a ledger, or a server page of hundreds or
  thousands of rows that people scroll and scan.
- **Skip it** when the rows fit on a page or two. The size rules below cost
  more than they save.

For one list of local rows, also set `:enable-pagination="false"` on the root.
With pagination on, or with server pages, the viewport covers the current page
only. It never fetches rows.

## Set it up {#set-up}

Wrap only the table, and give the viewport a bounded height.

```vue
<GhostDataTable
  :data="ledger"
  :columns="columns"
  :get-row-id="(row) => row.id"
  :enable-pagination="false"
  aria-label="Ledger entries"
>
  <GhostDataTableViewport :row-height="40" style="block-size: 32rem">
    <GhostDataTableTable :columns="columns" />
  </GhostDataTableViewport>
</GhostDataTable>
```

- **Bounded height.** Set a `block-size` or `max-block-size`, or use a bounded
  flex or grid track. Otherwise the viewport grows to fit and mounts every row.
- **Row height.** By default every data row must be exactly `row-height` CSS
  pixels. Set that height in your CSS and keep cell text on one line.
- **Wrapping rows.** Set `row-height-mode="measured"` when text can wrap.
  `row-height` is then an estimate until each row is measured.
- **Table CSS.** Use `table-layout: fixed` with
  `border-collapse: collapse`, so columns keep their widths and rows have no
  gaps between them.
- **Sticky header.** Give the viewport a `scroll-padding-block-start` equal to
  the header's height, so a focused row never hides under it.
- **Keep the rest outside.** Search fields, toolbars, summaries, live regions,
  and pagers go next to the viewport, not in it.

The DataTable guide covers
[manual `GhostTable` compositions](/components/data-table#large-data-sets) and
[layouts without the root](/components/data-table#large-data-sets-standalone).

## Virtualize the preset {#preset}

<GhostExample id="data-table/virtual-preset-invoices" />

Scroll down, open an invoice, then choose **Back to invoices**. The list
returns to the same position with focus on the invoice you opened.

`GhostDataTablePreset` takes the viewport's settings through its
`virtualization` prop and wraps only its table. The search field, toolbar, and
footer stay outside the scroll region.

```vue
<GhostDataTablePreset
  ref="preset"
  :columns="columns"
  :virtualization="{
    rowHeight: 40,
    viewportAttrs: { class: 'invoice-viewport' },
  }"
/>
```

The preset from `@ghostvue/themes` takes the same prop and includes the table CSS
from [Set it up](#set-up), the sticky header offset too. See
[With a theme](/components/data-table#large-data-sets-preset-themed).

`viewportAttrs` accepts `class` and `style` only. Use it for the bounded
height. The preset counts its own [total row](/components/data-table#total-row), so it has no
`footerRowCount` setting. It has no `labelledby` either; name the
region with `label`, or let it use the root's `aria-label`.

## Scroll from code {#scroll-from-code}

A ref on the viewport exposes these members:

| Member                             | Purpose                                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `scrollToRow(rowId, options?)`     | Mounts a row and scrolls it into view. Returns `false` when the row is not in the current set.                      |
| `scrollToOffset(offset, options?)` | Scrolls to an offset in pixels.                                                                                     |
| `getScrollOffset()`                | Returns the current offset in pixels.                                                                               |
| `invalidateTabbableCache(rowIds?)` | Forgets which rows had no controls. Call it when a row gains or loses one without a data, column, or expand change. |
| `range`                            | The mounted window, as a reactive value.                                                                            |
| `element`                          | The scroll element after mount.                                                                                     |

A ref on the preset exposes the first four. Without `virtualization` the
preset has no scroll container, so `getScrollOffset()` returns `0`,
`scrollToRow()` returns `false`, and the other two do nothing.

To restore a position, save the offset when rows have a fixed height. With
measured rows, save a row id and call `scrollToRow` instead, because the
heights are not known yet after a remount.

A new sort, filter, or page returns to the first row. Refreshed data for the
same query, expansion, and selection keep the position. None of these moves
focus out of a control that is still there.

## Keyboard {#keyboard}

The table keeps native `Tab` order rather than grid-style arrow keys.

| Key                                                         | Behavior                                                                                                                                                    |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tab`                                                       | Reaches the viewport first, then every control in display order. When the next control is in an unmounted row, the viewport mounts that row and focuses it. |
| `Shift+Tab`                                                 | The same in reverse. From the control after the table, it goes to the last control in the table.                                                            |
| `ArrowUp`, `ArrowDown`, `PageUp`, `PageDown`, `Home`, `End` | Scroll the focused viewport natively. `End` reaches the last row.                                                                                           |

A focused row stays mounted while it scrolls out of view. If a filter or a new
page removes it, focus moves to the viewport.

When only some rows have controls, pass `row-has-tabbable`, a cheap function
that says whether a row has one. Without it, `Tab` mounts rows to look for the
next control and checks up to `tab-search-limit` (200) empty rows per press. A
longer run takes another press. Do not use a positive `tabindex` inside the
viewport.

## Screen readers {#screen-readers}

- **Region.** The viewport is a focusable `role="region"`. It takes its name
  from `labelledby`, then `label`, then the table's own name.
- **Positions.** The table reports its full size with `aria-rowcount`, and each
  mounted row reports its place with `aria-rowindex`. Screen readers that
  support them announce, for example, "row 1,042 of 10,001". The count
  includes the header, open detail rows, and footer rows. Set
  `footer-row-count` when you render a `<tfoot>`, or `GhostDataTableTable` with a
  [total row](/components/data-table#total-row).
- **Browse mode reaches mounted rows only.** It leaves the table after the last
  mounted row. Offer search and filters, and show a row-range summary outside
  the viewport, as the first example does.
- **Scrolling is silent.** The viewport makes no live announcements.

## Limits {#limits}

- The browser's find in page and printing cover mounted rows only.
- Rows are virtualized, columns are not. Vertical writing modes are not
  supported.
- Use one scroll container. Leave `containHorizontal` off on a `GhostTable`
  inside the viewport.
- The server and the first client render show `initial-row-count` rows (20),
  because the viewport has no size yet.
- The themed `GhostDataTable` does not offer virtualization yet.

## API

### `GhostDataTableViewport`

<!-- @generated docs-api:vue/ghost-data-table-viewport begin -->

<!-- Source: packages/vue/manifests/ghost-data-table-viewport.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                                             | Default   | Description                                                                                                                                                                                                                                                                         |
| ----------------- | ------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `footerRowCount`  | `number`                                         | `0`       | Number of `<tr>` rows rendered in `<tfoot>`, for `aria-rowcount` and the footer rows' `aria-rowindex`. Must be known before mount (SSR).                                                                                                                                            |
| `initialRowCount` | `number`                                         | `20`      | Rows rendered before the viewport is measured: on the server and in the first client render (minimum 1).                                                                                                                                                                            |
| `label`           | `string`                                         | —         | Accessible name of the scroll region. Defaults to the table's name.                                                                                                                                                                                                                 |
| `labelledby`      | `string`                                         | —         | Id of a visible label for the scroll region; wins over `label`.                                                                                                                                                                                                                     |
| `overscan`        | `number`                                         | `5`       | Extra data rows mounted on each side of the visible rows (minimum 1).                                                                                                                                                                                                               |
| `rowHasTabbable`  | `((row: DataTableSlotRow<TData>) => boolean)`    | —         | Whether a row group (data row plus open detail row) renders a control with an effective `tabindex` of `0` now. Called at search time for unmounted rows during Tab traversal; must be pure and cheap. Return `true` when unsure. Without it, unmounted rows are probed by mounting. |
| `rowHeight`       | `number`                                         | Required  | Data-row block size in CSS pixels: exact in `'fixed'` mode, the estimate for unmeasured rows in `'measured'` mode. Values below 1 become 1.                                                                                                                                         |
| `rowHeightMode`   | `DataTableRowHeightMode` `'fixed' \| 'measured'` | `"fixed"` | `'fixed'`: every data row is exactly `rowHeight` (consumer CSS makes it true). `'measured'`: rows are measured after mount and cached by row id. Detail rows are always measured.                                                                                                   |
| `tabSearchLimit`  | `number`                                         | `200`     | Most empty rows one Tab press may inspect by probing (minimum 1).                                                                                                                                                                                                                   |

| Slot      | Slot props                                                                                                                                                                                                                                                                                                                                           | Description                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `default` | `getFooterRowProps: (k: number) => DataTableFooterRowProps`, `getRowProps: (rowId: DataTableRowId) => DataTableRowProps`, `headerRowProps: DataTableHeaderRowProps`, `isVirtualized: true`, `tableRootProps: DataTableTableRootProps`, `virtualItems: DataTableVirtualItem<TData, DataTableSlotRow<TData>>[]`, `virtualRange: DataTableVirtualRange` | The table. Toolbars, search fields, live regions, and pagers go outside. |

<!-- @generated docs-api:vue/ghost-data-table-viewport end -->

The [DataTable API](/components/data-table#api) covers the root, the preset,
and the table renderer.

## Specification

See the [virtualization specification](/specs/data-table-virtualization) for
the full contract.
