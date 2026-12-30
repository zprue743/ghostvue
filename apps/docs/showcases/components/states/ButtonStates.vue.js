import { GhostButton, GhostIcon } from '@ghostvue/themes';
const variants = ['solid', 'soft', 'outline', 'ghost'];
const tones = ['accent', 'neutral', 'danger'];
const plus = 'M12 5v14M5 12h14';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "buttons" },
    });
    /** @type {__VLS_StyleScopedClasses['buttons']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(variants, {})));
    for (const [variant] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (variant),
            ...{ class: "buttons__row" },
        });
        /** @type {__VLS_StyleScopedClasses['buttons__row']} */ ;
        const __VLS_1 = __VLS_tryAsConstant((__VLS_unwrap(tones, {})));
        for (const [tone] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
            let __VLS_2;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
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
        ...{ class: "buttons__row" },
    });
    /** @type {__VLS_StyleScopedClasses['buttons__row']} */ ;
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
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
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
    // @ts-ignore
    }));
    const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [];
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        size: "lg",
    }));
    const __VLS_22 = __VLS_21({
        size: "lg",
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    // @ts-ignore
    [];
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        iconOnly: true, 'aria-label': "Add",
    }));
    const __VLS_28 = __VLS_27({
        iconOnly: true,
        'aria-label': "Add",
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostIcon} */
    GhostIcon;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        path: (__VLS_unwrap(plus, {})),
    }));
    const __VLS_34 = __VLS_33({
        path: (__VLS_unwrap(plus, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_33));
    // @ts-ignore
    [plus,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "buttons__row" },
    });
    /** @type {__VLS_StyleScopedClasses['buttons__row']} */ ;
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        loading: true,
    }));
    const __VLS_39 = __VLS_38({
        loading: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    // @ts-ignore
    [];
    let __VLS_43;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_45 = __VLS_44({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_44));
    var __VLS_46;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
    // @ts-ignore
    [];
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        variant: "outline", tone: "neutral", disabled: true,
    }));
    const __VLS_51 = __VLS_50({
        variant: "outline",
        tone: "neutral",
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_50));
    var __VLS_52;
    const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
