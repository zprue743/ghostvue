import { computed, h, onMounted, ref, shallowRef, useTemplateRef } from 'vue';
import { GhostButton, GhostDataTable, GhostDataTablePreset, GhostPagination, defineDataTableColumns, useGhostDataTableServerRequest, } from '@ghostvue/themes';
/*
 * The full OWASP prefix list, including the full-width forms some
 * spreadsheets also read as formula starters.
 */
const FORMULA_START = new Set([
    '=',
    '+',
    '-',
    '@',
    '\t',
    '\r',
    '\n',
    '＝',
    '＋',
    '－',
    '＠',
]);
/** Applies to text from strings only: numbers such as `-3` are data. */
function guardFormula(text) {
    return FORMULA_START.has(text.charAt(0)) ? `'${text}` : text;
}
/** RFC 4180 quoting, only when a field needs it. */
function quoteField(field) {
    return /[",\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
}
/**
 * The raw accessor value as cell text (not the formatted screen text), so a
 * spreadsheet can sort and sum it. Objects throw instead of writing
 * `[object Object]`: give such a column a `text` option.
 */
function cellText(value, columnId) {
    if (value === undefined || value === null)
        return '';
    if (typeof value === 'string')
        return guardFormula(value);
    if (typeof value === 'number')
        return Number.isFinite(value) ? String(value) : '';
    if (typeof value === 'bigint' || typeof value === 'boolean') {
        return String(value);
    }
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? '' : value.toISOString();
    }
    throw new TypeError(`CSV export: column "${columnId}" has a value with no text form. Give it a \`text\` export option.`);
}
function nonEmpty(text) {
    return text === '' ? undefined : text;
}
/**
 * The file's columns, in the renderer's order. `rendered` is the same array
 * the app passes to the renderer's `columns` prop, or `undefined` when the
 * renderer has none (every root column, in root order). Columns without an
 * accessor are left out unless their option gives `text`.
 *
 * @throws When an option key names no root column, so a renamed column fails
 * the app's tests instead of silently leaving the file, or when
 * `include: true` is set on a column with nothing to write.
 */
export function csvColumns(rootColumns, rendered, options = {}) {
    // The last definition wins for a repeated id, as in the renderer's lookup.
    const byId = new Map(rootColumns.map((column) => [column.id, column]));
    for (const key of Object.keys(options)) {
        if (!byId.has(key)) {
            throw new Error(`CSV export: the option "${key}" names no column.`);
        }
    }
    const files = [];
    for (const { id } of rendered ?? rootColumns) {
        // Skipped, as the renderer skips an id it cannot find.
        const column = byId.get(id);
        if (!column)
            continue;
        const option = options[id];
        if (option?.include === false)
            continue;
        // An empty header falls through to the next default, as on screen.
        const header = nonEmpty(option?.header) ?? nonEmpty(column.header) ?? column.id;
        const { text } = option ?? {};
        if (text) {
            files.push({ header, cell: (row) => guardFormula(text(row)) });
            continue;
        }
        const { accessorFn, accessorKey } = column;
        if (accessorFn) {
            files.push({
                header,
                cell: (row, index) => cellText(accessorFn(row, index), id),
            });
        }
        else if (accessorKey !== undefined) {
            files.push({ header, cell: (row) => cellText(row[accessorKey], id) });
        }
        else if (option?.include === true) {
            throw new Error(`CSV export: the column "${id}" has no accessor and no \`text\` option, so it has nothing to write.`);
        }
    }
    return files;
}
/**
 * A header record plus one record per row, every record ending in CRLF
 * (including the last). The download step adds the UTF-8 byte order mark.
 */
export function toCsv(rows, columns) {
    const record = (fields) => `${fields.map(quoteField).join(',')}\r\n`;
    return (record(columns.map((column) => guardFormula(column.header))) +
        rows
            .map((row, index) => record(columns.map((column) => column.cell(row, index))))
            .join(''));
}
function records(count) {
    return count === 1 ? 'record' : 'records';
}
/**
 * The polite status after an export. Checked from the most specific case
 * down: refusal, drift in a query selection, a partial `ids` result, an
 * empty file, then success.
 */
