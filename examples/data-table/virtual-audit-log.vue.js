import { ref } from 'vue';
import { GhostDataTable, GhostDataTableTable, GhostDataTableViewport, defineDataTableColumns, } from '@ghostvue/vue';
const actors = ['ana', 'kai', 'mo', 'sam'];
const actions = ['Signed in', 'Exported report', 'Changed role', 'Rotated key'];
// 5,000 events. Only failed events (every 40th) have a row action, so most
// rows hold no control and Tab must cross long unmounted runs.
const events = Array.from({ length: 5000 }, (_, index) => ({
    id: `event-${String(index + 1)}`,
    actor: actors[index % actors.length] ?? 'ana',
    action: actions[index % actions.length] ?? 'Signed in',
    failed: (index + 1) % 40 === 0,
}));
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Event', enableSorting: false }),
    helper.accessorKey('actor', { header: 'Actor', enableSorting: true }),
    helper.accessorKey('action', { header: 'Action', enableSorting: true }),
    helper.accessorKey('failed', { header: 'Result', enableSorting: false }),
];
// Tells the viewport which unmounted rows render a control, so Tab goes
// straight to the next action instead of mounting rows to look.
const useHint = ref(true);
function hasAction(row) {
    return row.row.failed;
}
const retried = ref([]);
function retry(id) {
    retried.value = [...retried.value, String(id)];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(useHint, {});
    __VLS_withDotValue(retried, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['audit-log']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "audit-log" },
    });
    /** @type {__VLS_StyleScopedClasses['audit-log']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (useHint.value);
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        data: (__VLS_unwrap(events, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enablePagination: (false), 'aria-label': "Audit log",
    }));
    const __VLS_2 = __VLS_1({
        data: (__VLS_unwrap(events, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        enablePagination: (false),
        'aria-label': "Audit log",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDataTableViewport | typeof GhostDataTableViewport} */
    GhostDataTableViewport;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        rowHeight: (36), rowHasTabbable: (useHint.value ? hasAction : undefined), ...{ class: "viewport" },
    }));
    const __VLS_8 = __VLS_7({
        rowHeight: (36),
        rowHasTabbable: (useHint.value ? hasAction : undefined),
        ...{ class: "viewport" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDataTableTable | typeof GhostDataTableTable} */
    GhostDataTableTable;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})),
    }));
    const __VLS_14 = __VLS_13({
        columns: (__VLS_unwrap(columns, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    {
        const { failed: __VLS_18 } = __VLS_nonNull(__VLS_15.slots);
        const [{ row, rowId }] = __VLS_vSlot(__VLS_nonNull(__VLS_18));
        if (row.failed) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!(row.failed))
                            throw 0;
                        return (retry(rowId));
                        // @ts-ignore
                        [useHint, useHint, events, columns, columns,];
                    } },
                type: "button",
            });
            (rowId);
        }
        else {
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        'data-testid': "audit-retried",
        'aria-live': "polite",
    });
    (retried.value.length === 0
        ? 'No retries yet'
        : `Retried ${retried.value[retried.value.length - 1] ?? ''}`);
    // @ts-ignore
    [retried, retried, retried,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
