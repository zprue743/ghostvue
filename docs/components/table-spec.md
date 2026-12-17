---
schemaVersion: 1.0.0
component: GhostTable
components:
  - GhostTable
  - GhostTableCaption
  - GhostTableHead
  - GhostTableBody
  - GhostTableFoot
  - GhostTableRow
  - GhostTableHeaderCell
  - GhostTableCell
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the display components family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-table.manifest.json
  - packages/vue/manifests/ghost-table-caption.manifest.json
  - packages/vue/manifests/ghost-table-head.manifest.json
  - packages/vue/manifests/ghost-table-body.manifest.json
  - packages/vue/manifests/ghost-table-foot.manifest.json
  - packages/vue/manifests/ghost-table-row.manifest.json
  - packages/vue/manifests/ghost-table-header-cell.manifest.json
  - packages/vue/manifests/ghost-table-cell.manifest.json
  - packages/themes/manifests/ghost-table.manifest.json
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
unresolvedQuestions:
  - question: 'With containHorizontal and no scrollLabel, the scroll region gets aria-labelledby from the caption only after mount: server HTML and the first client render have a focusable role="region" with no name. Should GhostTable resolve the caption id during render (for example by owning the id and detecting the caption in its slot) so the name is in the server markup?'
    blocking: false
    reviewer: zprue743
---

# GhostTable specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the display components family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

## Purpose and user problems

`GhostTable` is a set of semantic table primitives for **static** tabular
content: invoices, settings matrices, and documentation tables before a
DataTable exists. Sighted users get predictable structure and themed defaults.
Assistive technology reads native table semantics, header `scope` relationships,
and captions without grid or interactive widget roles.

The immediate consumers are read-only summary tables, spec comparison tables, and
empty or populated table shells that DataTable will later reuse for markup and
styling hooks.

## Non-goals

- Sorting, filtering, pagination, row selection, column resizing, or
  virtualization.
- `role="grid"`, `role="row"`, or other ARIA table substitutes when native
  elements already express the structure.
- Data fetching, loading orchestration, or empty-state policy (compose
  `GhostEmptyState` inside `GhostTableBody` when needed).
- Sticky headers, frozen columns, or scroll-synced footers (DataTable /
  `GhostScrollArea` territory).
- Implicit horizontal overflow on the `<table>` itself. Wide tables opt into an
  explicit scroll container on the root primitive.

## Public API

### Props and configuration

Headless `@ghostvue/vue` primitives and composables:

| Component              | Native element | Behavioral props                                                        |
| ---------------------- | -------------- | ----------------------------------------------------------------------- |
| `GhostTable`           | `table`        | `containHorizontal?: boolean` (default `false`), `scrollLabel?: string` |
| `GhostTableCaption`    | `caption`      | none                                                                    |
| `GhostTableHead`       | `thead`        | none                                                                    |
| `GhostTableBody`       | `tbody`        | none                                                                    |
| `GhostTableFoot`       | `tfoot`        | none                                                                    |
| `GhostTableRow`        | `tr`           | none                                                                    |
| `GhostTableHeaderCell` | `th`           | `scope?: 'col' \| 'row' \| 'colgroup' \| 'rowgroup'`                    |
| `GhostTableCell`       | `td`           | none                                                                    |

```ts
type GhostTableHeaderScope = 'col' | 'row' | 'colgroup' | 'rowgroup'
```

Named ESM exports: each `GhostTable*` SFC, matching `useGhostTable*` composable,
the `mergeGhostTablePartAttrs` helper the parts use to merge consumer `class`
and `style` with their hooks, and the types above together with the
`GhostTable*Props`, `GhostTable*Exposed`, `UseGhostTable*Options`, and
`GhostTable*RootProps` types.

`GhostTable.containHorizontal` when `true` renders:

1. An outer `div` with `data-part="scroll-container"`, class
   `ghost-table-scroll-container`, `role="region"`, and `tabindex="0"`
   (overflow is applied only in themed CSS on this part). The region is named
   by `scrollLabel` (`aria-label`) when set; otherwise, while a
   `GhostTableCaption` is rendered, by `aria-labelledby` pointing at the
   caption id. A contained table needs one of the two: an unnamed region is a
   consumer error. These two are the only ways to name the region; fallthrough
   attributes go to the `<table>`, so an `aria-labelledby` that points at a
   heading outside the table cannot reach the scroll container.