export function exportStatusText(request, response) {
    if (!response.ok)
        return `Export failed: ${response.reason}`;
    const exported = response.records.length;
    if ('excludeIds' in request && request.expectedCountExact) {
        // The counts are a drift check only: the file is written either way.
        const expected = request.expectedCount - request.excludeIds.length;
        if (exported !== expected) {
            return `Exported ${String(exported)} ${records(exported)}. ${String(expected)} ${expected === 1 ? 'was' : 'were'} selected when you chose all matching.`;
        }
    }
    if ('ids' in request && response.omitted > 0) {
        const sent = request.ids.length;
        const { omitted } = response;
        return `Exported ${String(exported)} of ${String(sent)} selected ${records(sent)}. ${String(omitted)} ${omitted === 1 ? 'is' : 'are'} no longer available.`;
    }
    if (exported === 0)
        return 'Exported 0 records. The file has only the header.';
    return `Exported ${String(exported)} ${records(exported)}.`;
}
const OWNERS = ['Avery', 'Bo', 'Chen', 'Dia', 'Eli'];
/** Records that exercise quoting, the formula guard, line feeds and UTF-8. */
const SPECIAL = {
    7: { owner: 'Avery', title: 'Fix export, then retry' },
    31: { owner: 'Bo', title: 'Review "Open issues" label' },
    58: { owner: 'Chen', title: 'Follow up on print preview' },
    92: { owner: 'Dia', title: 'Check date headings' },
    120: { owner: 'Zoe', title: '=HYPERLINK("http://example.test","Open")' },
    121: { title: '-1 day offset in due dates' },
    122: { title: 'Line one\nline two' },
    124: { owner: null, title: 'Triage unowned import — batch 2' },
};
function createIssues() {
    return Array.from({ length: 260 }, (_, index) => {
        const number = index + 1;
        return {
            number,
            owner: OWNERS[index % OWNERS.length] ?? null,
            title: `Issue ${String(number)}`,
            status: number <= 240 ? 'open' : 'closed',
            internalNotes: `note ${String(number)}`,
            ...SPECIAL[number],
        };
    });
}
function matchesFilter(issue, filter) {
    for (const { id, value } of filter.columnFilters) {
        if (id === 'status' && issue.status !== value)
            return false;
    }
    const search = typeof filter.globalFilter === 'string'
        ? filter.globalFilter.trim().toLowerCase()
        : '';
    if (!search)
        return true;
    return [issue.owner ?? '', issue.title].some((text) => text.toLowerCase().includes(search));
}
function sortValue(issue, id) {
    if (id === 'owner')
        return issue.owner;
    if (id === 'title')
        return issue.title;
    if (id === 'status')
        return issue.status;
    return issue.number;
}
/**
 * Table pages and exports share one order: the sort in priority order, then
 * `number` ascending as the tiebreaker. Strings compare by UTF-16 code unit
 * (not locale) and `null` sorts last.
 */
