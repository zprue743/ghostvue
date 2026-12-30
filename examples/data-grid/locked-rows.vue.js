import { ref } from 'vue';
import { GhostDataGrid, } from '@ghostvue/vue';
const tasks = ref([
    { id: 'design', name: 'Design', estimate: 2, done: true },
    { id: 'build', name: 'Build', estimate: 3, done: false },
    { id: 'test', name: 'Test', estimate: 5, done: false },
]);
const columns = [
    { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
    {
        id: 'status',
        header: 'Status',
        accessorFn: (task) => (task.done ? 'Done' : 'Open'),
    },
    {
        id: 'estimate',
        header: 'Estimate',
        accessorKey: 'estimate',
        // Done tasks stay reachable but read-only: Enter, F2, a second press, and
        // typing do nothing on them.
        editable: (task) => !task.done,
        // Show "3 days" but edit the raw number.
        cell: ({ getValue }) => `${String(getValue())} days`,
        toDraftText: (value) => String(value),
        editorInputMode: 'numeric',
    },
];
function onEditRequest(request) {
    const estimate = Number(request.draftText);
    if (!Number.isInteger(estimate) || estimate < 1)
        return;
    tasks.value = tasks.value.map((task) => task.id === request.rowId ? { ...task, estimate } : task);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataGrid | typeof GhostDataGrid} */
    GhostDataGrid;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, 'aria-label': "Sprint tasks", data: (__VLS_unwrap(tasks, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((task) => task.id), editOnType: true,
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onEditRequest': {} },
        'aria-label': "Sprint tasks",
        data: (__VLS_unwrap(tasks, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((task) => task.id),
        editOnType: true,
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
        [tasks, columns,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
