import { GhostButton, GhostInlineAlert } from '@ghostvue/themes';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
    GhostInlineAlert;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        headingLevel: (2), as: "section", tone: "danger", variant: "outline", dataTestid: "table-load-error",
    }));
    const __VLS_2 = __VLS_1({
        headingLevel: (2),
        as: "section",
        tone: "danger",
        variant: "outline",
        dataTestid: "table-load-error",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { title: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
    }
    {
        const { message: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    }
    {
        const { actions: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            type: "button",
        }));
        const __VLS_11 = __VLS_10({
            type: "button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
