import '@ghostvue/themes/recipes/data-grid.css';
import { computed, ref } from 'vue';
import { GhostDataGrid, } from '@ghostvue/vue';
// The app owns ordering: rows are kept sorted by estimate, then name.
function byEstimate(rows) {
    return [...rows].sort((a, b) => a.estimate - b.estimate || a.name.localeCompare(b.name));
}
const tasks = ref(byEstimate([
    { id: 'design', name: 'Design', owner: 'Ana', estimate: 2 },
    { id: 'build', name: 'Build', owner: 'Ben', estimate: 3 },
    { id: 'test', name: 'Test', owner: 'Cy', estimate: 5 },
]));
const cellErrors = ref([]);
// Estimates on their way to the server, as typed, by row ID.
const saving = ref(new Map());
const lastSaved = ref('');
// Application state outside the grid: the grid never reads or changes it.
const selectedId = ref('design');
const selected = computed(() => tasks.value.find((task) => task.id === selectedId.value));
const columns = [
    { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
    { id: 'owner', header: 'Owner', accessorKey: 'owner' },
    {
        id: 'estimate',
        header: 'Estimate',
        accessorKey: 'estimate',
        // An accepted save changes the cell's value, and that discards a draft open
        // in the cell. Lock only this cell until its save settles, so nobody types
        // a newer estimate that the older save would throw away.
        editable: (_task, rowId) => !saving.value.has(rowId),
        editorInputMode: 'numeric',
        cell: ({ row, rowId }) => {
            const draft = saving.value.get(rowId);
            return draft === undefined
                ? String(row.estimate)
                : `${String(row.estimate)}, saving ${draft}`;
        },
    },
];
// Stands in for a server: a sprint holds at most 20 days per task.
async function saveEstimate(estimate) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return estimate > 20
        ? { ok: false, reason: 'a task can take at most 20 days.' }
        : { ok: true };
}
function setError(request, message) {
    cellErrors.value = cellErrors.value.filter((error) => error.rowId !== request.rowId || error.columnId !== request.columnId);
    if (message) {
        cellErrors.value = [
            ...cellErrors.value,
            { rowId: request.rowId, columnId: request.columnId, message },
        ];
    }
}
async function onEditRequest(request) {
    if (request.columnId !== 'estimate')
        return;
    const { rowId } = request;
    const task = tasks.value.find((candidate) => candidate.id === rowId);
    if (!task)
        return;
    setError(request, null);
    const draft = request.draftText.trim();
    const estimate = Number(draft);
    if (!Number.isInteger(estimate) || estimate < 1) {
        setError(request, `${task.name} estimate not saved: enter a whole number of days.`);
        return;
    }
    // Set before the first await: the locked cell is what keeps one save per
    // cell in flight. Other cells stay editable and save on their own.
    saving.value.set(rowId, draft);
    let result;
    try {
        result = await saveEstimate(estimate);
    }
    catch {
        result = { ok: false, reason: 'the server could not be reached.' };
    }
    saving.value.delete(rowId);
    if (!result.ok) {
        // Rejection: data is untouched, so the cell keeps its saved value.
        setError(request, `${task.name} estimate not saved: ${result.reason}`);
        return;
    }
    // Acceptance: a new array in a new order, built from the rows as they are
    // now, because other saves may have finished first. Focus and an open draft
    // follow the row ID.
    tasks.value = byEstimate(tasks.value.map((candidate) => candidate.id === rowId ? { ...candidate, estimate } : candidate));
    lastSaved.value = `${task.name}: ${String(estimate)} days`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selected, {});
    __VLS_withDotValue(lastSaved, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "estimate-editor ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['estimate-editor']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
        value: (__VLS_unwrap(selectedId, {})),
    });
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(tasks, {})));
    for (const [task] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
            key: (task.id),
            value: (task.id),
        });
        (task.name);
        // @ts-ignore
        [selectedId, tasks,];
    }
    let __VLS_1;
    /** @ts-ignore @type { | typeof GhostDataGrid | typeof GhostDataGrid} */
    GhostDataGrid;
    // @ts-ignore
    const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, 'aria-label': "Sprint tasks", data: (__VLS_unwrap(tasks, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((task) => task.id), cellErrors: (__VLS_unwrap(cellErrors, {})),
    }));
    const __VLS_3 = __VLS_2({
        ...{ 'onEditRequest': {} },
        'aria-label': "Sprint tasks",
        data: (__VLS_unwrap(tasks, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((task) => task.id),
        cellErrors: (__VLS_unwrap(cellErrors, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_2));
    let __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_6.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_7;
    var __VLS_4;
    var __VLS_5;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_4.slots);
    {
        const { empty: __VLS_9 } = __VLS_nonNull(__VLS_4.slots);
        // @ts-ignore
        [tasks, columns, cellErrors,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        'aria-label': "Task details",
        ...{ class: "estimate-editor-details" },
    });
    /** @type {__VLS_StyleScopedClasses['estimate-editor-details']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (selected.value?.name);
    (selected.value?.owner);
    (selected.value?.estimate);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    if (lastSaved.value) {
        (lastSaved.value);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "button",
    });
    // @ts-ignore
    [selected, selected, selected, lastSaved, lastSaved,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
