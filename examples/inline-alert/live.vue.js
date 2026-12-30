import { ref } from 'vue';
import { GhostButton, GhostInlineAlert } from '@ghostvue/vue';
const showFailure = ref(false);
function simulateFailure() {
    showFailure.value = true;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(showFailure, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, type: "button",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        type: "button",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (simulateFailure),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    if (showFailure.value) {
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            headingLevel: (2), announce: "alert",
        }));
        const __VLS_10 = __VLS_9({
            headingLevel: (2),
            announce: "alert",
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        {
            const { title: __VLS_14 } = __VLS_nonNull(__VLS_11.slots);
            // @ts-ignore
            [showFailure,];
        }
        {
            const { message: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
            // @ts-ignore
            [];
        }
        {
            const { actions: __VLS_16 } = __VLS_nonNull(__VLS_11.slots);
            let __VLS_17;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
                // @ts-ignore
                type: "button",
            }));
            const __VLS_19 = __VLS_18({
                type: "button",
            }, ...__VLS_functionalComponentArgsRest(__VLS_18));
            var __VLS_20;
            const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
