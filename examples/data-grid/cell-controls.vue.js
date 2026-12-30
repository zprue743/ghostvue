import { h, ref } from 'vue';
import { GhostButton, GhostCheckbox, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
import { GhostDataGrid, } from '@ghostvue/vue';
// The recipe loads after the themed components, which bring the table recipe.
import '@ghostvue/themes/recipes/data-grid.css';
const statuses = [
    { value: 'todo', label: 'To do' },
    { value: 'doing', label: 'In progress' },
    { value: 'review', label: 'In review' },
];
const tasks = ref([
    { id: 'copy', title: 'Launch copy', status: 'review', done: false },
    { id: 'demo', title: 'Demo video', status: 'doing', done: true },
    { id: 'faq', title: 'Pricing FAQ', status: 'todo', done: false },
]);
const message = ref('');
function update(id, changes) {
    tasks.value = tasks.value.map((task) => task.id === id ? { ...task, ...changes } : task);
}
// The button goes away with its row. The grid then focuses the cell that takes
// its place, so the next task is one Enter away.
function remove(task, done) {
    tasks.value = tasks.value.filter(({ id }) => id !== task.id);
    message.value = `${task.title} ${done}.`;
}
// Every control in a `controls` column gets `tabindex: controlTabindex`. The
// grid stays one Tab stop, and Enter moves from the cell to its controls.
const columns = [
    {
        id: 'title',
        header: 'Task',
        accessorKey: 'title',
        rowHeader: true,
        editable: true,
        editorLabel: ({ row }) => `Title of ${row.title}`,
    },
    {
        id: 'status',
        header: 'Status',
        controls: true,
        cell: ({ row, rowId, controlTabindex }) => h(GhostSelect, {
            modelValue: row.status,
            'onUpdate:modelValue': (value) => {
                const status = statuses.find((option) => option.value === value);
                if (status)
                    update(rowId, { status: status.value });
            },
        }, () => [
            h(GhostSelectTrigger, {
                class: 'launch-status',
                size: 'sm',
                tabindex: controlTabindex,
                'aria-label': `Status of ${row.title}`,
            }, () => h(GhostSelectValue)),
            h(GhostSelectContent, null, () => statuses.map(({ value, label }) => h(GhostSelectOption, { key: value, value }, () => label))),
        ]),
    },
    {
        id: 'done',
        header: 'Done',
        controls: true,
        cell: ({ row, rowId, controlTabindex }) => h(GhostCheckbox, {
            modelValue: row.done,
            tabindex: controlTabindex,
            'aria-label': `${row.title} is done`,
            'onUpdate:modelValue': (done) => {
                update(rowId, { done });
            },
        }),
    },
    {
        id: 'actions',
        header: 'Actions',
        controls: true,
        cell: ({ row, controlTabindex }) => h('div', { class: 'launch-actions' }, [
            h(GhostButton, {
                size: 'sm',
                variant: 'outline',
                tone: 'neutral',
                tabindex: controlTabindex,
                'aria-label': `Archive ${row.title}`,
                onClick: () => {
                    remove(row, 'archived');
                },
            }, () => 'Archive'),
            h(GhostButton, {
                size: 'sm',
                variant: 'outline',
                tone: 'danger',
                tabindex: controlTabindex,
                'aria-label': `Delete ${row.title}`,
                onClick: () => {
                    remove(row, 'deleted');
                },
            }, () => 'Delete'),
        ]),
    },
];
function onEditRequest({ rowId, draftText }) {
    const title = draftText.trim();
    if (title)
        update(rowId, { title });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['launch']} */ ;
    /** @type {__VLS_StyleScopedClasses['launch']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "launch ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['launch']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "launch-keys",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-table-scroll-container" },
        role: "region",
        'aria-label': "Launch tasks, scrollable",
        tabindex: "0",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-table-scroll-container']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataGrid | typeof GhostDataGrid} */
    GhostDataGrid;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, 'aria-label': "Launch tasks", 'aria-describedby': "launch-keys", data: (__VLS_unwrap(tasks, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((task) => task.id),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onEditRequest': {} },
        'aria-label': "Launch tasks",
        'aria-describedby': "launch-keys",
        data: (__VLS_unwrap(tasks, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((task) => task.id),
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    (__VLS_unwrap(message, {}));
    // @ts-ignore
    [message,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
