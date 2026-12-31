<script
  setup
  lang="ts"
  generic="
    TColumns extends readonly DataTableTableColumnRef[] =
      readonly DataTableColumnDef<unknown>[],
    TLayout extends GhostDataTablePresetLayoutSlotName = never,
    THeader extends TColumns[number]['id'] = never
  "
>
import {
  computed,
  inject,
  nextTick,
  onMounted,
  provide,
  shallowRef,
  useAttrs,
  useSlots,
  useTemplateRef,
  watch,
} from 'vue'
import type { Component, Slots, VNode, VNodeChild } from 'vue'

import GhostCheckbox from './GhostCheckbox.vue'
import GhostDataTableViewport from './GhostDataTableViewport.vue'
import GhostEmptyState from './GhostEmptyState.vue'
import GhostInput from './GhostInput.vue'
import GhostTable from './GhostTable.vue'
import GhostTableBody from './GhostTableBody.vue'
import GhostTableCell from './GhostTableCell.vue'
import GhostTableHead from './GhostTableHead.vue'
import GhostTableHeaderCell from './GhostTableHeaderCell.vue'
import GhostTableRow from './GhostTableRow.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useDataTableColumnSizing } from './data-table-column-sizing'
import {
  DataTableCellContent as CellContent,
  DataTableFoot as TotalRow,
  DataTableHeaderContent as HeaderContent,
  createDataTableRangeActivation,
  createDataTableSortActivation,
  renderDataTable,
  renderDataTableCell,
  renderDataTableHeaders,
  type DataTableRenderedCell,
} from './data-table-render'
import {
  defaultRangeSelectedMessage,
  defaultSelectionAnnouncementLabel,
  sameSelection,
} from './data-table-query-selection'
import { logGhostCode } from './dev-codes'
import { useConfigMessages } from './ghost-config-provider'
import {
  defaultSortAnnouncementLabel,
  defaultSortDescriptionLabel,
} from './data-table-sort-labels'
import type {
  DataTableColumnDef,
  DataTableDetailRowProps,
  DataTableExpandButtonProps,
  DataTableRow,
  DataTableRowId,
  DataTableSelectAllMatchingOptions,
  DataTableSelection,
  DataTableSelectionCheckboxProps,
  DataTableSlotRow,
  GhostDataTableSlotProps,
} from './ghost-data-table'
import type { GhostCheckboxExposed } from './ghost-checkbox'
import type {
  GhostDataTablePresetBulkActionsSlotProps,
  GhostDataTablePresetExposed,
  GhostDataTablePresetFooterSlotProps,
  GhostDataTablePresetLayoutSlotName,
  GhostDataTablePresetProps,
  GhostDataTablePresetSearchSlotProps,
  GhostDataTablePresetSlots,
} from './ghost-data-table-preset'
import {
  ghostDataTableContextKey,
  type DataTableTableColumnRef,
} from './ghost-data-table-table'
import type { GhostDataTableViewportExposed } from './ghost-data-table-viewport'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostTableExposed } from './ghost-table'
import { getTabbableElements } from './get-tabbable-elements'
import { useGhostId } from './use-ghost-id'

