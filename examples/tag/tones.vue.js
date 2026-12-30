import { GhostTag, GhostTagGroup } from '@ghostvue/themes';
const tones = ['neutral', 'accent', 'success', 'warning', 'danger'];
const variants = ['soft', 'solid', 'outline', 'ghost'];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "tag-tones" },
    });
    /** @type {__VLS_StyleScopedClasses['tag-tones']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(variants, {})));
    for (const [variant] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostTagGroup | typeof GhostTagGroup} */
        GhostTagGroup;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            key: (variant), 'aria-label': (`${variant} tags`),
        }));
        const __VLS_3 = __VLS_2({
            key: (variant),
            'aria-label': (`${variant} tags`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        const __VLS_7 = __VLS_tryAsConstant((__VLS_unwrap(tones, {})));
        for (const [tone] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
            let __VLS_8;
            /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
            GhostTag;
            // @ts-ignore
            const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                // @ts-ignore
                key: (tone), removable: true, tone: (tone), variant: (variant),
            }));
            const __VLS_10 = __VLS_9({
                key: (tone),
                removable: true,
                tone: (tone),
                variant: (variant),
            }, ...__VLS_functionalComponentArgsRest(__VLS_9));
            var __VLS_11;
            const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
            (tone);
            // @ts-ignore
            [variants, tones,];
            // @ts-ignore
            [];
        }
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
        GhostTag;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            variant: (variant),
        }));
        const __VLS_16 = __VLS_15({
            variant: (variant),
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        // @ts-ignore
        [];
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
        GhostTag;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            removable: true, disabled: true, variant: (variant),
        }));
        const __VLS_22 = __VLS_21({
            removable: true,
            disabled: true,
            variant: (variant),
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        // @ts-ignore
        [];
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
        GhostTag;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            removable: true, size: "sm", variant: (variant),
        }));
        const __VLS_28 = __VLS_27({
            removable: true,
            size: "sm",
            variant: (variant),
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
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
