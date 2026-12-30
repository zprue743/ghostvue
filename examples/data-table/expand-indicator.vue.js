import { ref } from 'vue';
import { GhostDataTable, GhostDataTablePreset, defineDataTableColumns, } from '@ghostvue/themes';
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Deployment' }),
    helper.accessorKey('service', { header: 'Service' }),
    helper.accessorKey('status', { header: 'Status' }),
];
const deployments = [
    {
        id: 'DEP-412',
        service: 'Checkout API',
        region: 'eu-west-1',
        status: 'Healthy',
    },
    { id: 'DEP-411', service: 'Search', region: 'us-east-1', status: 'Degraded' },
    {
        id: 'DEP-410',
        service: 'Billing worker',
        region: 'ap-south-1',
        status: 'Rolled back',
    },
];
const expandedRowIds = ref(['DEP-411']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        expandedRowIds: (__VLS_unwrap(expandedRowIds, {})), data: (__VLS_unwrap(deployments, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enableRowExpansion: (true), size: "sm", variant: "card", 'aria-label': "Deployments",
    }));
    const __VLS_2 = __VLS_1({
        expandedRowIds: (__VLS_unwrap(expandedRowIds, {})),
        data: (__VLS_unwrap(deployments, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        enableRowExpansion: (true),
        size: "sm",
        variant: "card",
        'aria-label': "Deployments",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})), layoutSlots: (['expandIndicator']), showGlobalFilter: (false), containHorizontal: true, scrollLabel: "Deployments table",
    }));
    const __VLS_8 = __VLS_7({
        columns: (__VLS_unwrap(columns, {})),
        layoutSlots: (['expandIndicator']),
        showGlobalFilter: (false),
        containHorizontal: true,
        scrollLabel: "Deployments table",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { expandIndicator: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        const [{ expanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "deployment-indicator" },
            viewBox: "0 0 16 16",
            width: "16",
            height: "16",
            focusable: "false",
        });
        /** @type {__VLS_StyleScopedClasses['deployment-indicator']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M3 8h10",
        });
        if (!expanded) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M8 3v10",
            });
        }
        // @ts-ignore
        [expandedRowIds, deployments, columns, columns,];
    }
    {
        const { detail: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
        const [{ row }] = __VLS_vSlot(__VLS_nonNull(__VLS_13));
        (row.service);
        (row.region);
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
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