/*
 * Batteries-included default child of GhostDataTable (spec example (a′)).
 * Use it instead of a manual `#default` composition, not next to one: both
 * would render a table for the same root.
 *
 * Accessibility choices (spec "Accessibility contract", reference axe gate):
 * - The selection `<th>` holds only the select-all checkbox, so it is named
 *   with `aria-label`; the expansion `<th>` holds visually hidden text. No
 *   `<th>` is ever empty, and sortable headers keep `aria-sort` on the `<th>`.
 * - Checkbox and expand button names land on the focusable control through
 *   the root's prop helpers, which also own `aria-expanded`, `aria-controls`,
 *   and the focus-on-collapse button id.
 * - The search field is a labelled `type="search"` input outside any
 *   toolbar, so it stays its own Tab stop. It commits through the root's
 *   `setGlobalFilter`, so server filtering resets to page 1 and emits one
 *   `stateChange`. Debouncing stays consumer-owned via `#search`.
 *
 * - With `enableMultiSort` on the root, rank descriptions and the polite
 *   sort live region render after the table (never in a `<th>`, where text
 *   would join the header name), and each rank badge is `aria-hidden`.
 *
 * - With `enableQuerySelection` on the root, the polite selection live region
 *   renders after the table, and `#bulkActions` gets the query-selection
 *   props (see "Focus" below for the opt-in control).
 * - With `enableRangeSelection`, the same region says how many rows a `Shift`
 *   range changed, unless query selection has a message of its own.
 *
 * `disabled` and `loading` come from the parent root: the root disables the
 * sort, selection, and expand controls and sets `aria-busy`; the preset also
 * disables its search field so a disabled table emits nothing.
 *
 * Several root nodes (toolbar, search, table), so attributes such as `class`
 * or `aria-label` are forwarded to GhostTable explicitly.
 *
 * With `virtualization` set, only the GhostTable is wrapped in a
 * GhostDataTableViewport (virtualization spec "Renderer and preset
 * changes"): the toolbar, search field, live regions, and footer stay
 * outside the scroll region. The body always renders the root's
 * `virtualItems`, which list every row and no spacers outside a viewport, so
 * the unvirtualized output is unchanged.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostDataTablePresetProps<TColumns, TLayout, THeader> &
      /* @vue-ignore */ GhostHostAttributes<'table'>
  >(),
  {
    emptyTitle: 'No results',
    emptyHeadingLevel: 3,
    searchLabel: 'Search',
    selectionHeaderLabel: 'Selection',
    expansionHeaderLabel: 'Details',
    // Explicit `undefined` keeps an omitted boolean from casting to `false`,
    // so the "any filterable column" default can apply.
    showGlobalFilter: undefined,
    selectAllLabel: 'Select all rows',
    rowSelectionLabel: (rowId: DataTableRowId) => `Select row ${String(rowId)}`,
    rowExpansionLabel: (rowId: DataTableRowId) =>
      `Show details for ${String(rowId)}`,
    sortDescriptionLabel: defaultSortDescriptionLabel,
    sortAnnouncementLabel: defaultSortAnnouncementLabel,
    selectionAnnouncementLabel: defaultSelectionAnnouncementLabel,
  },
)

defineSlots<
  GhostDataTablePresetSlots<TColumns, NoInfer<TLayout>, NoInfer<THeader>>
>()

// Cell and detail slots are looked up at runtime (their row type is the
// root's hidden `TData`); `defineSlots` carries the consumer-facing types.
const slots = useSlots()
const attrs = useAttrs()

const context = inject(ghostDataTableContextKey, null)
if (!context) {
  throw new Error('GhostDataTablePreset must be used inside GhostDataTable')
}
const table = context

interface PresetRowExtra {
  isSelected: boolean
  isExpanded: boolean
  toggleSelected: DataTableSlotRow<unknown>['toggleSelected']
  toggleExpanded: () => void
  selectionProps: DataTableSelectionCheckboxProps | undefined
  expandProps: DataTableExpandButtonProps | undefined
  detailRowProps: DataTableDetailRowProps
  detailSlotProps: { row: unknown; rowId: DataTableRowId; rowIndex: number }
}

// useId-based, so description ids match across SSR and hydration.
const baseId = useGhostId('ghost-data-table-preset')

function renderPreset<TData>(
  bindings: GhostDataTableSlotProps<TData>,
  ids: readonly string[] | undefined,
  body: 'items' | 'none',
  matchingRows: () => readonly DataTableRow<TData>[],
) {
  const selection = table.rowSelectionEnabled()
  const expansion = table.rowExpansionEnabled()
  const sort = table.enableMultiSort()
    ? {
        baseId: baseId.value,
        total: table.sortCount(),
        describe: props.sortDescriptionLabel,
      }
    : undefined
  const base = renderDataTable(
    bindings,
    ids,
    (row: DataTableSlotRow<TData>): PresetRowExtra => ({
      isSelected: row.isSelected,
      isExpanded: expansion && row.isExpanded,
      toggleSelected: row.toggleSelected,
      toggleExpanded: row.toggleExpanded,
      selectionProps: selection
        ? bindings.getRowSelectionCheckboxProps(row.rowId, {
            label: props.rowSelectionLabel(row.rowId),
          })
        : undefined,
      expandProps: expansion
        ? bindings.getRowExpandButtonProps(row.rowId, {
            label: props.rowExpansionLabel(row.rowId),
          })
        : undefined,
      detailRowProps: row.detailRowProps,
      detailSlotProps: {
        row: row.row,
        rowId: row.rowId,
        rowIndex: row.rowIndex,
      },
    }),
    sort,
    body,
    matchingRows,
  )
  return {
    ...base,
    selectAll: selection
      ? {
          props: bindings.getHeaderSelectionCheckboxProps({
            label: props.selectAllLabel,
          }),
          state: bindings.headerSelectionState,
          toggle: bindings.toggleAllRowsSelected,
        }
      : undefined,
    expansion,
    /** Data columns plus the selection and expansion columns. */
    columnCount:
      base.headers.length + (selection ? 1 : 0) + (expansion ? 1 : 0),
  }
}

