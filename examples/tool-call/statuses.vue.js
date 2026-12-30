import { GhostToolCall } from '@ghostvue/themes';
const calls = [
    { id: 'call-1', tool: 'search_orders', status: 'pending' },
    {
        id: 'call-2',
        tool: 'refund_order',
        status: 'awaiting-approval',
        input: { order: 'NW-2041', amount: '48.00', currency: 'EUR' },
    },
    {
        id: 'call-3',
        tool: 'read_invoice',
        status: 'running',
        input: { order: 'NW-2041' },
    },
    {
        id: 'call-4',
        tool: 'find_customer',
        status: 'complete',
        input: { email: 'ops@northwind.example' },
        result: { id: 'c-118', name: 'Northwind ops', openOrders: 2 },
    },
    {
        id: 'call-5',
        tool: 'send_receipt',
        status: 'failed',
        input: { order: 'NW-2038' },
        result: 'The mail server did not answer within 30 seconds.',
    },
    {
        id: 'call-6',
        tool: 'delete_order',
        status: 'rejected',
        input: { order: 'NW-2039' },
    },
    {
        id: 'call-7',
        tool: 'export_orders',
        status: 'cancelled',
        input: { month: '2026-11' },
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "tool-call-statuses" },
    });
    /** @type {__VLS_StyleScopedClasses['tool-call-statuses']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(calls, {})));
    for (const [call] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (call.id),
        });
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostToolCall} */
        GhostToolCall;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            callId: (call.id), name: (call.tool), status: (call.status), input: (call.input), output: (call.result), defaultOpen: (call.status === 'failed' ? true : undefined),
        }));
        const __VLS_3 = __VLS_2({
            callId: (call.id),
            name: (call.tool),
            status: (call.status),
            input: (call.input),
            output: (call.result),
            defaultOpen: (call.status === 'failed' ? true : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        // @ts-ignore
        [calls,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
