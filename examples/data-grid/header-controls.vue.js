import { computed, h, ref } from 'vue';
import { filterDataTableRows, mapDataTableRows, sortDataTableRows, } from '@ghostvue/core/table';
import { GhostButton, GhostCheckbox, GhostCheckboxGroup, GhostDataTableColumnResizer, GhostPopover, GhostPopoverContent, GhostPopoverTrigger, } from '@ghostvue/themes';
import { GhostDataGrid, } from '@ghostvue/vue';
// The recipe loads after the themed components, which bring the table recipe.
import '@ghostvue/themes/recipes/data-grid.css';
const tasks = ref([
    {
        id: 'notes',
        title: 'Release notes',
        owner: 'Ana',
        status: 'In progress',
        estimate: 2,
        next: 'Send the draft to Ben',
    },
    {
        id: 'audit',
        title: 'Security audit',
        owner: 'Ben',
        status: 'Not started',
        estimate: 10,
        next: 'Book the review',
    },
    {
        id: 'docs',
        title: 'Update docs',
        owner: 'Cy',
        status: 'In progress',
        estimate: 4,
        next: 'Check the examples',
    },
    {
        id: 'demo',
        title: 'Record demo',
        owner: 'Ana',
        status: 'Blocked',
        estimate: 3,
        next: 'Wait for the final build',
    },
]);
const allOwners = [...new Set(tasks.value.map((task) => task.owner))];
// The app owns the order and the filter. The grid shows `data` as it is.
const estimateSort = ref('none');
const owners = ref([]);
function toggleSort() {
    estimateSort.value = estimateSort.value === 'asc' ? 'desc' : 'asc';
}
// The app owns the widths too. Save them on the handle's `resizeEnd`.
const widths = ref({
    title: 200,
    owner: 180,
    status: 150,
    estimate: 150,
    next: 240,
});
const isTaskPinned = ref(true);
/** The way to change a width without dragging and without a keyboard. */
function resizeTask(change) {
    const width = (widths.value['title'] ?? 200) + change;
    widths.value = {
        ...widths.value,
        title: Math.min(320, Math.max(120, width)),
    };
}
const taskHeader = ({ column, label, controlTabindex }) => [
    label,
    h(GhostDataTableColumnResizer, {
        columnId: column.id,
        label: `Width of ${label}`,
        min: 120,
        max: 320,
        tabindex: controlTabindex,
        widths: widths.value,
        'onUpdate:widths': (next) => {
            widths.value = next;
        },
    }),
];
// Every control in a header gets `tabindex: controlTabindex`. The grid stays
// one Tab stop, and Enter moves from the header to its controls.
const sortButton = ({ label, controlTabindex }) => h(GhostButton, {
    class: 'sort-button',
    size: 'sm',
    variant: 'ghost',
    tone: 'neutral',
    tabindex: controlTabindex,
    'aria-label': `Sort by ${label}`,
    onClick: toggleSort,
}, () => [
    label,
    h('span', { class: 'sort-mark', 'aria-hidden': 'true' }, [
        { asc: '↑', desc: '↓', none: '↕' }[estimateSort.value],
    ]),
]);
const ownerFilter = ({ label, controlTabindex }) => h('div', { class: 'owner-header' }, [
    label,
    h(GhostPopover, null, () => [
        h(GhostPopoverTrigger, {
            as: GhostButton,
            size: 'sm',
            variant: owners.value.length > 0 ? 'soft' : 'ghost',
            tone: owners.value.length > 0 ? 'accent' : 'neutral',
            tabindex: controlTabindex,
            // The name says what is picked, so the filter shows without color.
            'aria-label': [`Filter ${label}`, ...owners.value].join(', '),
        }, () => 'Filter'),
        h(GhostPopoverContent, { 'aria-label': `Filter ${label}`, placement: 'bottom-start' }, () => h(GhostCheckboxGroup, {
            modelValue: owners.value,
            'onUpdate:modelValue': (picked) => {
                owners.value = picked;
            },
        }, () => [
            h('legend', label),
            ...allOwners.map((owner) => h('label', { key: owner, class: 'owner-choice' }, [
                h(GhostCheckbox, { value: owner }),
                owner,
            ])),
        ])),
    ]),
]);
const columns = computed(() => [
    {
        id: 'title',
        header: 'Task',
        accessorKey: 'title',
        rowHeader: true,
        headerCell: taskHeader,
    },
    {
        id: 'owner',
        header: 'Owner',
        accessorKey: 'owner',
        headerCell: ownerFilter,
    },
    { id: 'status', header: 'Status', accessorKey: 'status' },
    {
        id: 'estimate',
        header: 'Estimate',
        accessorKey: 'estimate',
        align: 'end',
        editable: true,
        editorInputMode: 'numeric',
        sort: estimateSort.value,
        headerCell: sortButton,
    },
    { id: 'next', header: 'Next step', accessorKey: 'next' },
]);
// The functions behind the data table, so both put values in the same order.
const { compare } = new Intl.Collator('en-US');
const shown = computed(() => {
    const rows = filterDataTableRows(mapDataTableRows(tasks.value, (task) => task.id), [
        {
            id: 'owner',
            filterFn: (task) => owners.value.includes(task.owner),
        },
    ], {
        globalFilter: null,
        columnFilters: owners.value.length > 0 ? [{ id: 'owner', value: owners.value }] : [],
    });
    const sorting = estimateSort.value === 'none'
        ? []
        : [{ id: 'estimate', desc: estimateSort.value === 'desc' }];
    return sortDataTableRows(rows, columns.value, sorting, compare).map(({ row }) => row);
});
// A saved estimate moves its row at once, and focus follows it.
function onEditRequest({ rowId, draftText }) {
    const estimate = Number(draftText.trim());
    if (!Number.isInteger(estimate) || estimate < 1)
        return;
    tasks.value = tasks.value.map((task) => task.id === rowId ? { ...task, estimate } : task);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(isTaskPinned, {});
    __VLS_withDotValue(shown, {});
    __VLS_withDotValue(tasks, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['layout']} */ ;
    /** @type {__VLS_StyleScopedClasses['layout']} */ ;
    /** @type {__VLS_StyleScopedClasses['release']} */ ;
    /** @type {__VLS_StyleScopedClasses['release']} */ ;
    /** @type {__VLS_StyleScopedClasses['release']} */ ;
    /** @type {__VLS_StyleScopedClasses['release']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "release ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['release']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "release-keys",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "layout" },
        role: "group",
        'aria-label': "Task column",
    });
    /** @type {__VLS_StyleScopedClasses['layout']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (...[$event]) => {
            void $event;
            return (resizeTask(-40));
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (...[$event]) => {
            void $event;
            return (resizeTask(40));
        },
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        modelValue: (isTaskPinned.value),
    }));
    const __VLS_18 = __VLS_17({
        modelValue: (isTaskPinned.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-table-scroll-container" },
        role: "region",
        'aria-label': "Release tasks, scrollable",
        tabindex: "0",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-table-scroll-container']} */ ;
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostDataGrid | typeof GhostDataGrid} */
    GhostDataGrid;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, 'aria-label': "Release tasks", 'aria-describedby': "release-keys", data: (shown.value), columns: (__VLS_unwrap(columns, {})), getRowId: ((task) => task.id), columnWidths: (__VLS_unwrap(widths, {})), pinnedColumns: (isTaskPinned.value ? { title: 'start' } : {}),
    }));
    const __VLS_23 = __VLS_22({
        ...{ 'onEditRequest': {} },
        'aria-label': "Release tasks",
        'aria-describedby': "release-keys",
        data: (shown.value),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((task) => task.id),
        columnWidths: (__VLS_unwrap(widths, {})),
        pinnedColumns: (isTaskPinned.value ? { title: 'start' } : {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    let __VLS_26;
    const __VLS_27 = {
        /** @type {typeof __VLS_26.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_27;
    var __VLS_24;
    var __VLS_25;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
    {
        const { empty: __VLS_29 } = __VLS_nonNull(__VLS_24.slots);
        // @ts-ignore
        [isTaskPinned, isTaskPinned, shown, columns, widths,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    (shown.value.length);
    (tasks.value.length);
    // @ts-ignore
    [shown, tasks,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
