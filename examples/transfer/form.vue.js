import { ref } from 'vue';
import { GhostButton, GhostSwitch, GhostTransfer } from '@ghostvue/themes';
const reports = [
    { value: 'sales', label: 'Sales' },
    { value: 'traffic', label: 'Traffic' },
    { value: 'support', label: 'Support tickets' },
    { value: 'revenue', label: 'Revenue' },
];
const paused = ref(false);
const sent = ref('');
function submit(event) {
    const data = new FormData(event.target);
    sent.value = `Sent: ${data.getAll('report').map(String).join(', ') || 'nothing'}`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(sent, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['digest']} */ ;
    /** @type {__VLS_StyleScopedClasses['digest']} */ ;
    /** @type {__VLS_StyleScopedClasses['digest']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (submit) },
        ...{ onReset: (...[$event]) => {
                void $event;
                return (sent.value = '');
                // @ts-ignore
                [sent,];
            } },
        ...{ class: "digest" },
    });
    /** @type {__VLS_StyleScopedClasses['digest']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "pause" },
    });
    /** @type {__VLS_StyleScopedClasses['pause']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(paused, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(paused, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        disabled: (__VLS_unwrap(paused, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        id: "digest-legend",
    });
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostTransfer} */
    GhostTransfer;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        name: "report", size: "sm", items: (__VLS_unwrap(reports, {})), defaultValue: (['sales']), sourceLabel: "Other reports", targetLabel: "Included reports", 'aria-labelledby': "digest-legend",
    }));
    const __VLS_7 = __VLS_6({
        name: "report",
        size: "sm",
        items: (__VLS_unwrap(reports, {})),
        defaultValue: (['sales']),
        sourceLabel: "Other reports",
        targetLabel: "Included reports",
        'aria-labelledby': "digest-legend",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "actions" },
    });
    /** @type {__VLS_StyleScopedClasses['actions']} */ ;
    let __VLS_10;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
        // @ts-ignore
        type: "submit", size: "sm",
    }));
    const __VLS_12 = __VLS_11({
        type: "submit",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    var __VLS_13;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_13.slots);
    // @ts-ignore
    [paused, paused, reports,];
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        type: "reset", size: "sm", variant: "outline",
    }));
    const __VLS_18 = __VLS_17({
        type: "reset",
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    (sent.value);
    // @ts-ignore
    [sent,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
