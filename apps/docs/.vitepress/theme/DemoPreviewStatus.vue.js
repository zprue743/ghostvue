import { GhostButton } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
function reloadPage() {
    window.location.reload();
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-example__status" },
        role: "status",
        'data-state': (__VLS_ctx.state),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__status']} */ ;
    if (__VLS_ctx.state === 'loading') {
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", size: "sm", variant: "outline", tone: "neutral",
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            type: "button",
            size: "sm",
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (reloadPage),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [state, state,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
