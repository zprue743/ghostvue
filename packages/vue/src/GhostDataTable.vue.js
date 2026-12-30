import { isGlobalFilterColumn } from '@ghostvue/core/table';
import { computed, provide, shallowRef, watch } from 'vue';
import { useDataTableSlotBindings } from './data-table-slot-bindings';
import { ghostDataTableContextKey, } from './ghost-data-table-table';
import { getDataTableSelectionAnnouncementContext, useGhostDataTable, } from './use-ghost-data-table';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Renderless root (ADR 0014 option A): no wrapper element, so consumers keep
     * a native <table> built from GhostTable* parts with native tab order and no
     * grid keyboard model. Attributes have no element to land on; the accessible
     * name is an explicit prop forwarded through `tableRootProps`.
     */
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        manualSorting: false,
        manualFiltering: false,
        manualPagination: false,
        enablePagination: true,
        enableRowSelection: false,
        enableRowExpansion: false,
        allowMultipleExpanded: true,
        loading: false,
        disabled: false,
        enableMultiSort: false,
        enableQuerySelection: false,
        rowCountExact: true,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    /*
     * Live-region source (spec "Polite live-region announcement"). Only the
     * `update:sorting` writer records entries, and the composable calls it for
     * actions only, so defaultSorting, SSR, and controlled prop updates such as
     * URL hydration never announce.
     */
    const sortAnnouncementEntries = shallowRef(undefined);
    function toAnnouncementEntries(sorting) {
        return sorting.map((entry, index) => {
            const header = props.columns.find((column) => column.id === entry.id)?.header;
            return {
                columnId: entry.id,
                label: header === undefined || header === '' ? entry.id : header,
                direction: entry.desc ? 'desc' : 'asc',
                priority: index + 1,
            };
        });
    }
    const table = useGhostDataTable({
        data: () => props.data,
        columns: () => props.columns,
        getRowId: (row, index) => props.getRowId(row, index),
        manualSorting: () => props.manualSorting,
        manualFiltering: () => props.manualFiltering,
        manualPagination: () => props.manualPagination,
        // `rowCount` is documented as required with `manualPagination`. Without it
        // the composable's own runtime fallback (the loaded page length) applies;
        // passing it explicitly keeps the option type honest without a cast.
        rowCount: () => props.rowCount ?? props.data.length,
        pageCount: () => props.pageCount,
        enablePagination: () => props.enablePagination,
        enableRowSelection: () => props.enableRowSelection,
        enableRowExpansion: () => props.enableRowExpansion,
        allowMultipleExpanded: () => props.allowMultipleExpanded,
        loading: () => props.loading,
        disabled: () => props.disabled,
        enableMultiSort: () => props.enableMultiSort,
        maxMultiSortColCount: () => props.maxMultiSortColCount,
        sorting: () => props.sorting,
        defaultSorting: () => props.defaultSorting,
        columnFilters: () => props.columnFilters,
        defaultColumnFilters: () => props.defaultColumnFilters,
        globalFilter: () => props.globalFilter,
        defaultGlobalFilter: () => props.defaultGlobalFilter,
        pagination: () => props.pagination,
        defaultPagination: () => props.defaultPagination,
        selectedRowIds: () => props.selectedRowIds,
        defaultSelectedRowIds: () => props.defaultSelectedRowIds,
        expandedRowIds: () => props.expandedRowIds,
        defaultExpandedRowIds: () => props.defaultExpandedRowIds,
        enableQuerySelection: () => props.enableQuerySelection,
        selection: () => props.selection,
        defaultSelection: () => props.defaultSelection,
        rowCountExact: () => props.rowCountExact,
        onSortingChange: (next) => {
            sortAnnouncementEntries.value = toAnnouncementEntries(next);
            emit('update:sorting', next);
        },
        onColumnFiltersChange: (next) => {
            emit('update:columnFilters', next);
        },
        onGlobalFilterChange: (next) => {
            emit('update:globalFilter', next);
        },
        onPaginationChange: (next) => {
            emit('update:pagination', next);
        },
        onSelectedRowIdsChange: (next) => {
            emit('update:selectedRowIds', next);
        },
        onExpandedRowIdsChange: (next) => {
            emit('update:expandedRowIds', next);
        },
        onSelectionChange: (next) => {
            emit('update:selection', next);
        },
        onStateChange: (payload) => {
            emit('stateChange', payload);
        },
    });
    /*
     * The recorded entries speak only while they still describe the table's
     * sorting. After an external change (Browser Back, a parent reset, or a
     * parent that rejects the update) the region empties, so repeating the same
     * action later changes its text and is announced again. A v-model echo
     * matches and keeps the text.
     */
    const currentSortAnnouncementEntries = computed(() => {
        const entries = sortAnnouncementEntries.value;
        if (!entries)
            return undefined;
        const sorting = table.query.value.sorting;
        const matches = entries.length === sorting.length &&
            entries.every((entry, index) => {
                const sort = sorting[index];
                return (entry.columnId === sort?.id &&
                    (entry.direction === 'desc') === sort.desc);
            });
        return matches ? entries : undefined;
    });
    // Discard a mismatch for good, so Browser Forward to the announced state
    // stays silent instead of bringing the old text back.
    watch(currentSortAnnouncementEntries, (current) => {
        if (current === undefined)
            sortAnnouncementEntries.value = undefined;
    });
    // useId-based, so detail row ids (and `aria-controls`) match across SSR and
    // hydration.
    const baseId = useGhostId('ghost-data-table');
    /*
     * Set by a GhostDataTableViewport in its setup. The root's slot has already
     * rendered by then, so on the server and in the first client render the
     * root's own bindings keep their no-viewport values; the viewport renders
     * its content from the same bindings after registering.
     */
    const viewport = shallowRef();
    const slotProps = useDataTableSlotBindings(table, {
        columns: () => props.columns,
        baseId,
        ariaLabel: () => props.ariaLabel,
        ariaLabelledby: () => props.ariaLabelledby,
        isMultiSortEvent: () => props.isMultiSortEvent,
        sortAnnouncementEntries: () => currentSortAnnouncementEntries.value,
        virtualPositions: () => viewport.value?.positions(),
        virtualWindow: () => viewport.value?.window(),
    });
    // Rendering children (GhostDataTableTable, GhostDataTablePreset) read the same bindings as the
    // default slot, so manual and default rendering cannot drift apart.
    provide(ghostDataTableContextKey, {
        withBindings: (read) => read(slotProps.value, table.getPrePaginationRowModel),
        globalFilter: () => table.globalFilter.value,
        setGlobalFilter: table.setGlobalFilter,
        rowSelectionEnabled: () => table.rowSelectionEnabled.value,
        selectedRowIds: () => table.selectedRowIds.value,
        resetRowSelection: table.resetRowSelection,
        rowExpansionEnabled: () => table.rowExpansionEnabled.value,
        disabled: () => table.disabled.value,
        hasGlobalFilterColumns: () => props.columns.some(isGlobalFilterColumn),
        enableMultiSort: () => table.enableMultiSort.value,
        // Multi-sort queries carry exactly the honored entries.
        sortCount: () => table.query.value.sorting.length,
        sortAnnouncementEntries: () => currentSortAnnouncementEntries.value,
        querySelectionEnabled: () => props.enableQuerySelection,
        selectionAnnouncementContext: () => getDataTableSelectionAnnouncementContext(table),
        registerViewport: (registration) => {
            viewport.value = registration;
            return () => {
                if (viewport.value === registration)
                    viewport.value = undefined;
            };
        },
        rowModel: () => table.getRowModel(),
        isRowExpanded: (rowId) => table.isRowExpanded(rowId),
        query: () => table.query.value,
        data: () => props.data,
        columns: () => props.columns,
        ariaLabel: () => props.ariaLabel,
        ariaLabelledby: () => props.ariaLabelledby,
    });
    let __VLS_exposed;
    defineExpose({
        toggleAllRowsSelected: table.toggleAllRowsSelected,
        toggleRowSelected: table.toggleRowSelected,
        toggleRowExpanded: table.toggleRowExpanded,
        resetRowSelection: table.resetRowSelection,
        retry: table.retry,
        setSorting: table.setSorting,
        toggleSorting: table.toggleSorting,
        clearSorting: table.clearSorting,
        setGlobalFilter: table.setGlobalFilter,
        setColumnFilter: table.setColumnFilter,
        setColumnFilters: table.setColumnFilters,
        setPagination: table.setPagination,
        setPageIndex: table.setPageIndex,
        setPageSize: table.setPageSize,
        getRowModel: table.getRowModel,
        getPrePaginationRowModel: table.getPrePaginationRowModel,
        getSelectedRowModel: table.getSelectedRowModel,
        isRowSelected: table.isRowSelected,
        selectAllMatching: table.selectAllMatching,
        // Getters, so reads through a template ref stay reactive.
        get selection() {
            return table.selection.value;
        },
        get selectedCount() {
            return table.selectedCount.value;
        },
        get selectedCountKind() {
            return table.selectedCountKind.value;
        },
        get canSelectAllMatching() {
            return table.canSelectAllMatching.value;
        },
        get headerSelectionState() {
            return table.headerSelectionState.value;
        },
        get selectionAnnouncement() {
            return table.selectionAnnouncement.value;
        },
    });
    const __VLS_defaults = {
        manualSorting: false,
        manualFiltering: false,
        manualPagination: false,
        enablePagination: true,
        enableRowSelection: false,
        enableRowExpansion: false,
        allowMultipleExpanded: true,
        loading: false,
        disabled: false,
        enableMultiSort: false,
        enableQuerySelection: false,
        rowCountExact: true,
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({
            ...(__VLS_unwrap(slotProps, {})),
        });
        // @ts-ignore
        [slotProps,];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