/*
 * Headers and table metadata, read by the toolbar and bulk actions before a
 * viewport child has registered. Body rows are a separate computed that only
 * the table body reads: on a virtualized preset's first mount that read
 * happens after registration, so row models are built for the window and
 * never for the whole set.
 */
const rendered = computed(() => {
  const ids = props.columns?.map((column) => column.id)
  return table.withBindings((bindings, matchingRows) =>
    renderPreset(bindings, ids, 'none', matchingRows),
  )
})

const renderedItems = computed(() => {
  const ids = props.columns?.map((column) => column.id)
  return table.withBindings(
    (bindings, matchingRows) =>
      renderPreset(bindings, ids, 'items', matchingRows).items,
  )
})

/** Selection and details columns, which come before the data columns. */
const controlCount = computed(
  () => rendered.value.columnCount - rendered.value.headers.length,
)

const tableRef = useTemplateRef<GhostTableExposed>('tableRef')
const sizing = useDataTableColumnSizing(
  props,
  tableRef,
  () => rendered.value.headers.map((header) => header.id),
  () => controlCount.value,
)

const sortDescriptions = computed(() =>
  rendered.value.headers.flatMap((header) =>
    header.sortDescription ? [header.sortDescription] : [],
  ),
)

const sortAnnouncement = computed(() => {
  const entries = table.sortAnnouncementEntries()
  return entries ? props.sortAnnouncementLabel(entries) : ''
})

/*
 * Range selection (spec "Shift range selection"). The count compares the rows
 * before and after the update was applied, so a controlled model that refuses
 * or filters a change is never announced as if it had gone through. The text
 * belongs to one selection and goes for good with the next change, which also
 * empties the region between two ranges that read the same.
 */
const rangeActivation = createDataTableRangeActivation()
const rangeAnnouncement = shallowRef<{
  selection: DataTableSelection
  text: string
}>()

const currentSelection = (): DataTableSelection =>
  table.withBindings((bindings) => bindings.selection)

const rowIdsInState = (selected: boolean): DataTableRowId[] =>
  table.withBindings((bindings) =>
    table
      .rowModel()
      .flatMap(({ rowId }) =>
        bindings.isRowSelected(rowId) === selected ? [rowId] : [],
      ),
  )

const configMessages = useConfigMessages(
  'dataTablePreset',
  () => props.messages,
)

async function toggleRow(row: PresetRowExtra, value: boolean): Promise<void> {
  if (!props.enableRangeSelection || !rangeActivation.takeHeld()) {
    row.toggleSelected(value)
    return
  }
  const candidates = new Set(rowIdsInState(!value))
  row.toggleSelected(value, { range: true })
  await nextTick()
  const count = rowIdsInState(value).filter((id) => candidates.has(id)).length
  if (count < 2 || table.selectionAnnouncementContext()) return
  const selection = currentSelection()
  rangeAnnouncement.value = {
    // Copied, because an app may edit its own array in place.
    selection:
      selection.mode === 'ids'
        ? { mode: 'ids', ids: [...selection.ids] }
        : { ...selection, excludedIds: [...selection.excludedIds] },
    text: (configMessages.value?.rangeSelected ?? defaultRangeSelectedMessage)(
      count,
      value,
    ),
  }
}

watch(
  () =>
    rangeAnnouncement.value !== undefined &&
    !sameSelection(rangeAnnouncement.value.selection, currentSelection()),
  (stale) => {
    if (stale) rangeAnnouncement.value = undefined
  },
)

const selectionAnnouncement = computed(() => {
  const context = table.selectionAnnouncementContext()
  return context
    ? props.selectionAnnouncementLabel(context)
    : (rangeAnnouncement.value?.text ?? '')
})

const sortActivation = createDataTableSortActivation()

/*
 * Without virtualization the table renders directly. A functional wrapper
 * that returns its single child adds no element and no fragment, so the
 * markup is the same as before the viewport existed.
 */
