import { GhostButton, GhostEmptyState } from '@ghostvue/themes';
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
        const { visual: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            'aria-hidden': "true",
            viewBox: "0 0 48 48",
            width: "48",
            height: "48",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "24",
            cy: "24",
            r: "20",
            fill: "none",
            stroke: "currentColor",
            'stroke-width': "2",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M16 24h16M24 16v16",
            stroke: "currentColor",
            'stroke-width': "2",
            'stroke-linecap': "round",
        });
    }
    {
        const { title: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    }
    {
        const { description: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    }
    {
        const { actions: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_10;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
            // @ts-ignore
            type: "button",
        }));
        const __VLS_12 = __VLS_11({
            type: "button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_11));
        var __VLS_13;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_13.slots);
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
