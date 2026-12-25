# GhostTable

`GhostTable` composes native `<table>` markup for static data. Import
`GhostTable` from `@ghostvue/themes` for cell padding, row rules, header
styling, and a focus ring on its scroll region; the section and cell parts come
from `@ghostvue/vue` and stay unstyled imports. To style the table yourself, see
[Advanced: headless composition](#advanced-headless-composition).

<GhostExample id="table/team-directory" />

The team directory wraps themed `GhostTable` in a [`GhostCard`](./card.md).
Each member's name is a row header (`scope="row"`), so screen readers announce
it with every cell in the row. Status uses [`GhostBadge`](./badge.md) and row
actions use a [`GhostDropdownMenu`](./dropdown-menu.md) whose icon-only trigger
is named per member. Search filters local data; when nothing matches, a
[`GhostEmptyState`](./empty-state.md) spans the body and offers to clear the
search. Refresh marks the table `aria-busy` and swaps rows for
[`GhostSkeleton`](./skeleton.md) placeholders, and a polite status announces
the result once.

The table uses `contain-horizontal` with `scroll-label="Team members"`. The
example gives the table a `30rem` minimum width through its own class, so on a
phone the columns keep their alignment and the named region scrolls instead of
squeezing the cells. The example styles only its own content (the member
name block and the end-aligned actions column); the recipe supplies cell
padding, row rules, column header styling, and a token focus ring on the region.

## Row headers

<GhostExample id="table/row-headers" />

Put the value that identifies each record in a `GhostTableHeaderCell` with
`scope="row"`. Screen readers then announce "Search" with that row's status
and uptime, rather than a bare "Degraded". The recipe keeps row headers at body
text size and semibold, so they read as the first cell of the record rather
than as part of the column header band.

The recipe centres every cell on its row, so plain text lines up with a badge,
a button, or an avatar in the next cell. That suits rows of single-line
values. These rows wrap, so the example sets `vertical-align: baseline` on
its body cells: the service name and uptime then sit on the first line of the
status cell. Use the same override, or `top`, in any table of wrapping prose.

The notes wrap, so each row is several lines tall on a phone. The example sets
the cell padding to `--ghost-space-inset-xs`, one step down the spacing scale,
so those rows stay compact and the three columns fit a 320px screen. Every
other recipe value is unchanged. To make every themed control and table in a
subtree compact, set `data-ghost-density="compact"` instead; see
[density](../themes/density.md#spacing).

## Horizontal containment

<GhostExample id="table/contain-horizontal" />

The `<table>` itself never scrolls. A table that cannot fit its container
widens the page unless you opt in with `contain-horizontal`. That wraps the
table in a scroll container with `role="region"` and `tabindex="0"`, so
keyboard users can focus it and pan with the arrow keys. The page itself never
scrolls sideways.

Use `contain-horizontal` when cells should not wrap: routes, identifiers, or
columns that must stay aligned at every width. Prefer wrapping, or fewer
columns, for prose. The row headers example above fits a phone without a
region.

The region needs a name:

- **With a visible caption**, omit `scroll-label`. The region uses
  `aria-labelledby` on the caption, as in this example.
- **Without a caption**, for example when a card heading already titles the
  table, set `scroll-label`. The team directory uses
  `scroll-label="Team members"`.

The themed region also contains visually hidden cell text, such as a
`GhostVisuallyHidden` "Actions" header. Without `@ghostvue/themes`, style the
region yourself. Set `position` as well as `overflow`, because hidden text is
absolutely positioned and otherwise widens the page:

```css
.ghost-table-scroll-container {
  overflow-x: auto;
  position: relative;
}
```

## Summary table with totals {#themed-use}

<GhostExample id="table/themed" />

Column headers use smaller, muted text and a stronger divider than body rows.
Row headers in the body and the `GhostTableFoot` total keep the body text
size. Numeric columns in this sample align on the end edge with tabular
figures, through a class on those cells. With `containHorizontal`, the scroll
region shows the token focus ring, drawn inside its edge so a clipping
ancestor cannot cut it off.

## API

### `GhostTable`

<!-- @generated docs-api:vue/ghost-table begin -->

<!-- Source: packages/vue/manifests/ghost-table.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                | Type      | Default | Description                                                                                                                                                 |
| ------------------- | --------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `containHorizontal` | `boolean` | `false` | When true, wraps the table in a scroll container for explicit horizontal overflow. The table itself never receives implicit overflow.                       |
| `scrollLabel`       | `string`  | —       | Accessible name for the horizontal scroll region. When omitted and GhostTableCaption is rendered, the scroll region uses aria-labelledby on the caption id. |

| Slot      | Slot props | Description                                                                    |
| --------- | ---------- | ------------------------------------------------------------------------------ |
| `default` | —          | GhostTableCaption, GhostTableHead, GhostTableBody, and GhostTableFoot content. |

<!-- @generated docs-api:vue/ghost-table end -->

<!-- @generated docs-api:themes/ghost-table begin -->

<!-- Source: packages/themes/manifests/ghost-table.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostTable` API, which it forwards.

<!-- @generated docs-api:themes/ghost-table end -->

Native attributes fall through to the `<table>` element. Exposes `element`:
`HTMLTableElement | null`.

### Parts

| Component              | Element   | Props                                                |
| ---------------------- | --------- | ---------------------------------------------------- |
| `GhostTableCaption`    | `caption` | fallthrough                                          |
| `GhostTableHead`       | `thead`   | fallthrough                                          |
| `GhostTableBody`       | `tbody`   | fallthrough                                          |
| `GhostTableFoot`       | `tfoot`   | fallthrough                                          |
| `GhostTableRow`        | `tr`      | fallthrough                                          |
| `GhostTableHeaderCell` | `th`      | `scope?: 'col' \| 'row' \| 'colgroup' \| 'rowgroup'` |
| `GhostTableCell`       | `td`      | fallthrough                                          |

Each part exposes `element` for its native host.

## Accessibility

Use `GhostTableCaption` when the table needs a name. Set `scope` on
`GhostTableHeaderCell` when header relationships are not implicit. Sorting,
filtering, and selection are out of scope; compose controls inside cells when
needed. For sorting, selection, and paging built in, see
[`GhostDataTable`](./data-table.md).

## Advanced: headless composition {#advanced-headless-composition}

The headless parts from `@ghostvue/vue` render the same native markup with no
styles. Use them with your own table CSS, or use the `useGhostTable*`
composables to bind the contract to elements you already render.

### Headless table {#basic-use}

Always place rows inside `GhostTableHead`, `GhostTableBody`, or
`GhostTableFoot`. Explicit `<tbody>` avoids browser-inserted section mismatches
during SSR hydration.

<GhostExample id="table/basic" />

### Composable use {#composable-use}

<GhostExample id="table/composable" />

### Styling hooks {#styling}

Hooks follow existing `data-part` conventions:

- `ghost-table` / `data-part="root"` / `data-ghost-table` on the table
- `ghost-table-scroll-container` / `data-part="scroll-container"` when containment is enabled
- Section and cell classes: `ghost-table-head`, `ghost-table-body`, `ghost-table-row`, etc.

Specification: [GhostTable specification](/specs/table).

<!-- @generated docs-api:styling/ghost-table begin -->

<!-- Source: styling in packages/vue/manifests/ghost-table.manifest.json, packages/vue/manifests/ghost-table-body.manifest.json, packages/vue/manifests/ghost-table-caption.manifest.json, packages/vue/manifests/ghost-table-cell.manifest.json, packages/vue/manifests/ghost-table-foot.manifest.json, packages/vue/manifests/ghost-table-head.manifest.json, packages/vue/manifests/ghost-table-header-cell.manifest.json, packages/vue/manifests/ghost-table-row.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component              | Hook                           | Description                                                                                  |
| ---------------------- | ------------------------------ | -------------------------------------------------------------------------------------------- |
| `GhostTable`           | `data-part="root"`             | The native table element.                                                                    |
| `GhostTable`           | `data-part="scroll-container"` | Optional wrapper when containHorizontal is true.                                             |
| `GhostTableBody`       | `data-part="body"`             | The native tbody element.                                                                    |
| `GhostTableCaption`    | `data-part="caption"`          | The native caption element. Inside GhostTable it also names the table and its scroll region. |
| `GhostTableCell`       | `data-part="cell"`             | The native td element.                                                                       |
| `GhostTableFoot`       | `data-part="foot"`             | The native tfoot element.                                                                    |
| `GhostTableHead`       | `data-part="head"`             | The native thead element.                                                                    |
| `GhostTableHeaderCell` | `data-part="header-cell"`      | The native th element.                                                                       |
| `GhostTableRow`        | `data-part="row"`              | The native tr element.                                                                       |

<!-- @generated docs-api:styling/ghost-table end -->
