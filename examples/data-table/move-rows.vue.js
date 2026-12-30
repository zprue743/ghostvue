import { computed, ref, shallowRef } from 'vue';
import { GhostButton, GhostDataTable, GhostDataTablePreset, defineDataTableColumns, } from '@ghostvue/themes';
// Your app owns the order: it is the order of this list.
const steps = shallowRef([
    { id: 'manager', approver: 'Team manager', from: 0 },
    { id: 'budget', approver: 'Budget owner', from: 500 },
    { id: 'procurement', approver: 'Procurement', from: 2500 },
    { id: 'finance', approver: 'Finance lead', from: 5000 },
    { id: 'legal', approver: 'Legal', from: 25000 },
]);
const status = ref('');
const positions = computed(() => new Map(steps.value.map(({ id }, index) => [id, index])));
function move(step, by) {
    const from = steps.value.indexOf(step);
    const to = from + by;
    if (to < 0 || to >= steps.value.length)
        return;
    // A new list. Save it here, and put the old one back if that fails.
    const next = steps.value.filter(({ id }) => id !== step.id);
    next.splice(to, 0, step);
    steps.value = next;
    status.value = `${step.approver} is now step ${String(to + 1)} of ${String(next.length)}`;
}
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
});
const helper = defineDataTableColumns();
// Holds buttons and no value, so it has no accessor.
const moveColumn = {
    id: 'move',
    header: 'Move',
};
// Not sortable: a sorted table would hide the order that people set here.
const columns = [
    helper.accessorFn('step', {
        header: 'Step',
        accessorFn: ({ id }) => (positions.value.get(id) ?? 0) + 1,
        enableSorting: false,
    }),
    helper.accessorKey('approver', { header: 'Approver', enableSorting: false }),
    helper.accessorKey('from', { header: 'Invoices from', enableSorting: false }),
    moveColumn,
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(currency, {});
    __VLS_withDotValue(steps, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "approval" },
    });
    /** @type {__VLS_StyleScopedClasses['approval']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        data: (steps.value), columns: (__VLS_unwrap(columns, {})), getRowId: ((step) => step.id), enablePagination: (false), size: "sm", variant: "card", 'aria-label': "Approval steps",
    }));
    const __VLS_2 = __VLS_1({
        data: (steps.value),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((step) => step.id),
        enablePagination: (false),
        size: "sm",
        variant: "card",
        'aria-label': "Approval steps",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})), showGlobalFilter: (false), containHorizontal: true, scrollLabel: "Approval steps table",
    }));
    const __VLS_8 = __VLS_7({
        columns: (__VLS_unwrap(columns, {})),
        showGlobalFilter: (false),
        containHorizontal: true,
        scrollLabel: "Approval steps table",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { from: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
        (currency.value.format(value));
        // @ts-ignore
        [steps, columns, columns, currency,];
    }
    {
        const { move: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
        const [{ row }] = __VLS_vSlot(__VLS_nonNull(__VLS_13));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "approval__move" },
        });
        /** @type {__VLS_StyleScopedClasses['approval__move']} */ ;
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            ...{ 'onClick': {} }, 'aria-label': (`Move ${row.approver} up`), 'aria-disabled': (row.id === steps.value[0]?.id ? 'true' : undefined), iconOnly: true, size: "sm", tone: "neutral", variant: "ghost",
        }));
        const __VLS_16 = __VLS_15({
            ...{ 'onClick': {} },
            'aria-label': (`Move ${row.approver} up`),
            'aria-disabled': (row.id === steps.value[0]?.id ? 'true' : undefined),
            iconOnly: true,
            size: "sm",
            tone: "neutral",
            variant: "ghost",
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        let __VLS_19;
        const __VLS_20 = {
            /** @type {typeof __VLS_19.click} */
            onClick: (...[$event]) => {
                void $event;
                return (move(row, -1));
                // @ts-ignore
                [steps,];
            },
        };
        void __VLS_20;
        var __VLS_17;
        var __VLS_18;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            'data-part': "icon",
            'aria-hidden': "true",
            viewBox: "0 0 16 16",
            width: "16",
            height: "16",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M8 13V3M4 7l4-4 4 4",
            fill: "none",
            stroke: "currentColor",
            'stroke-width': "1.5",
        });
        // @ts-ignore
        [];
        let __VLS_22;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
            // @ts-ignore
            ...{ 'onClick': {} }, 'aria-label': (`Move ${row.approver} down`), 'aria-disabled': (row.id === steps.value.at(-1)?.id ? 'true' : undefined), iconOnly: true, size: "sm", tone: "neutral", variant: "ghost",
        }));
        const __VLS_24 = __VLS_23({
            ...{ 'onClick': {} },
            'aria-label': (`Move ${row.approver} down`),
            'aria-disabled': (row.id === steps.value.at(-1)?.id ? 'true' : undefined),
            iconOnly: true,
            size: "sm",
            tone: "neutral",
            variant: "ghost",
        }, ...__VLS_functionalComponentArgsRest(__VLS_23));
        let __VLS_27;
        const __VLS_28 = {
            /** @type {typeof __VLS_27.click} */
            onClick: (...[$event]) => {
                void $event;
                return (move(row, 1));
                // @ts-ignore
                [steps,];
            },
        };
        void __VLS_28;
        var __VLS_25;
        var __VLS_26;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_25.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            'data-part': "icon",
            'aria-hidden': "true",
            viewBox: "0 0 16 16",
            width: "16",
            height: "16",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M8 3v10M4 9l4 4 4-4",
            fill: "none",
            stroke: "currentColor",
            'stroke-width': "1.5",
        });
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "approval__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['approval__status']} */ ;
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
