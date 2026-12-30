import { GhostButton } from '@ghostvue/vue';
import { GhostEmptyState } from '@ghostvue/vue';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostEmptyState | typeof GhostEmptyState} */
    GhostEmptyState;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        headingLevel: (2),
    }));
    const __VLS_2 = __VLS_1({
        headingLevel: (2),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { title: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
    }
    {
        const { description: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    }
    {
        const { actions: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button",
        }));
        const __VLS_11 = __VLS_10({
            ...{ 'onClick': {} },
            type: "button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        let __VLS_14;
        const __VLS_15 = {
            /** @type {typeof __VLS_14.click} */
            onClick: () => { },
        };
        void __VLS_15;
        var __VLS_12;
        var __VLS_13;
        const { default: __VLS_16 } = __VLS_nonNull(__VLS_12.slots);
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