function sortIssues(issues, sorting) {
    return [...issues].sort((a, b) => {
        for (const { id, desc } of sorting) {
            const left = sortValue(a, id);
            const right = sortValue(b, id);
            if (left === right)
                continue;
            if (left === null)
                return 1;
            if (right === null)
                return -1;
            const order = left < right ? -1 : 1;
            return desc ? -order : order;
        }
        return a.number - b.number;
    });
}
export function createIssueServer(options = {}) {
    const { latency = 0, maxRecords = Number.POSITIVE_INFINITY } = options;
    let issues = createIssues();
    function respond(answer) {
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve(answer());
            }, latency);
        });
    }
    return {
        fetchPage(query) {
            return respond(() => {
                const matching = sortIssues(issues.filter((issue) => matchesFilter(issue, {
                    columnFilters: query.columnFilters,
                    globalFilter: query.globalFilter,
                })), query.sorting);
                const { pageIndex, pageSize } = query.pagination;
                const start = (pageIndex - 1) * pageSize;
                return {
                    rows: matching.slice(start, start + pageSize),
                    total: matching.length,
                };
            });
        },
        exportRecords(request) {
            return respond(() => {
                let found;
                let omitted = 0;
                if ('ids' in request) {
                    // Wherever each listed id is in the table's pages. Ids that no
                    // longer exist are counted, not reported one by one.
                    const wanted = new Set(request.ids);
                    found = issues.filter((issue) => wanted.has(issue.number));
                    omitted = wanted.size - found.length;
                }
                else {
                    // A filtered export has no exclusions.
                    const excluded = new Set('excludeIds' in request ? request.excludeIds : []);
                    const { filter } = request;
                    found = issues.filter((issue) => matchesFilter(issue, filter) && !excluded.has(issue.number));
                }
                if (found.length > maxRecords) {
                    return {
                        ok: false,
                        reason: `More than ${String(maxRecords)} records match. Narrow the filter.`,
                    };
                }
                // Copies, so the page can never edit the server's records.
                const sorted = sortIssues(found, request.sorting).map((issue) => ({
                    ...issue,
                }));
                return { ok: true, records: sorted, omitted };
            });
        },
        deleteIssue(number) {
            return respond(() => {
                issues = issues.filter((issue) => issue.number !== number);
            });
        },
    };
}
export default {};
const { defineProps, withDefaults, } = {};
const __VLS_export = await (async () => {
    const props = withDefaults(defineProps(), { latency: 300 });
    // One server per instance: deleting issue 58 here touches no other demo.
    const server = createIssueServer({ latency: props.latency });
    const helper = defineDataTableColumns();
    const ownerColumn = helper.accessorKey('owner', { header: 'Owner' });
    const titleColumn = helper.accessorKey('title', { header: 'Title' });
    /*
     * The app's full column set. This view renders only Owner and Title, and the
     * file follows the rendered array: Number, Status and Internal notes are
     * hidden here, and Actions has no accessor, so none of them are exported.
     */
    const columns = [
        helper.accessorKey('number', { header: 'Number' }),
        ownerColumn,
        titleColumn,
        helper.accessorKey('status', { header: 'Status' }),
        helper.accessorKey('internalNotes', { header: 'Internal notes' }),
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => h('button', { type: 'button' }, `Open issue ${String(row.number)}`),
        },
    ];
    const rendered = [ownerColumn, titleColumn];
    const fileColumns = csvColumns(columns, rendered);
    const table = useTemplateRef('issueTable');
    const request = useGhostDataTableServerRequest();
    const data = shallowRef([]);
    const rowCount = ref(0);
    const rowCountExact = ref(true);
    const loading = ref(true);
    const sorting = ref([{ id: 'number', desc: false }]);
    const columnFilters = ref([
        { id: 'status', value: 'open' },
    ]);
    const globalFilter = ref('');
    const selection = ref({ mode: 'ids', ids: [] });
    const exporting = ref(null);
    const exportStatus = ref('');
    const deleted = ref(false);
    async function onStateChange({ requestId, query, }) {
        request.begin(requestId);
        loading.value = true;
        const page = await server.fetchPage(query);
        if (!request.isLatest(requestId))
            return;
        data.value = page.rows;
        rowCount.value = page.total;
        loading.value = false;
    }
    onMounted(() => {
        // The first page loads through stateChange, so a query is committed before
        // the first export.
        table.value?.retry();
    });
    function countPrefix(kind) {
        if (kind === 'atLeast')
            return 'at least ';
        if (kind === 'estimate')
            return 'about ';
        return '';
    }
    const filteredLabel = computed(() => `Export filtered (${rowCountExact.value ? '' : 'about '}${String(rowCount.value)})`);
    /*
     * The live count from the table, never the frozen `matchCount`. Before the
     * template ref is set (first render, server rendering) nothing is selected.
     */
    const selectedLabel = computed(() => {
        const count = table.value?.selectedCount ?? 0;
        const kind = table.value?.selectedCountKind ?? 'exact';
        return `Export selected (${countPrefix(kind)}${String(count)})`;
    });
    /*
     * A query selection is never empty here: its count is a lower bound or an
     * estimate, so the server's answer decides (an empty answer downloads a
     * header-only file).
     */
    const nothingSelected = computed(() => selection.value.mode === 'ids' && selection.value.ids.length === 0);
    /** Active filters only, dates as ISO strings, an empty search as `null`. */
    function exportFilter() {
        const search = globalFilter.value;
        return {
            columnFilters: columnFilters.value
                .filter(({ value }) => value !== undefined && value !== null && value !== '')
                .map(({ id, value }) => ({
                id,
                value: value instanceof Date ? value.toISOString() : value,
            })),
            globalFilter: search === undefined || search === '' ? null : search,
        };
    }
    function selectedRequest(current) {
        const order = [...sorting.value];
        // Branch on the mode: a query selection is a description, never a list.
        if (current.mode === 'ids') {
            return { scope: 'selected', ids: [...current.ids], sorting: order };
        }
        return {
            scope: 'selected',
            filter: current.query,
            excludeIds: [...current.excludedIds],
            expectedCount: current.matchCount,
            expectedCountExact: current.matchCountExact,
            ...(current.queryKey === undefined ? {} : { queryKey: current.queryKey }),
            sorting: order,
        };
    }
    /*
     * Runs only in a click handler, so server rendering never touches `document`
     * or `URL`. The byte order mark lets spreadsheet apps that guess the encoding
     * read UTF-8 text such as an em dash.
     */
    function download(fileName, csv) {
        const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.append(link);
        link.click();
        link.remove();
        // Some browsers read the URL after `click()` returns; revoke it later.
        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 10_000);
    }
    async function runExport(scope) {
        if (exporting.value)
            return;
        // Read when the action is pressed: the committed sort, filters and selection.
        const body = scope === 'filtered'
            ? {
                scope: 'filtered',
                filter: exportFilter(),
                sorting: [...sorting.value],
            }
            : selectedRequest(selection.value);
        exporting.value = scope;
        exportStatus.value = '';
        try {
            const response = await server.exportRecords(body);
            exportStatus.value = exportStatusText(body, response);
            if (response.ok) {
                download(`issues-${scope}.csv`, toCsv(response.records, fileColumns));
            }
        }
        finally {
            exporting.value = null;
        }
    }
    async function deleteIssue58() {
        if (deleted.value)
            return;
        deleted.value = true;
        await server.deleteIssue(58);
        // The selection is kept: issue 58 stays selected but no longer exists.
        table.value?.retry();
    }
    const __VLS_defaults = { latency: 300 };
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
        __VLS_withDotValue(deleted, {});
        __VLS_withDotValue(exporting, {});
        void {};
        /** @type {__VLS_StyleScopedClasses['issue-export']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "issue-export" },
        });
        /** @type {__VLS_StyleScopedClasses['issue-export']} */ ;
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline", 'aria-disabled': (deleted.value ? 'true' : undefined),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            size: "sm",
            tone: "neutral",
            variant: "outline",
            'aria-disabled': (deleted.value ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (deleteIssue58),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [deleted,];
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
        GhostDataTable;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            ...{ 'onStateChange': {} }, ref: "issueTable", sorting: (__VLS_unwrap(sorting, {})), columnFilters: (__VLS_unwrap(columnFilters, {})), globalFilter: (__VLS_unwrap(globalFilter, {})), selection: (__VLS_unwrap(selection, {})), data: (__VLS_unwrap(data, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.number), rowCount: (__VLS_unwrap(rowCount, {})), rowCountExact: (__VLS_unwrap(rowCountExact, {})), defaultPagination: ({ pageIndex: 1, pageSize: 25 }), loading: (__VLS_unwrap(loading, {})), manualPagination: true, manualFiltering: true, manualSorting: true, enableRowSelection: true, enableQuerySelection: true, size: "sm", variant: "card", 'aria-label': "Open issues",
        }));
        const __VLS_10 = __VLS_9({
            ...{ 'onStateChange': {} },
            ref: "issueTable",
            sorting: (__VLS_unwrap(sorting, {})),
            columnFilters: (__VLS_unwrap(columnFilters, {})),
            globalFilter: (__VLS_unwrap(globalFilter, {})),
            selection: (__VLS_unwrap(selection, {})),
            data: (__VLS_unwrap(data, {})),
            columns: (__VLS_unwrap(columns, {})),
            getRowId: ((row) => row.number),
            rowCount: (__VLS_unwrap(rowCount, {})),
            rowCountExact: (__VLS_unwrap(rowCountExact, {})),
            defaultPagination: ({ pageIndex: 1, pageSize: 25 }),
            loading: (__VLS_unwrap(loading, {})),
            manualPagination: true,
            manualFiltering: true,
            manualSorting: true,
            enableRowSelection: true,
            enableQuerySelection: true,
            size: "sm",
            variant: "card",
            'aria-label': "Open issues",
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        let __VLS_13;
        const __VLS_14 = {
            /** @type {typeof __VLS_13.stateChange} */
            onStateChange: (onStateChange),
        };
        void __VLS_14;
        var __VLS_11;
        var __VLS_12;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
        GhostDataTablePreset;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            columns: (__VLS_unwrap(rendered, {})), layoutSlots: (['toolbarEnd', 'bulkActions', 'footer']), searchLabel: "Search issues", containHorizontal: true, scrollLabel: "Open issues table", emptyTitle: "No issues", emptyHeadingLevel: (2), selectAllLabel: "Select all issues on this page", rowSelectionLabel: ((rowId) => `Select issue ${String(rowId)}`),
        }));
        const __VLS_18 = __VLS_17({
            columns: (__VLS_unwrap(rendered, {})),
            layoutSlots: (['toolbarEnd', 'bulkActions', 'footer']),
            searchLabel: "Search issues",
            containHorizontal: true,
            scrollLabel: "Open issues table",
            emptyTitle: "No issues",
            emptyHeadingLevel: (2),
            selectAllLabel: "Select all issues on this page",
            rowSelectionLabel: ((rowId) => `Select issue ${String(rowId)}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        var __VLS_19;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
        {
            const { toolbarEnd: __VLS_22 } = __VLS_nonNull(__VLS_19.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "issue-export__actions" },
            });
            /** @type {__VLS_StyleScopedClasses['issue-export__actions']} */ ;
            let __VLS_23;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "outline", loading: (exporting.value === 'filtered'), disabled: (exporting.value === 'selected'),
            }));
            const __VLS_25 = __VLS_24({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "outline",
                loading: (exporting.value === 'filtered'),
                disabled: (exporting.value === 'selected'),
            }, ...__VLS_functionalComponentArgsRest(__VLS_24));
            let __VLS_28;
            const __VLS_29 = {
                /** @type {typeof __VLS_28.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (runExport('filtered'));
                    // @ts-ignore
                    [sorting, columnFilters, globalFilter, selection, data, columns, rowCount, rowCountExact, loading, rendered, exporting, exporting,];
                },
            };
            void __VLS_29;
            var __VLS_26;
            var __VLS_27;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_26.slots);
            (__VLS_unwrap(filteredLabel, {}));
            // @ts-ignore
            [filteredLabel,];
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "outline", loading: (exporting.value === 'selected'), disabled: (exporting.value === 'filtered' || __VLS_unwrap(nothingSelected, {})),
            }));
            const __VLS_33 = __VLS_32({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "outline",
                loading: (exporting.value === 'selected'),
                disabled: (exporting.value === 'filtered' || __VLS_unwrap(nothingSelected, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_32));
            let __VLS_36;
            const __VLS_37 = {
                /** @type {typeof __VLS_36.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (runExport('selected'));
                    // @ts-ignore
                    [exporting, exporting, nothingSelected,];
                },
            };
            void __VLS_37;
            var __VLS_34;
            var __VLS_35;
            const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
            (__VLS_unwrap(selectedLabel, {}));
            // @ts-ignore
            [selectedLabel,];
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                role: "status",
                ...{ class: "issue-export__status" },
                'data-testid': "export-status",
            });
            /** @type {__VLS_StyleScopedClasses['issue-export__status']} */ ;
            (__VLS_unwrap(exportStatus, {}));
            // @ts-ignore
            [exportStatus,];
        }
        {
            const { bulkActions: __VLS_39 } = __VLS_nonNull(__VLS_19.slots);
            const [{ selection: current, selectedCount, selectedCountKind, canSelectAllMatching, selectAllMatching, clearSelection, }] = __VLS_vSlot(__VLS_nonNull(__VLS_39));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-testid': "selected-count",
            });
            (countPrefix(selectedCountKind));
            (selectedCount);
            let __VLS_40;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline", dataTestid: "selection-scope",
            }));
            const __VLS_42 = __VLS_41({
                ...{ 'onClick': {} },
                size: "sm",
                tone: "neutral",
                variant: "outline",
                dataTestid: "selection-scope",
            }, ...__VLS_functionalComponentArgsRest(__VLS_41));
            let __VLS_45;
            const __VLS_46 = {
                /** @type {typeof __VLS_45.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (current.mode === 'ids' && canSelectAllMatching
                        ? selectAllMatching()
                        : clearSelection());
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_46;
            var __VLS_43;
            var __VLS_44;
            const { default: __VLS_47 } = __VLS_nonNull(__VLS_43.slots);
            (current.mode === 'ids' && canSelectAllMatching
                ? `Select all ${String(__VLS_unwrap(rowCount, {}))} open issues`
                : 'Clear selection');
            // @ts-ignore
            [rowCount,];
            // @ts-ignore
            [];
        }
        {
            const { footer: __VLS_48 } = __VLS_nonNull(__VLS_19.slots);
            const [{ pagination: page, pageCount, rowCount: total, setPageIndex, }] = __VLS_vSlot(__VLS_nonNull(__VLS_48));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (total);
            (total === 1 ? 'issue' : 'issues');
            let __VLS_49;
            /** @ts-ignore @type { | typeof GhostPagination} */
            GhostPagination;
            // @ts-ignore
            const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, size: "sm", modelValue: (page.pageIndex), pageCount: (pageCount), 'aria-label': "Open issues pages",
            }));
            const __VLS_51 = __VLS_50({
                ...{ 'onUpdate:modelValue': {} },
                size: "sm",
                modelValue: (page.pageIndex),
                pageCount: (pageCount),
                'aria-label': "Open issues pages",
            }, ...__VLS_functionalComponentArgsRest(__VLS_50));
            let __VLS_54;
            const __VLS_55 = {
                /** @type {typeof __VLS_54.'update:modelValue'} */
                'onUpdate:modelValue': (setPageIndex),
            };
            void __VLS_55;
            var __VLS_52;
            var __VLS_53;
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return (await import('vue')).defineComponent({
        __typeProps: {},
        props: {},
    });
})();
