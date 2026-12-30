import { ref } from 'vue';
import { GhostButton, GhostRating } from '@ghostvue/themes';
const score = ref(null);
const sent = ref('');
function send(event) {
    const data = new FormData(event.target);
    sent.value = `Sent: ${data.get('score')} out of 5.`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(sent, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['rating-feedback']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (send) },
        ...{ onReset: (...[$event]) => {
                void $event;
                return (sent.value = '');
                // @ts-ignore
                [sent,];
            } },
        ...{ class: "rating-feedback" },
    });
    /** @type {__VLS_StyleScopedClasses['rating-feedback']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "support-rating",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRating} */
    GhostRating;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(score, {})), name: "score", required: true, 'aria-labelledby': "support-rating",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(score, {})),
        name: "score",
        required: true,
        'aria-labelledby': "support-rating",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "actions" },
    });
    /** @type {__VLS_StyleScopedClasses['actions']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        type: "submit", size: "sm",
    }));
    const __VLS_7 = __VLS_6({
        type: "submit",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    // @ts-ignore
    [score,];
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        type: "reset", size: "sm", variant: "outline",
    }));
    const __VLS_13 = __VLS_12({
        type: "reset",
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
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
