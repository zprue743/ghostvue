import { shallowRef } from 'vue';
import { GhostAlertDialog, GhostButton, GhostDialogTrigger, } from '@ghostvue/themes';
const status = shallowRef('');
let attempts = 0;
// The first request fails and the next one works, so both can be seen.
async function cancelPlan() {
    attempts += 1;
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (attempts % 2 === 1) {
        throw new Error('The billing service did not answer.');
    }
    status.value = 'Your plan ends on March 31.';
}
// The function form gets the error, to say what went wrong.
const messages = {
    cancel: 'Keep plan',
    pending: 'Ending your plan',
    failed: (error) => `${error instanceof Error ? error.message : 'Something went wrong.'} Your plan has not changed. Try again.`,
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "failed-request" },
    });
    /** @type {__VLS_StyleScopedClasses['failed-request']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAlertDialog | typeof GhostAlertDialog} */
    GhostAlertDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        title: "End your plan?", description: "You keep access until March 31. After that your team can only read its projects.", confirmLabel: "End plan", messages: (__VLS_unwrap(messages, {})), action: (cancelPlan),
    }));
    const __VLS_2 = __VLS_1({
        title: "End your plan?",
        description: "You keep access until March 31. After that your team can only read its projects.",
        confirmLabel: "End plan",
        messages: (__VLS_unwrap(messages, {})),
        action: (cancelPlan),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { trigger: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
        GhostDialogTrigger;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), tone: "neutral", variant: "outline",
        }));
        const __VLS_9 = __VLS_8({
            as: (__VLS_unwrap(GhostButton, {})),
            tone: "neutral",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [messages, GhostButton,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "failed-request__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['failed-request__status']} */ ;
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