function PassThrough(
  _props: unknown,
  context: { slots: Slots },
): VNode | undefined {
  const children: VNode[] | undefined = context.slots['default']?.()
  return children?.[0]
}

/*
 * The viewport forgets row heights and which rows have a control when
 * `columns()` returns another array. It sees the root's columns only, so the
 * preset adds the ids it renders: hiding a wrapping column or showing a column
 * of buttons changes both. The array keeps its identity while the ids stay
 * the same, because an inline `columns` array is new on every parent render.
 */
const renderedColumns = computed((previous?: readonly unknown[]) => {
  const next = [
    table.columns(),
    ...(props.columns?.map((column) => column.id) ?? []),
  ]
  return previous?.length === next.length &&
    next.every((entry, index) => entry === previous[index])
    ? previous
    : next
})
provide(ghostDataTableContextKey, {
  ...table,
  columns: () => renderedColumns.value,
})

const viewportComponent = computed((): Component =>
  props.virtualization ? (GhostDataTableViewport as Component) : PassThrough,
)

const viewportBindings = computed(() => {
  const settings = props.virtualization
  if (!settings) return {}
  const extra = settings.viewportAttrs
  return {
    rowHeight: settings.rowHeight,
    footerRowCount: rendered.value.foot ? 1 : 0,
    ...(settings.rowHeightMode === undefined
      ? {}
      : { rowHeightMode: settings.rowHeightMode }),
    ...(settings.overscan === undefined ? {} : { overscan: settings.overscan }),
    ...(settings.initialRowCount === undefined
      ? {}
      : { initialRowCount: settings.initialRowCount }),
    ...(settings.label === undefined ? {} : { label: settings.label }),
    ...(settings.rowHasTabbable === undefined
      ? {}
      : { rowHasTabbable: settings.rowHasTabbable }),
    ...(settings.tabSearchLimit === undefined
      ? {}
      : { tabSearchLimit: settings.tabSearchLimit }),
    // Read by a theme's recipe, which sizes fixed rows to `rowHeight`.
    'data-row-height-mode': settings.rowHeightMode ?? 'fixed',
    // Only `class` and `style`: role, name, tabindex, and listeners stay the
    // viewport's own, even when an untyped object carries more keys.
    ...(extra?.class === undefined ? {} : { class: extra.class }),
    style: [
      { '--ghost-data-table-row-height': `${String(settings.rowHeight)}px` },
      extra?.style,
    ],
  }
})

const viewport = useTemplateRef<GhostDataTableViewportExposed>('viewport')

/*
 * Publishes the header row's height on the viewport, so a theme can use it as
 * the scroll padding of a sticky header. A wrapped label, a density change or a
 * touch target makes the header taller at any time. Set on the element, not
 * through a binding, so a scroll in the same tick as the mount already reads it.
 */
watch(
  () => (props.virtualization ? viewport.value?.element : undefined),
  (element, _previous, onCleanup) => {
    const row = element?.querySelector(':scope > table > thead > tr')
    if (!element || !row) return
    const publish = (): void => {
      element.style.setProperty(
        '--ghost-data-table-header-height',
        `${String(row.getBoundingClientRect().height)}px`,
      )
    }
    publish()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(publish)
    observer.observe(row)
    onCleanup(() => {
      observer.disconnect()
    })
  },
  { flush: 'post' },
)

/*
 * Scroll members (spec "Renderer and preset changes"). They always exist,
 * so the ref type does not depend on `virtualization`. Without it, the
 * preset has no scroll container: the page or an ancestor scrolls the
 * table, and these never touch either. A restoration path that silently
 * does nothing gets one dev warning per instance, but only after mount, so
 * a parent that calls early does not warn.
 */
let mounted = false
onMounted(() => {
  mounted = true
})
let warnedUnvirtualized = false

function activeViewport(
  member: 'scrollToRow' | 'scrollToOffset' | 'getScrollOffset' | undefined,
): GhostDataTableViewportExposed | undefined {
  if (props.virtualization) return viewport.value ?? undefined
  if (
    process.env.NODE_ENV !== 'production' &&
    member &&
    mounted &&
    !warnedUnvirtualized
  ) {
    warnedUnvirtualized = true
    logGhostCode('GHOST070', { member })
  }
  return undefined
}

