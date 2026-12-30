import { GhostBadge } from '@ghostvue/themes';
const variants = ['solid', 'soft', 'outline', 'ghost'];
const tones = ['accent', 'neutral', 'success', 'warning', 'danger'];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "badges" },
    });
    /** @type {__VLS_StyleScopedClasses['badges']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(variants, {})));
    for (const [variant] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (variant),
            ...{ class: "badges__row" },
        });
        /** @type {__VLS_StyleScopedClasses['badges__row']} */ ;
        const __VLS_1 = __VLS_tryAsConstant((__VLS_unwrap(tones, {})));
        for (const [tone] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
            let __VLS_2;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
                // @ts-ignore
                key: (tone), variant: (variant), tone: (tone),
            }));
            const __VLS_4 = __VLS_3({
                key: (tone),
                variant: (variant),
                tone: (tone),
            }, ...__VLS_functionalComponentArgsRest(__VLS_3));
            var __VLS_5;
            const { default: __VLS_7 } = __VLS_nonNull(__VLS_5.slots);
            (`${variant} ${tone}`);
            // @ts-ignore
            [variants, tones,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "badges__row" },
    });
    /** @type {__VLS_StyleScopedClasses['badges__row']} */ ;
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
    GhostBadge;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        size: "sm",
    }));
    const __VLS_10 = __VLS_9({
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "badges__live" },
    });
    /** @type {__VLS_StyleScopedClasses['badges__live']} */ ;
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostBadge} */
    GhostBadge;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        dot: true, tone: "success",
    }));
    const __VLS_16 = __VLS_15({
        dot: true,
        tone: "success",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
