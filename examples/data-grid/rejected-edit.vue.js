import { ref } from 'vue';
import { GhostDataGrid, } from '@ghostvue/vue';
const tasks = ref([
    { id: 'design', name: 'Design', estimate: 2 },
    { id: 'build', name: 'Build', estimate: 3 },
]);
const columns = [
    { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
    {
        id: 'estimate',
        header: 'Estimate',
        accessorKey: 'estimate',
        editable: true,
        editorInputMode: 'numeric',
    },
];
// The application owns rejection: data stays unchanged, so the cell keeps its
// value, and a cellErrors entry shows and announces a complete sentence. The
// entry hands the rejected text back as draftText, so reopening the cell
// starts from what was typed. Entries are removed on the next accepted
// proposal for the same cell.
const cellErrors = ref([]);
// Shown only after the first proposal, so readers can see what each Enter or
// Tab sent.
const requestCount = ref(0);
const lastRequest = ref(null);
function onEditRequest(request) {
    requestCount.value += 1;
    lastRequest.value = request;
    const others = cellErrors.value.filter((error) => error.rowId !== request.rowId || error.columnId !== request.columnId);
    const task = tasks.value.find((candidate) => candidate.id === request.rowId);
    const estimate = Number(request.draftText);
    if (!task)
        return;
    if (!Number.isInteger(estimate) || estimate < 1 || estimate > 10) {
        // draftText is set on purpose so the editor reopens from the typed text.
        // Leave it out to reopen from the current value instead.
        cellErrors.value = [
            ...others,
            {
                rowId: request.rowId,
                columnId: request.columnId,
                message: `${task.name} estimate not saved: enter 1 to 10 days.`,
                draftText: request.draftText,
            },
        ];
        return;
    }
    cellErrors.value = others;
    // Text that parses to the stored value means the user gave up on the
    // rejected text: removing the entry is enough, and the save is skipped.
    if (estimate === task.estimate)
        return;
    tasks.value = tasks.value.map((candidate) => candidate.id === task.id ? { ...candidate, estimate } : candidate);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(lastRequest, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataGrid | typeof GhostDataGrid} */
    GhostDataGrid;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, 'aria-label': "Estimates with validation", data: (__VLS_unwrap(tasks, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((task) => task.id), cellErrors: (__VLS_unwrap(cellErrors, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onEditRequest': {} },
        'aria-label': "Estimates with validation",
        data: (__VLS_unwrap(tasks, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((task) => task.id),
        cellErrors: (__VLS_unwrap(cellErrors, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [tasks, columns, cellErrors,];
    }
    // @ts-ignore
    [];
    if (lastRequest.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (__VLS_unwrap(requestCount, {}));
        (lastRequest.value.draftText);
        (String(lastRequest.value.previousValue));
    }
    // @ts-ignore
    [lastRequest, lastRequest, lastRequest, requestCount,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
