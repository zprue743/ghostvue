import { computed, inject, nextTick, onMounted, provide, shallowRef, useAttrs, useSlots, useTemplateRef, watch, } from 'vue';
import GhostCheckbox from './GhostCheckbox.vue';
import GhostDataTableViewport from './GhostDataTableViewport.vue';
import GhostEmptyState from './GhostEmptyState.vue';
import GhostInput from './GhostInput.vue';
import GhostTable from './GhostTable.vue';
import GhostTableBody from './GhostTableBody.vue';
import GhostTableCell from './GhostTableCell.vue';
import GhostTableHead from './GhostTableHead.vue';
import GhostTableHeaderCell from './GhostTableHeaderCell.vue';
import GhostTableRow from './GhostTableRow.vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useDataTableColumnSizing } from './data-table-column-sizing';
import { DataTableCellContent as CellContent, DataTableFoot as TotalRow, DataTableHeaderContent as HeaderContent, createDataTableRangeActivation, createDataTableSortActivation, renderDataTable, renderDataTableCell, renderDataTableHeaders, } from './data-table-render';
import { defaultRangeSelectedMessage, defaultSelectionAnnouncementLabel, sameSelection, } from './data-table-query-selection';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import { defaultSortAnnouncementLabel, defaultSortDescriptionLabel, } from './data-table-sort-labels';
import { ghostDataTableContextKey, } from './ghost-data-table-table';
import { getTabbableElements } from './get-tabbable-elements';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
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
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        emptyTitle: 'No results',
        emptyHeadingLevel: 3,
        searchLabel: 'Search',
        selectionHeaderLabel: 'Selection',
        expansionHeaderLabel: 'Details',
        // Explicit `undefined` keeps an omitted boolean from casting to `false`,
        // so the "any filterable column" default can apply.
        showGlobalFilter: undefined,
        selectAllLabel: 'Select all rows',
        rowSelectionLabel: (rowId) => `Select row ${String(rowId)}`,
        rowExpansionLabel: (rowId) => `Show details for ${String(rowId)}`,
        sortDescriptionLabel: defaultSortDescriptionLabel,
        sortAnnouncementLabel: defaultSortAnnouncementLabel,
        selectionAnnouncementLabel: defaultSelectionAnnouncementLabel,
    });
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    // Cell and detail slots are looked up at runtime (their row type is the
    // root's hidden `TData`); `defineSlots` carries the consumer-facing types.
    const slots = useSlots();
    const attrs = useAttrs();
    const context = inject(ghostDataTableContextKey, null);
    if (!context) {
        throw new Error('GhostDataTablePreset must be used inside GhostDataTable');
    }
    const table = context;
    // useId-based, so description ids match across SSR and hydration.
    const baseId = useGhostId('ghost-data-table-preset');
    function renderPreset(bindings, ids, body, matchingRows) {
        const selection = table.rowSelectionEnabled();
        const expansion = table.rowExpansionEnabled();
        const sort = table.enableMultiSort()
            ? {
                baseId: baseId.value,
                total: table.sortCount(),
                describe: props.sortDescriptionLabel,
            }
            : undefined;
        const base = renderDataTable(bindings, ids, (row) => ({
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
        }), sort, body, matchingRows);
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
            columnCount: base.headers.length + (selection ? 1 : 0) + (expansion ? 1 : 0),
        };
    }
    /*
     * Headers and table metadata, read by the toolbar and bulk actions before a
     * viewport child has registered. Body rows are a separate computed that only
     * the table body reads: on a virtualized preset's first mount that read
     * happens after registration, so row models are built for the window and
     * never for the whole set.
     */
    const rendered = computed(() => {
        const ids = props.columns?.map((column) => column.id);
        return table.withBindings((bindings, matchingRows) => renderPreset(bindings, ids, 'none', matchingRows));
    });
    const renderedItems = computed(() => {
        const ids = props.columns?.map((column) => column.id);
        return table.withBindings((bindings, matchingRows) => renderPreset(bindings, ids, 'items', matchingRows).items);
    });
    /** Selection and details columns, which come before the data columns. */
    const controlCount = computed(() => rendered.value.columnCount - rendered.value.headers.length);
    const tableRef = useTemplateRef('tableRef');
    const sizing = useDataTableColumnSizing(props, tableRef, () => rendered.value.headers.map((header) => header.id), () => controlCount.value);
    const sortDescriptions = computed(() => rendered.value.headers.flatMap((header) => header.sortDescription ? [header.sortDescription] : []));
    const sortAnnouncement = computed(() => {
        const entries = table.sortAnnouncementEntries();
        return entries ? props.sortAnnouncementLabel(entries) : '';
    });
    /*
     * Range selection (spec "Shift range selection"). The count compares the rows
     * before and after the update was applied, so a controlled model that refuses
     * or filters a change is never announced as if it had gone through. The text
     * belongs to one selection and goes for good with the next change, which also
     * empties the region between two ranges that read the same.
     */
    const rangeActivation = createDataTableRangeActivation();
    const rangeAnnouncement = shallowRef();
    const currentSelection = () => table.withBindings((bindings) => bindings.selection);
    const rowIdsInState = (selected) => table.withBindings((bindings) => table
        .rowModel()
        .flatMap(({ rowId }) => bindings.isRowSelected(rowId) === selected ? [rowId] : []));
    const configMessages = useConfigMessages('dataTablePreset', () => props.messages);
    async function toggleRow(row, value) {
        if (!props.enableRangeSelection || !rangeActivation.takeHeld()) {
            row.toggleSelected(value);
            return;
        }
        const candidates = new Set(rowIdsInState(!value));
        row.toggleSelected(value, { range: true });
        await nextTick();
        const count = rowIdsInState(value).filter((id) => candidates.has(id)).length;
        if (count < 2 || table.selectionAnnouncementContext())
            return;
        const selection = currentSelection();
        rangeAnnouncement.value = {
            // Copied, because an app may edit its own array in place.
            selection: selection.mode === 'ids'
                ? { mode: 'ids', ids: [...selection.ids] }
                : { ...selection, excludedIds: [...selection.excludedIds] },
            text: (configMessages.value?.rangeSelected ?? defaultRangeSelectedMessage)(count, value),
        };
    }
    watch(() => rangeAnnouncement.value !== undefined &&
        !sameSelection(rangeAnnouncement.value.selection, currentSelection()), (stale) => {
        if (stale)
            rangeAnnouncement.value = undefined;
    });
    const selectionAnnouncement = computed(() => {
        const context = table.selectionAnnouncementContext();
        return context
            ? props.selectionAnnouncementLabel(context)
            : (rangeAnnouncement.value?.text ?? '');
    });
    const sortActivation = createDataTableSortActivation();
    /*
     * Without virtualization the table renders directly. A functional wrapper
     * that returns its single child adds no element and no fragment, so the
     * markup is the same as before the viewport existed.
     */
    function PassThrough(_props, context) {
        const children = context.slots['default']?.();
        return children?.[0];
    }
    /*
     * The viewport forgets row heights and which rows have a control when
     * `columns()` returns another array. It sees the root's columns only, so the
     * preset adds the ids it renders: hiding a wrapping column or showing a column
     * of buttons changes both. The array keeps its identity while the ids stay
     * the same, because an inline `columns` array is new on every parent render.
     */
    const renderedColumns = computed((previous) => {
        const next = [
            table.columns(),
            ...(props.columns?.map((column) => column.id) ?? []),
        ];
        return previous?.length === next.length &&
            next.every((entry, index) => entry === previous[index])
            ? previous
            : next;
    });
    provide(ghostDataTableContextKey, {
        ...table,
        columns: () => renderedColumns.value,
    });
    const viewportComponent = computed(() => props.virtualization ? GhostDataTableViewport : PassThrough);
    const viewportBindings = computed(() => {
        const settings = props.virtualization;
        if (!settings)
            return {};
        const extra = settings.viewportAttrs;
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
        };
    });
    const viewport = useTemplateRef('viewport');
    /*
     * Publishes the header row's height on the viewport, so a theme can use it as
     * the scroll padding of a sticky header. A wrapped label, a density change or a
     * touch target makes the header taller at any time. Set on the element, not
     * through a binding, so a scroll in the same tick as the mount already reads it.
     */
    watch(() => (props.virtualization ? viewport.value?.element : undefined), (element, _previous, onCleanup) => {
        const row = element?.querySelector(':scope > table > thead > tr');
        if (!element || !row)
            return;
        const publish = () => {
            element.style.setProperty('--ghost-data-table-header-height', `${String(row.getBoundingClientRect().height)}px`);
        };
        publish();
        if (typeof ResizeObserver === 'undefined')
            return;
        const observer = new ResizeObserver(publish);
        observer.observe(row);
        onCleanup(() => {
            observer.disconnect();
        });
    }, { flush: 'post' });
    /*
     * Scroll members (spec "Renderer and preset changes"). They always exist,
     * so the ref type does not depend on `virtualization`. Without it, the
     * preset has no scroll container: the page or an ancestor scrolls the
     * table, and these never touch either. A restoration path that silently
     * does nothing gets one dev warning per instance, but only after mount, so
     * a parent that calls early does not warn.
     */
    let mounted = false;
    onMounted(() => {
        mounted = true;
    });
    let warnedUnvirtualized = false;
    function activeViewport(member) {
        if (props.virtualization)
            return viewport.value ?? undefined;
        if (process.env.NODE_ENV !== 'production' &&
            member &&
            mounted &&
            !warnedUnvirtualized) {
            warnedUnvirtualized = true;
            logGhostCode('GHOST070', { member });
        }
        return undefined;
    }
    let __VLS_exposed;
    defineExpose({
        scrollToRow: (rowId, options) => activeViewport('scrollToRow')?.scrollToRow(rowId, options) ?? false,
        scrollToOffset: (offset, options) => {
            activeViewport('scrollToOffset')?.scrollToOffset(offset, options);
        },
        getScrollOffset: () => activeViewport('getScrollOffset')?.getScrollOffset() ?? 0,
        invalidateTabbableCache: (rowIds) => {
            activeViewport(undefined)?.invalidateTabbableCache(rowIds);
        },
    });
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
    }));
    const searchVisible = computed(() => props.showGlobalFilter ?? table.hasGlobalFilterColumns());
    const layoutSlots = computed(() => new Set(props.layoutSlots));
    function hasLayoutSlot(name) {
        return layoutSlots.value.has(name) && Boolean(slots[name]);
    }
    function clearSelection() {
        if (table.rowSelectionEnabled() && !table.disabled())
            table.resetRowSelection();
    }
    const selectionState = computed(() => table.withBindings((bindings) => ({
        selection: bindings.selection,
        selectedCount: bindings.selectedCount,
        selectedCountKind: bindings.selectedCountKind,
        canSelectAllMatching: bindings.canSelectAllMatching,
        selectAllMatching: bindings.selectAllMatching,
    })));
    /*
     * The bar renders while the selection is non-empty: explicit ids, or any
     * `query` selection, even one whose count reached zero (it never clears
     * itself; the operator or the app clears it).
     */
    const hasSelection = computed(() => {
        const current = selectionState.value.selection;
        return current.mode === 'query' || current.ids.length > 0;
    });
    /*
     * Spec "Focus": the recommended bar keeps one mounted button whose label
     * switches between the opt-in and Clear selection. If the focused control
     * unmounts instead, move focus to the bar's first tabbable element rather
     * than letting it fall to `<body>`.
     */
    function selectAllMatching(options) {
        const bar = bulkActions.value;
        const active = bar?.ownerDocument.activeElement;
        const focusInBar = Boolean(bar && active && bar.contains(active));
        selectionState.value.selectAllMatching(options);
        if (!bar || !focusInBar || !(active instanceof HTMLElement))
            return;
        void nextTick(() => {
            const document = bar.ownerDocument;
            if (active.isConnected || !bar.isConnected)
                return;
            if (document.activeElement && document.activeElement !== document.body) {
                return;
            }
            getTabbableElements(bar)[0]?.focus();
        });
    }
    const bulkActionsSlotProps = computed(() => {
        const current = selectionState.value;
        return {
            selectedRowIds: table.selectedRowIds(),
            selectedCount: current.selectedCount,
            clearSelection,
            selection: current.selection,
            excludedCount: current.selection.mode === 'query'
                ? current.selection.excludedIds.length
                : 0,
            selectedCountKind: current.selectedCountKind,
            canSelectAllMatching: current.canSelectAllMatching,
            selectAllMatching,
        };
    });
    const footerSlotProps = computed(() => table.withBindings(({ pagination, pageCount, rowCount, setPageIndex }) => ({
        pagination,
        pageCount,
        rowCount,
        setPageIndex,
    })));
    const bulkActions = useTemplateRef('bulkActions');
    const selectAll = useTemplateRef('selectAll');
    watch(hasSelection, (visible, previous) => {
        const bar = bulkActions.value;
        if (visible || !previous || !bar?.contains(bar.ownerDocument.activeElement))
            return;
        // Read focus before Vue removes the slot. Respect a consumer that moves it elsewhere.
        void nextTick(() => {
            const input = selectAll.value?.element;
            if (input?.isConnected &&
                !input.disabled &&
                input.ownerDocument.activeElement === input.ownerDocument.body) {
                input.focus();
            }
        });
    });
    /*
     * The field shows the root's global filter as text. A non-text filter (set by
     * the app, matched with `===`) has no faithful text form, so the field shows
     * it only when it is a number or boolean and is empty otherwise.
     */
    function filterText(value) {
        if (typeof value === 'string')
            return value;
        if (typeof value === 'number' || typeof value === 'boolean') {
            return String(value);
        }
        return '';
    }
    const searchSlotProps = computed(() => {
        return {
            value: filterText(table.globalFilter()),
            setValue: (next) => {
                table.setGlobalFilter(next);
            },
            label: props.searchLabel,
            disabled: table.disabled(),
        };
    });
    function renderCell(cell) {
        // The opt-in list owns the name even while its layout region is hidden.
        // `headerControls` owns its one name the same way.
        return layoutSlots.value.has(cell.columnId) ||
            (cell.columnId === 'headerControl' && props.headerControls?.length)
            ? cell.render()
            : renderDataTableCell(slots, cell);
    }
    function renderDetail(row) {
        return slots['detail']?.(row.detailSlotProps);
    }
    const __VLS_defaults = {
        emptyTitle: 'No results',
        emptyHeadingLevel: 3,
        searchLabel: 'Search',
        selectionHeaderLabel: 'Selection',
        expansionHeaderLabel: 'Details',
        // Explicit `undefined` keeps an omitted boolean from casting to `false`,
        // so the "any filterable column" default can apply.
        showGlobalFilter: undefined,
        selectAllLabel: 'Select all rows',
        rowSelectionLabel: (rowId) => `Select row ${String(rowId)}`,
        rowExpansionLabel: (rowId) => `Show details for ${String(rowId)}`,
        sortDescriptionLabel: defaultSortDescriptionLabel,
        sortAnnouncementLabel: defaultSortAnnouncementLabel,
        selectionAnnouncementLabel: defaultSelectionAnnouncementLabel,
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(searchVisible, {});
        __VLS_withDotValue(slots, {});
        __VLS_withDotValue(searchSlotProps, {});
        __VLS_withDotValue(rendered, {});
        __VLS_withDotValue(hasSelection, {});
        __VLS_withDotValue(sizing, {});
        __VLS_withDotValue(table, {});
        __VLS_withDotValue(rangeActivation, {});
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots.toolbar);
        __VLS_1({});
        if (searchVisible.value ||
            hasLayoutSlot('toolbarStart') ||
            hasLayoutSlot('toolbarEnd')) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "ghost-data-table-header" },
                'data-part': "header",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-data-table-header']} */ ;
            if (hasLayoutSlot('toolbarStart')) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "toolbar-start",
                });
                let __VLS_2;
                /** @ts-ignore @type { | typeof CellContent} */
                CellContent;
                // @ts-ignore
                const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
                    // @ts-ignore
                    render: (() => slots.value['toolbarStart']?.()),
                }));
                const __VLS_4 = __VLS_3({
                    render: (() => slots.value['toolbarStart']?.()),
                }, ...__VLS_functionalComponentArgsRest(__VLS_3));
            }
            if (searchVisible.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "search",
                });
                const __VLS_8 = __VLS_asFunctionalSlot(__VLS_slots.search);
                __VLS_8({
                    ...(searchSlotProps.value),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (searchSlotProps.value.label);
                const __VLS_9 = GhostInput;
                // @ts-ignore
                const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
                    // @ts-ignore
                    ...{ 'onUpdate:modelValue': {} }, type: "search", modelValue: (searchSlotProps.value.value), disabled: (searchSlotProps.value.disabled),
                }));
                const __VLS_11 = __VLS_10({
                    ...{ 'onUpdate:modelValue': {} },
                    type: "search",
                    modelValue: (searchSlotProps.value.value),
                    disabled: (searchSlotProps.value.disabled),
                }, ...__VLS_functionalComponentArgsRest(__VLS_10));
                let __VLS_14;
                const __VLS_15 = {
                    /** @type {typeof __VLS_14.'update:modelValue'} */
                    'onUpdate:modelValue': (searchSlotProps.value.setValue),
                };
                void __VLS_15;
                var __VLS_12;
                var __VLS_13;
            }
            if (hasLayoutSlot('toolbarEnd')) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "toolbar-end",
                });
                let __VLS_16;
                /** @ts-ignore @type { | typeof CellContent} */
                CellContent;
                // @ts-ignore
                const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                    // @ts-ignore
                    render: (() => slots.value['toolbarEnd']?.()),
                }));
                const __VLS_18 = __VLS_17({
                    render: (() => slots.value['toolbarEnd']?.()),
                }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            }
        }
        if (rendered.value.selectAll && hasSelection.value && hasLayoutSlot('bulkActions')) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ref: "bulkActions",
                ...{ class: "ghost-data-table-bulk-actions" },
                'data-part': "bulk-actions",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-data-table-bulk-actions']} */ ;
            let __VLS_21;
            /** @ts-ignore @type { | typeof CellContent} */
            CellContent;
            // @ts-ignore
            const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
                // @ts-ignore
                render: (() => slots.value['bulkActions']?.(__VLS_unwrap(bulkActionsSlotProps, {}))),
            }));
            const __VLS_23 = __VLS_22({
                render: (() => slots.value['bulkActions']?.(__VLS_unwrap(bulkActionsSlotProps, {}))),
            }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        }
        const __VLS_26 = (__VLS_unwrap(viewportComponent, {}));
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            ref: "viewport", ...(__VLS_unwrap(viewportBindings, {})),
        }));
        const __VLS_28 = __VLS_27({
            ref: "viewport",
            ...(__VLS_unwrap(viewportBindings, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        const __VLS_32 = GhostTable || GhostTable;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            ref: "tableRef", ...(__VLS_unwrap(tableProps, {})),
        }));
        const __VLS_34 = __VLS_33({
            ref: "tableRef",
            ...(__VLS_unwrap(tableProps, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        if (sizing.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.colgroup, __VLS_intrinsics.colgroup)({});
            const __VLS_38 = __VLS_tryAsConstant((sizing.value.cols));
            for (const [size, index] of __VLS_vFor(__VLS_nonNull(__VLS_38))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.col)({
                    key: (index),
                    ...{ style: ({ width: size }) },
                });
                // @ts-ignore
                [searchVisible, searchVisible, slots, slots, slots, searchSlotProps, searchSlotProps, searchSlotProps, searchSlotProps, searchSlotProps, rendered, hasSelection, bulkActionsSlotProps, viewportComponent, viewportBindings, tableProps, sizing, sizing,];
            }
        }
        const __VLS_39 = GhostTableHead || GhostTableHead;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
        // @ts-ignore
        }));
        const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
        var __VLS_42;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
        const __VLS_45 = GhostTableRow || GhostTableRow;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            ...(rendered.value.headerRowProps),
        }));
        const __VLS_47 = __VLS_46({
            ...(rendered.value.headerRowProps),
        }, ...__VLS_functionalComponentArgsRest(__VLS_46));
        var __VLS_48;
        const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
        if (rendered.value.selectAll) {
            const __VLS_51 = GhostTableHeaderCell || GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                // @ts-ignore
                ...(sizing.value?.cells.get(0)), scope: "col", 'aria-label': (__VLS_ctx.selectionHeaderLabel),
            }));
            const __VLS_53 = __VLS_52({
                ...(sizing.value?.cells.get(0)),
                scope: "col",
                'aria-label': (__VLS_ctx.selectionHeaderLabel),
            }, ...__VLS_functionalComponentArgsRest(__VLS_52));
            var __VLS_54;
            const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
            const __VLS_57 = GhostCheckbox;
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ref: "selectAll", ...(rendered.value.selectAll.props), modelValue: (rendered.value.selectAll.state.allSelected), indeterminate: (rendered.value.selectAll.state.someSelected),
            }));
            const __VLS_59 = __VLS_58({
                ...{ 'onUpdate:modelValue': {} },
                ref: "selectAll",
                ...(rendered.value.selectAll.props),
                modelValue: (rendered.value.selectAll.state.allSelected),
                indeterminate: (rendered.value.selectAll.state.someSelected),
            }, ...__VLS_functionalComponentArgsRest(__VLS_58));
            let __VLS_62;
            const __VLS_63 = {
                /** @type {typeof __VLS_62.'update:modelValue'} */
                'onUpdate:modelValue': (rendered.value.selectAll.toggle),
            };
            void __VLS_63;
            var __VLS_60;
            var __VLS_61;
            // @ts-ignore
            [rendered, rendered, rendered, rendered, rendered, rendered, sizing, selectionHeaderLabel,];
        }
        if (rendered.value.expansion) {
            const __VLS_64 = GhostTableHeaderCell || GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                // @ts-ignore
                ...(sizing.value?.cells.get(__VLS_unwrap(controlCount, {}) - 1)), scope: "col",
            }));
            const __VLS_66 = __VLS_65({
                ...(sizing.value?.cells.get(__VLS_unwrap(controlCount, {}) - 1)),
                scope: "col",
            }, ...__VLS_functionalComponentArgsRest(__VLS_65));
            var __VLS_67;
            const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
            const __VLS_70 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
            // @ts-ignore
            }));
            const __VLS_72 = __VLS_71({}, ...__VLS_functionalComponentArgsRest(__VLS_71));
            var __VLS_73;
            const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
            (__VLS_ctx.expansionHeaderLabel);
            // @ts-ignore
            [rendered, sizing, controlCount, expansionHeaderLabel,];
            // @ts-ignore
            [];
        }
        const __VLS_76 = __VLS_tryAsConstant((__VLS_unwrap(renderDataTableHeaders, {})(rendered.value.headers, slots.value, __VLS_ctx.headerControls, table.value.disabled(), sizing.value)));
        for (const [{ header, control, cellProps }] of __VLS_vFor(__VLS_nonNull(__VLS_76))) {
            const __VLS_77 = GhostTableHeaderCell || GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
                // @ts-ignore
                key: (header.id), ...(cellProps), dataColumnId: (header.id),
            }));
            const __VLS_79 = __VLS_78({
                key: (header.id),
                ...(cellProps),
                dataColumnId: (header.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_78));
            var __VLS_80;
            const { default: __VLS_82 } = __VLS_nonNull(__VLS_80.slots);
            let __VLS_83;
            /** @ts-ignore @type { | typeof HeaderContent} */
            HeaderContent;
            // @ts-ignore
            const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
                // @ts-ignore
                header: (header), activation: (__VLS_unwrap(sortActivation, {})), control: (control),
            }));
            const __VLS_85 = __VLS_84({
                header: (header),
                activation: (__VLS_unwrap(sortActivation, {})),
                control: (control),
            }, ...__VLS_functionalComponentArgsRest(__VLS_84));
            // @ts-ignore
            [slots, rendered, sizing, renderDataTableHeaders, headerControls, table, sortActivation,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        const __VLS_88 = GhostTableBody || GhostTableBody;
        // @ts-ignore
        const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
        // @ts-ignore
        }));
        const __VLS_90 = __VLS_89({}, ...__VLS_functionalComponentArgsRest(__VLS_89));
        var __VLS_91;
        const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
        if (table.value.rowModel().length === 0) {
            const __VLS_94 = GhostTableRow || GhostTableRow;
            // @ts-ignore
            const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
            // @ts-ignore
            }));
            const __VLS_96 = __VLS_95({}, ...__VLS_functionalComponentArgsRest(__VLS_95));
            var __VLS_97;
            const { default: __VLS_99 } = __VLS_nonNull(__VLS_97.slots);
            const __VLS_100 = GhostTableCell || GhostTableCell;
            // @ts-ignore
            const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
                // @ts-ignore
                colspan: (rendered.value.columnCount),
            }));
            const __VLS_102 = __VLS_101({
                colspan: (rendered.value.columnCount),
            }, ...__VLS_functionalComponentArgsRest(__VLS_101));
            var __VLS_103;
            const { default: __VLS_105 } = __VLS_nonNull(__VLS_103.slots);
            const __VLS_106 = GhostEmptyState || GhostEmptyState;
            // @ts-ignore
            const __VLS_107 = __VLS_asFunctionalComponent1(__VLS_106, new __VLS_106({
                // @ts-ignore
                headingLevel: (__VLS_ctx.emptyHeadingLevel),
            }));
            const __VLS_108 = __VLS_107({
                headingLevel: (__VLS_ctx.emptyHeadingLevel),
            }, ...__VLS_functionalComponentArgsRest(__VLS_107));
            var __VLS_109;
            const { default: __VLS_111 } = __VLS_nonNull(__VLS_109.slots);
            {
                const { title: __VLS_112 } = __VLS_nonNull(__VLS_109.slots);
                (__VLS_ctx.emptyTitle);
                // @ts-ignore
                [rendered, table, emptyHeadingLevel, emptyTitle,];
            }
            if (hasLayoutSlot('emptyDescription')) {
                {
                    const { description: __VLS_113 } = __VLS_nonNull(__VLS_109.slots);
                    let __VLS_114;
                    /** @ts-ignore @type { | typeof CellContent} */
                    CellContent;
                    // @ts-ignore
                    const __VLS_115 = __VLS_asFunctionalComponent1(__VLS_114, new __VLS_114({
                        // @ts-ignore
                        render: (() => slots.value['emptyDescription']?.()),
                    }));
                    const __VLS_116 = __VLS_115({
                        render: (() => slots.value['emptyDescription']?.()),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_115));
                    // @ts-ignore
                    [slots,];
                }
            }
            if (hasLayoutSlot('emptyActions')) {
                {
                    const { actions: __VLS_119 } = __VLS_nonNull(__VLS_109.slots);
                    let __VLS_120;
                    /** @ts-ignore @type { | typeof CellContent} */
                    CellContent;
                    // @ts-ignore
                    const __VLS_121 = __VLS_asFunctionalComponent1(__VLS_120, new __VLS_120({
                        // @ts-ignore
                        render: (() => slots.value['emptyActions']?.()),
                    }));
                    const __VLS_122 = __VLS_121({
                        render: (() => slots.value['emptyActions']?.()),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_121));
                    // @ts-ignore
                    [slots,];
                }
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        const __VLS_125 = __VLS_tryAsConstant((__VLS_unwrap(renderedItems, {})));
        for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_125))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (row.key),
            });
            if (row.type === 'spacer') {
                const __VLS_126 = GhostTableRow || GhostTableRow;
                // @ts-ignore
                const __VLS_127 = __VLS_asFunctionalComponent1(__VLS_126, new __VLS_126({
                    // @ts-ignore
                    ...(row.spacerProps),
                }));
                const __VLS_128 = __VLS_127({
                    ...(row.spacerProps),
                }, ...__VLS_functionalComponentArgsRest(__VLS_127));
                var __VLS_129;
                const { default: __VLS_131 } = __VLS_nonNull(__VLS_129.slots);
                const __VLS_132 = GhostTableCell;
                // @ts-ignore
                const __VLS_133 = __VLS_asFunctionalComponent1(__VLS_132, new __VLS_132({
                    // @ts-ignore
                    colspan: (rendered.value.columnCount),
                }));
                const __VLS_134 = __VLS_133({
                    colspan: (rendered.value.columnCount),
                }, ...__VLS_functionalComponentArgsRest(__VLS_133));
                // @ts-ignore
                [rendered, renderedItems,];
            }
            else {
                const __VLS_137 = GhostTableRow || GhostTableRow;
                // @ts-ignore
                const __VLS_138 = __VLS_asFunctionalComponent1(__VLS_137, new __VLS_137({
                    // @ts-ignore
                    ...(row.rowProps),
                }));
                const __VLS_139 = __VLS_138({
                    ...(row.rowProps),
                }, ...__VLS_functionalComponentArgsRest(__VLS_138));
                var __VLS_140;
                const { default: __VLS_142 } = __VLS_nonNull(__VLS_140.slots);
                if (row.selectionProps) {
                    const __VLS_143 = GhostTableCell || GhostTableCell;
                    // @ts-ignore
                    const __VLS_144 = __VLS_asFunctionalComponent1(__VLS_143, new __VLS_143({
                        // @ts-ignore
                        ...(sizing.value?.cells.get(0)),
                    }));
                    const __VLS_145 = __VLS_144({
                        ...(sizing.value?.cells.get(0)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_144));
                    var __VLS_146;
                    const { default: __VLS_148 } = __VLS_nonNull(__VLS_146.slots);
                    const __VLS_149 = GhostCheckbox;
                    // @ts-ignore
                    const __VLS_150 = __VLS_asFunctionalComponent1(__VLS_149, new __VLS_149({
                        // @ts-ignore
                        ...{ 'onUpdate:modelValue': {} }, ...(row.selectionProps), modelValue: (row.isSelected),
                    }));
                    const __VLS_151 = __VLS_150({
                        ...{ 'onUpdate:modelValue': {} },
                        ...(row.selectionProps),
                        modelValue: (row.isSelected),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_150));
                    (__VLS_ctx.enableRangeSelection ? rangeActivation.value.listeners : {});
                    let __VLS_154;
                    const __VLS_155 = {
                        /** @type {typeof __VLS_154.'update:modelValue'} */
                        'onUpdate:modelValue': (...[$event]) => {
                            void $event;
                            if (!!(row.type === 'spacer'))
                                throw 0;
                            if (!(row.selectionProps))
                                throw 0;
                            return (toggleRow(row, $event));
                            // @ts-ignore
                            [sizing, enableRangeSelection, rangeActivation,];
                        },
                    };
                    void __VLS_155;
                    var __VLS_152;
                    var __VLS_153;
                    // @ts-ignore
                    [];
                }
                if (row.expandProps) {
                    const __VLS_156 = GhostTableCell || GhostTableCell;
                    // @ts-ignore
                    const __VLS_157 = __VLS_asFunctionalComponent1(__VLS_156, new __VLS_156({
                        // @ts-ignore
                        ...(sizing.value?.cells.get(__VLS_unwrap(controlCount, {}) - 1)),
                    }));
                    const __VLS_158 = __VLS_157({
                        ...(sizing.value?.cells.get(__VLS_unwrap(controlCount, {}) - 1)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_157));
                    var __VLS_159;
                    const { default: __VLS_161 } = __VLS_nonNull(__VLS_159.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                        ...{ onClick: (row.toggleExpanded) },
                        'data-part': "expand-button",
                        ...(row.expandProps),
                    });
                    if (hasLayoutSlot('expandIndicator')) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            'aria-hidden': "true",
                            'data-part': "expand-indicator",
                        });
                        let __VLS_162;
                        /** @ts-ignore @type { | typeof CellContent} */
                        CellContent;
                        // @ts-ignore
                        const __VLS_163 = __VLS_asFunctionalComponent1(__VLS_162, new __VLS_162({
                            // @ts-ignore
                            render: (() => slots.value['expandIndicator']?.({ expanded: row.isExpanded, })),
                        }));
                        const __VLS_164 = __VLS_163({
                            render: (() => slots.value['expandIndicator']?.({
                                expanded: row.isExpanded,
                            })),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_163));
                    }
                    else {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            'aria-hidden': "true",
                            'data-part': "expand-glyph",
                        });
                        (row.isExpanded ? '▾' : '▸');
                    }
                    // @ts-ignore
                    [slots, sizing, controlCount,];
                }
                const __VLS_167 = __VLS_tryAsConstant((row.cells));
                for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_167))) {
                    const __VLS_168 = GhostTableCell || GhostTableCell;
                    // @ts-ignore
                    const __VLS_169 = __VLS_asFunctionalComponent1(__VLS_168, new __VLS_168({
                        // @ts-ignore
                        key: (cell.columnId), ...(sizing.value?.cells.get(cell.columnId)),
                    }));
                    const __VLS_170 = __VLS_169({
                        key: (cell.columnId),
                        ...(sizing.value?.cells.get(cell.columnId)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_169));
                    var __VLS_171;
                    const { default: __VLS_173 } = __VLS_nonNull(__VLS_171.slots);
                    let __VLS_174;
                    /** @ts-ignore @type { | typeof CellContent} */
                    CellContent;
                    // @ts-ignore
                    const __VLS_175 = __VLS_asFunctionalComponent1(__VLS_174, new __VLS_174({
                        // @ts-ignore
                        render: (() => renderCell(cell)),
                    }));
                    const __VLS_176 = __VLS_175({
                        render: (() => renderCell(cell)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_175));
                    // @ts-ignore
                    [sizing,];
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
                if (row.isExpanded) {
                    const __VLS_179 = GhostTableRow || GhostTableRow;
                    // @ts-ignore
                    const __VLS_180 = __VLS_asFunctionalComponent1(__VLS_179, new __VLS_179({
                        // @ts-ignore
                        ...(row.detailRowProps),
                    }));
                    const __VLS_181 = __VLS_180({
                        ...(row.detailRowProps),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_180));
                    var __VLS_182;
                    const { default: __VLS_184 } = __VLS_nonNull(__VLS_182.slots);
                    const __VLS_185 = GhostTableCell || GhostTableCell;
                    // @ts-ignore
                    const __VLS_186 = __VLS_asFunctionalComponent1(__VLS_185, new __VLS_185({
                        // @ts-ignore
                        colspan: (rendered.value.columnCount),
                    }));
                    const __VLS_187 = __VLS_186({
                        colspan: (rendered.value.columnCount),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_186));
                    var __VLS_188;
                    const { default: __VLS_190 } = __VLS_nonNull(__VLS_188.slots);
                    let __VLS_191;
                    /** @ts-ignore @type { | typeof CellContent} */
                    CellContent;
                    // @ts-ignore
                    const __VLS_192 = __VLS_asFunctionalComponent1(__VLS_191, new __VLS_191({
                        // @ts-ignore
                        render: (() => renderDetail(row)),
                    }));
                    const __VLS_193 = __VLS_192({
                        render: (() => renderDetail(row)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_192));
                    // @ts-ignore
                    [rendered,];
                    // @ts-ignore
                    [];
                }
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        if (rendered.value.foot) {
            let __VLS_196;
            /** @ts-ignore @type { | typeof TotalRow} */
            TotalRow;
            // @ts-ignore
            const __VLS_197 = __VLS_asFunctionalComponent1(__VLS_196, new __VLS_196({
                // @ts-ignore
                foot: (rendered.value.foot), sizing: (sizing.value), controls: (__VLS_unwrap(controlCount, {})),
            }));
            const __VLS_198 = __VLS_197({
                foot: (rendered.value.foot),
                sizing: (sizing.value),
                controls: (__VLS_unwrap(controlCount, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_197));
        }
        // @ts-ignore
        [rendered, rendered, sizing, controlCount,];
        // @ts-ignore
        [];
        if (table.value.enableMultiSort()) {
            const __VLS_201 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_202 = __VLS_asFunctionalComponent1(__VLS_201, new __VLS_201({
                // @ts-ignore
                dataPart: "sort-descriptions",
            }));
            const __VLS_203 = __VLS_202({
                dataPart: "sort-descriptions",
            }, ...__VLS_functionalComponentArgsRest(__VLS_202));
            var __VLS_204;
            const { default: __VLS_206 } = __VLS_nonNull(__VLS_204.slots);
            const __VLS_207 = __VLS_tryAsConstant((__VLS_unwrap(sortDescriptions, {})));
            for (const [description] of __VLS_vFor(__VLS_nonNull(__VLS_207))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (description.id),
                    key: (description.id),
                });
                (description.text);
                // @ts-ignore
                [table, sortDescriptions,];
            }
            // @ts-ignore
            [];
            const __VLS_208 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_209 = __VLS_asFunctionalComponent1(__VLS_208, new __VLS_208({
                // @ts-ignore
                dataPart: "sort-status", 'aria-live': "polite", 'aria-atomic': "true",
            }));
            const __VLS_210 = __VLS_209({
                dataPart: "sort-status",
                'aria-live': "polite",
                'aria-atomic': "true",
            }, ...__VLS_functionalComponentArgsRest(__VLS_209));
            var __VLS_211;
            const { default: __VLS_213 } = __VLS_nonNull(__VLS_211.slots);
            (__VLS_unwrap(sortAnnouncement, {}));
            // @ts-ignore
            [sortAnnouncement,];
        }
        if (__VLS_ctx.enableRangeSelection || table.value.querySelectionEnabled()) {
            const __VLS_214 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_215 = __VLS_asFunctionalComponent1(__VLS_214, new __VLS_214({
                // @ts-ignore
                dataPart: "selection-status", 'aria-live': "polite", 'aria-atomic': "true",
            }));
            const __VLS_216 = __VLS_215({
                dataPart: "selection-status",
                'aria-live': "polite",
                'aria-atomic': "true",
            }, ...__VLS_functionalComponentArgsRest(__VLS_215));
            var __VLS_217;
            const { default: __VLS_219 } = __VLS_nonNull(__VLS_217.slots);
            (__VLS_unwrap(selectionAnnouncement, {}));
            // @ts-ignore
            [table, enableRangeSelection, selectionAnnouncement,];
        }
        if (hasLayoutSlot('footer')) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "ghost-data-table-footer" },
                'data-part': "footer",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-data-table-footer']} */ ;
            let __VLS_220;
            /** @ts-ignore @type { | typeof CellContent} */
            CellContent;
            // @ts-ignore
            const __VLS_221 = __VLS_asFunctionalComponent1(__VLS_220, new __VLS_220({
                // @ts-ignore
                render: (() => slots.value['footer']?.(__VLS_unwrap(footerSlotProps, {}))),
            }));
            const __VLS_222 = __VLS_221({
                render: (() => slots.value['footer']?.(__VLS_unwrap(footerSlotProps, {}))),
            }, ...__VLS_functionalComponentArgsRest(__VLS_221));
        }
        // @ts-ignore
        [slots, footerSlotProps,];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