2. The native `<table>` child with `data-part="root"`.

`GhostTableCaption` keeps a consumer `id` and otherwise gets a generated id
(`useGhostId('ghost-table-caption')`), which it reports to the parent
`GhostTable` for that `aria-labelledby` fallback. `scrollLabel` has no effect
when `containHorizontal` is `false`.

The caption reports its id while it is being set up, which is after the
parent has rendered the scroll container. The `aria-labelledby` fallback is
therefore absent from server-rendered HTML and from the first client render,
and is added in the update that follows mount. `scrollLabel` is rendered on
the server. Set `scrollLabel` when the region must be named before hydration
or without JavaScript. This gap is recorded as a non-blocking question in the
frontmatter.

When `false`, only the `<table>` is rendered. The table never receives
`overflow-x` from GhostVue.

Native attributes and listeners fall through to the **native table element** for
`GhostTable` (and to each part's native host). Consumer `class` and `style`
are merged with the part's own; every other hook the part sets (`data-part`,
`data-ghost-table`, the header cell's `scope`, the caption's resolved `id`)
is applied after fallthrough attributes and replaces a consumer attribute of
the same name. The root owns the optional scroll wrapper, which receives no
consumer attributes; consumers must not rely on wrapper presence unless
`containHorizontal` is `true`.

`GhostTableHeaderCell` owns the `scope` attribute when the prop is set. Omit
`scope` when the header relationship is obvious from structure alone, or set it
explicitly for row headers, `colgroup` / `rowgroup` spans, and audits.

### v-model contracts

There is no model.

### Events, callbacks, slots, and exposed methods

Each part exposes a **default slot** for cell or row content. No component
events. No keyboard handlers.

`GhostTable` exposes:

| Member    | Type                       | Contract                   |
| --------- | -------------------------- | -------------------------- |
| `element` | `HTMLTableElement \| null` | The `<table>` after mount. |

Other parts expose `element` as their native host (`HTMLTableCaptionElement`,
`HTMLTableSectionElement`, `HTMLTableRowElement`, `HTMLTableCellElement`).

### Themed `@ghostvue/themes` `GhostTable`

Wraps the unstyled root in a block `div.ghost-themed-scope` and loads default
table CSS. It declares `containHorizontal` and `scrollLabel` with the same
contract, forwards fallthrough attributes to the `<table>`, and exposes the
same `element`. Sub-parts remain unstyled imports from `@ghostvue/vue`;
recipes target `data-part` under `.ghost-themed-scope`. No extra behavioral
props.

## State model

Stateless presentational markup. No `data-state`.

## Consumer data

Consumers own row and column data. Primitives do not mutate arrays or accept
column definitions.

## Accessibility contract

### Semantics and relationships

Follow native HTML table semantics and the
[WAI-ARIA table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/)
guidance for **static** tables: use `<caption>` when the table needs an
accessible name, mark header cells with `<th>` and `scope` when relationships
are not implicit, and keep **all** body rows inside `GhostTableBody` so DOM
order matches what assistive technology expects.

| Part                    | Implicit role             | Notes                                                 |
| ----------------------- | ------------------------- | ----------------------------------------------------- |
| `table`                 | table                     | No redundant `role`.                                  |
| `caption`               | caption                   | First child of `table` when present.                  |
| `thead`/`tbody`/`tfoot` | rowgroup                  | Explicit sections; avoids implicit `tbody` insertion. |
| `tr`                    | row                       |                                                       |
| `th`                    | columnheader or rowheader | Determined by `scope` and placement.                  |
| `td`                    | cell                      |                                                       |

The scroll container is a named `region` with `tabindex="0"` so keyboard
users can reach and scroll a table that overflows (WCAG 2.1.1). It is only
rendered when `containHorizontal` is `true`. Focusable controls inside cells
follow normal tab order.