defineExpose<GhostDataTablePresetExposed>({
  scrollToRow: (rowId, options) =>
    activeViewport('scrollToRow')?.scrollToRow(rowId, options) ?? false,
  scrollToOffset: (offset, options) => {
    activeViewport('scrollToOffset')?.scrollToOffset(offset, options)
  },
  getScrollOffset: () =>
    activeViewport('getScrollOffset')?.getScrollOffset() ?? 0,
  invalidateTabbableCache: (rowIds) => {
    activeViewport(undefined)?.invalidateTabbableCache(rowIds)
  },
})

// Consumer attributes override the root's, as fallthrough would. The root
// props carry no `class` or `style`, so a spread merges nothing away.
const tableProps = computed(() => ({
  ...rendered.value.tableRootProps,
  ...attrs,
  containHorizontal: props.containHorizontal,
  ...(props.scrollLabel === undefined
    ? {}
    : { scrollLabel: props.scrollLabel }),
  ...(sizing.value ? { style: [attrs.style, sizing.value.tableStyle] } : {}),
}))

const searchVisible = computed(
  () => props.showGlobalFilter ?? table.hasGlobalFilterColumns(),
)

const layoutSlots = computed(() => new Set<string>(props.layoutSlots))

function hasLayoutSlot(name: GhostDataTablePresetLayoutSlotName): boolean {
  return layoutSlots.value.has(name) && Boolean(slots[name])
}

function clearSelection(): void {
  if (table.rowSelectionEnabled() && !table.disabled())
    table.resetRowSelection()
}

const selectionState = computed(() =>
  table.withBindings((bindings) => ({
    selection: bindings.selection,
    selectedCount: bindings.selectedCount,
    selectedCountKind: bindings.selectedCountKind,
    canSelectAllMatching: bindings.canSelectAllMatching,
    selectAllMatching: bindings.selectAllMatching,
  })),
)

/*
 * The bar renders while the selection is non-empty: explicit ids, or any
 * `query` selection, even one whose count reached zero (it never clears
 * itself; the operator or the app clears it).
 */
const hasSelection = computed(() => {
  const current = selectionState.value.selection
  return current.mode === 'query' || current.ids.length > 0
})

/*
 * Spec "Focus": the recommended bar keeps one mounted button whose label
 * switches between the opt-in and Clear selection. If the focused control
 * unmounts instead, move focus to the bar's first tabbable element rather
 * than letting it fall to `<body>`.
 */
function selectAllMatching(options?: DataTableSelectAllMatchingOptions): void {
  const bar = bulkActions.value
  const active = bar?.ownerDocument.activeElement
  const focusInBar = Boolean(bar && active && bar.contains(active))
  selectionState.value.selectAllMatching(options)
  if (!bar || !focusInBar || !(active instanceof HTMLElement)) return
  void nextTick(() => {
    const document = bar.ownerDocument
    if (active.isConnected || !bar.isConnected) return
    if (document.activeElement && document.activeElement !== document.body) {
      return
    }
    getTabbableElements(bar)[0]?.focus()
  })
}

const bulkActionsSlotProps = computed<GhostDataTablePresetBulkActionsSlotProps>(
  () => {
    const current = selectionState.value
    return {
      selectedRowIds: table.selectedRowIds(),
      selectedCount: current.selectedCount,
      clearSelection,
      selection: current.selection,
      excludedCount:
        current.selection.mode === 'query'
          ? current.selection.excludedIds.length
          : 0,
      selectedCountKind: current.selectedCountKind,
      canSelectAllMatching: current.canSelectAllMatching,
      selectAllMatching,
    }
  },
)
const footerSlotProps = computed<GhostDataTablePresetFooterSlotProps>(() =>
  table.withBindings(({ pagination, pageCount, rowCount, setPageIndex }) => ({
    pagination,
    pageCount,
    rowCount,
    setPageIndex,
  })),
)

const bulkActions = useTemplateRef<HTMLElement>('bulkActions')
const selectAll = useTemplateRef<GhostCheckboxExposed>('selectAll')
watch(hasSelection, (visible, previous) => {
  const bar = bulkActions.value
  if (visible || !previous || !bar?.contains(bar.ownerDocument.activeElement))
    return
  // Read focus before Vue removes the slot. Respect a consumer that moves it elsewhere.
  void nextTick(() => {
    const input = selectAll.value?.element
    if (
      input?.isConnected &&
      !input.disabled &&
      input.ownerDocument.activeElement === input.ownerDocument.body
    ) {
      input.focus()
    }
  })
})

