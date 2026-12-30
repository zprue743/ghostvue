import { ref } from 'vue';
import { GhostToolCall, } from '@ghostvue/vue';
const status = ref('awaiting-approval');
const alwaysAllow = ref(false);
const input = { to: 'crew@example.org', subject: 'Low tide at 14:20' };
function decide({ decision }) {
    status.value = decision === 'approve' ? 'complete' : 'rejected';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(status, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['tool-call-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['tool-call-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['tool-call-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['tool-call-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['tool-call-headless']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostToolCall | typeof GhostToolCall} */
    GhostToolCall;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onDecide': {} }, ...{ class: "tool-call-headless" }, callId: "mail-1", name: "send_mail", status: (status.value), input: (__VLS_unwrap(input, {})), output: (status.value === 'complete' ? 'Sent' : undefined),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onDecide': {} },
        ...{ class: "tool-call-headless" },
        callId: "mail-1",
        name: "send_mail",
        status: (status.value),
        input: (__VLS_unwrap(input, {})),
        output: (status.value === 'complete' ? 'Sent' : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.decide} */
        onDecide: (decide),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['tool-call-headless']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { label: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [status, status, input,];
    }
    {
        const { approval: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
        const [{ approve, reject, decided }] = __VLS_vSlot(__VLS_nonNull(__VLS_9));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            type: "checkbox",
            disabled: (decided),
        });
        (__VLS_unwrap(alwaysAllow, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (approve) },
            type: "button",
            disabled: (decided),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (reject) },
            type: "button",
            disabled: (decided),
        });
        // @ts-ignore
        [alwaysAllow,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