### Keyboard interaction

None added by the primitives. The contained scroll region scrolls with the
browser's native arrow, Page, and Home / End keys while it has focus; the
component handles no keys itself. Interactive content inside cells uses
native control behavior.

### Focus behavior

The table itself is not a tab stop. With `containHorizontal`, the scroll
region is one extra tab stop before the cell content, whether or not the
table currently overflows. Nothing traps focus.

### Assistive technology expectations

Headers associate with data cells through `scope` and table structure. Caption
text names the table when provided.

## Rendering and customization

Stable styling hooks (ADR 0004; not a new GHO-38 contract):

- Root table: class `ghost-table`, `data-part="root"`, `data-ghost-table`
- Optional wrapper: class `ghost-table-scroll-container`, `data-part="scroll-container"`.
  The headless wrapper has no overflow styles: without the themed CSS, add
  `overflow-x: auto` (and a visible focus style) to this part, or the region
  is a tab stop that does not scroll.
- Sections and cells: class `ghost-table-{part}` (`ghost-table-head`,
  `ghost-table-body`, `ghost-table-foot`, `ghost-table-row`,
  `ghost-table-header-cell`, `ghost-table-cell`, `ghost-table-caption`)

Themed CSS uses `--ghost-*` tokens only:

- `--ghost-border-default`, `--ghost-border-hairline-width`
- `--ghost-space-inset-sm` / `--ghost-space-inset-md` for cell padding
- `--ghost-surface-fg`, `--ghost-text-muted`, `--ghost-type-*` for typography
- Header row: subtle background via `--ghost-surface-muted-bg`
- Scroll container: `overflow-x: auto`, and a `:focus-visible` outline from
  `--ghost-focus-ring-width` and `--ghost-focus-ring-color`

## Environment behavior

### SSR and hydration

Markup is deterministic from props and slot structure, and server and first
client render match. The one value that arrives later is the caption-derived
`aria-labelledby` on the scroll region, which is added after mount (see
[Props and configuration](#props-and-configuration)). **Consumers must wrap
rows in `GhostTableHead` / `GhostTableBody` / `GhostTableFoot`.** Browsers
implicitly insert `<tbody>` around bare `<tr>` children, which causes classic
hydration mismatches; the primitives do not auto-insert sections.

Integration tests use `expectSsrHydration` on a fully composed table.

### Mobile and touch

Horizontal scrolling when `containHorizontal` is enabled uses native overflow
scrolling on the scroll container. Touch targets inside cells are owned by
nested controls.

## Performance

Constant-time rendering per part. No listeners or virtualizers.

## Composition

Each part has a thin SFC and composable that sets `data-part` and class hooks.
`GhostTable` optionally adds the scroll wrapper. DataTable may compose these
primitives later without changing their public API.

Manifests: one JSON file per exported SFC under `packages/vue/manifests/`, plus
`packages/themes/manifests/ghost-table.manifest.json`.

## Test plan

- Vue tests: default hooks on every part, `scope` on header cells, attribute
  fallthrough, `containHorizontal` wrapper presence and its region name from
  `scrollLabel` or the caption id, deterministic SSR strings.
- Composable tests: binding objects for each `useGhostTable*`.
- Integration: `expectSsrHydration` on caption + thead + tbody + row grid.
- Browser: playground section with semantic headers, a `containHorizontal`
  region named by its caption, and axe on the table region.
- Visual baselines: registered examples via `pnpm test:visual:docker`.

## Documentation plan

`docs/components/table.md` with basic static table, row headers, horizontal
containment, composable usage, themed example, styling hooks, and accessibility
notes (caption, scope, explicit `tbody`).

## Compatibility and release impact

Additive; minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

None blocking. GHO-38 styling hooks remain undecided; this uses existing
`data-part` / `data-ghost-table` only.

- **Caption-named scroll region on the server.** Non-blocking, recorded in the
  frontmatter. The intended contract is that a contained table with a caption
  has a named region in server HTML; the shipped component adds the name after
  mount. `scrollLabel` is the supported way to name the region on the server
  until that is fixed.