/*
 * The field shows the root's global filter as text. A non-text filter (set by
 * the app, matched with `===`) has no faithful text form, so the field shows
 * it only when it is a number or boolean and is empty otherwise.
 */
function filterText(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  return ''
}

const searchSlotProps = computed((): GhostDataTablePresetSearchSlotProps => {
  return {
    value: filterText(table.globalFilter()),
    setValue: (next: string) => {
      table.setGlobalFilter(next)
    },
    label: props.searchLabel,
    disabled: table.disabled(),
  }
})

function renderCell(cell: DataTableRenderedCell): VNodeChild {
  // The opt-in list owns the name even while its layout region is hidden.
  // `headerControls` owns its one name the same way.
  return layoutSlots.value.has(cell.columnId) ||
    (cell.columnId === 'headerControl' && props.headerControls?.length)
    ? cell.render()
    : renderDataTableCell(slots, cell)
}

function renderDetail(row: PresetRowExtra): VNodeChild {
  return slots['detail']?.(row.detailSlotProps)
}
</script>

<template>
  <slot name="toolbar" />
  <div
    v-if="
      searchVisible ||
      hasLayoutSlot('toolbarStart') ||
      hasLayoutSlot('toolbarEnd')
    "
    class="ghost-data-table-header"
    data-part="header"
  >
    <div v-if="hasLayoutSlot('toolbarStart')" data-part="toolbar-start">
      <CellContent :render="() => slots['toolbarStart']?.()" />
    </div>
    <div v-if="searchVisible" data-part="search">
      <slot name="search" v-bind="searchSlotProps">
        <label>
          <span>{{ searchSlotProps.label }}</span>
          <GhostInput
            type="search"
            :model-value="searchSlotProps.value"
            :disabled="searchSlotProps.disabled"
            @update:model-value="searchSlotProps.setValue"
          />
        </label>
      </slot>
    </div>
    <div v-if="hasLayoutSlot('toolbarEnd')" data-part="toolbar-end">
      <CellContent :render="() => slots['toolbarEnd']?.()" />
    </div>
  </div>
  <div
    v-if="rendered.selectAll && hasSelection && hasLayoutSlot('bulkActions')"
    ref="bulkActions"
    class="ghost-data-table-bulk-actions"
    data-part="bulk-actions"
  >
    <CellContent :render="() => slots['bulkActions']?.(bulkActionsSlotProps)" />
  </div>
  <component :is="viewportComponent" ref="viewport" v-bind="viewportBindings">
    <GhostTable ref="tableRef" v-bind="tableProps">
      <colgroup v-if="sizing">
        <col
          v-for="(size, index) in sizing.cols"
          :key="index"
          :style="{ width: size }"
        />
      </colgroup>
      <GhostTableHead>
        <GhostTableRow v-bind="rendered.headerRowProps">
          <GhostTableHeaderCell
            v-if="rendered.selectAll"
            v-bind="sizing?.cells.get(0)"
            scope="col"
            :aria-label="selectionHeaderLabel"
          >
            <GhostCheckbox
              ref="selectAll"
              v-bind="rendered.selectAll.props"
              :model-value="rendered.selectAll.state.allSelected"
              :indeterminate="rendered.selectAll.state.someSelected"
              @update:model-value="rendered.selectAll.toggle"
            />
          </GhostTableHeaderCell>
          <GhostTableHeaderCell
            v-if="rendered.expansion"
            v-bind="sizing?.cells.get(controlCount - 1)"
            scope="col"
          >
            <GhostVisuallyHidden>{{
              expansionHeaderLabel
            }}</GhostVisuallyHidden>
          </GhostTableHeaderCell>
          <GhostTableHeaderCell
            v-for="{ header, control, cellProps } in renderDataTableHeaders(
              rendered.headers,
              slots,
              headerControls,
              table.disabled(),
              sizing,
            )"
            :key="header.id"
            v-bind="cellProps"
            :data-column-id="header.id"
          >
            <HeaderContent
              :header="header"
              :activation="sortActivation"
              :control="control"
            />
          </GhostTableHeaderCell>
        </GhostTableRow>
      </GhostTableHead>
      <GhostTableBody>
        <GhostTableRow v-if="table.rowModel().length === 0">
          <GhostTableCell :colspan="rendered.columnCount">
            <!--
            The title always comes from `emptyTitle`, so the row has exactly
            one heading. Opted-in slots fill only the description and actions;
            a slot left out keeps its GhostEmptyState part unmounted.
          -->
            <GhostEmptyState :heading-level="emptyHeadingLevel">
              <template #title>{{ emptyTitle }}</template>
              <template v-if="hasLayoutSlot('emptyDescription')" #description>
                <CellContent :render="() => slots['emptyDescription']?.()" />
              </template>
              <template v-if="hasLayoutSlot('emptyActions')" #actions>
                <CellContent :render="() => slots['emptyActions']?.()" />
              </template>
            </GhostEmptyState>
          </GhostTableCell>
        </GhostTableRow>
        <template v-for="row in renderedItems" :key="row.key">
          <GhostTableRow v-if="row.type === 'spacer'" v-bind="row.spacerProps">
            <GhostTableCell :colspan="rendered.columnCount" />
          </GhostTableRow>
          <template v-else>
            <GhostTableRow v-bind="row.rowProps">
              <GhostTableCell
                v-if="row.selectionProps"
                v-bind="sizing?.cells.get(0)"
              >
                <GhostCheckbox
                  v-bind="row.selectionProps"
                  :model-value="row.isSelected"
                  v-on="enableRangeSelection ? rangeActivation.listeners : {}"
                  @update:model-value="toggleRow(row, $event)"
                />
              </GhostTableCell>
              <GhostTableCell
                v-if="row.expandProps"
                v-bind="sizing?.cells.get(controlCount - 1)"
              >
                <button
                  data-part="expand-button"
                  v-bind="row.expandProps"
                  @click="row.toggleExpanded"
                >
                  <!--
                    Both spans are direct children of the button and
                    aria-hidden, so `aria-label` stays the only name. The
                    `expand-indicator` part turns a themed table's painted
                    mark off; `expand-glyph` lets the theme hide the default
                    glyph without matching a bare span (data table spec,
                    "Default expand mark amendment").
                  -->
                  <span
                    v-if="hasLayoutSlot('expandIndicator')"
                    aria-hidden="true"
                    data-part="expand-indicator"
                  >
                    <CellContent
                      :render="
                        () =>
                          slots['expandIndicator']?.({
                            expanded: row.isExpanded,
                          })
                      "
                    />
                  </span>
                  <span v-else aria-hidden="true" data-part="expand-glyph">{{
                    row.isExpanded ? '▾' : '▸'
                  }}</span>
                </button>
              </GhostTableCell>
              <component
                :is="cell.isRowHeader ? GhostTableHeaderCell : GhostTableCell"
                v-for="cell in row.cells"
                :key="cell.columnId"
                v-bind="sizing?.cells.get(cell.columnId)"
                :scope="cell.isRowHeader ? 'row' : undefined"
              >
                <CellContent :render="() => renderCell(cell)" />
              </component>
            </GhostTableRow>
            <GhostTableRow v-if="row.isExpanded" v-bind="row.detailRowProps">
              <GhostTableCell :colspan="rendered.columnCount">
                <CellContent :render="() => renderDetail(row)" />
              </GhostTableCell>
            </GhostTableRow>
          </template>
        </template>
      </GhostTableBody>
      <TotalRow
        v-if="rendered.foot"
        :foot="rendered.foot"
        :sizing="sizing"
        :controls="controlCount"
      />
    </GhostTable>
  </component>
  <template v-if="table.enableMultiSort()">
    <GhostVisuallyHidden data-part="sort-descriptions">
      <span
        v-for="description in sortDescriptions"
        :id="description.id"
        :key="description.id"
        >{{ description.text }}</span
      >
    </GhostVisuallyHidden>
    <GhostVisuallyHidden
      data-part="sort-status"
      aria-live="polite"
      aria-atomic="true"
      >{{ sortAnnouncement }}</GhostVisuallyHidden
    >
  </template>
  <GhostVisuallyHidden
    v-if="enableRangeSelection || table.querySelectionEnabled()"
    data-part="selection-status"
    aria-live="polite"
    aria-atomic="true"
    >{{ selectionAnnouncement }}</GhostVisuallyHidden
  >
  <div
    v-if="hasLayoutSlot('footer')"
    class="ghost-data-table-footer"
    data-part="footer"
  >
    <CellContent :render="() => slots['footer']?.(footerSlotProps)" />
  </div>
</template>
