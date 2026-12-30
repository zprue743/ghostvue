import { ref } from 'vue';
import { GhostButton, GhostCard, GhostLink, GhostRadioGroup, GhostRadioGroupItem, GhostToolbar, } from '@ghostvue/themes';
const plan = ref('team');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(plan, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing" },
    });
    /** @type {__VLS_StyleScopedClasses['billing']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing__cell" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__cell']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
        ...{ class: "billing__selector" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__selector']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (plan.value), ...{ class: "billing__plans" }, name: "plan", orientation: "horizontal", 'aria-label': "Plan",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (plan.value),
        ...{ class: "billing__plans" },
        name: "plan",
        orientation: "horizontal",
        'aria-label': "Plan",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['billing__plans']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "billing__option" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__option']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "starter",
    }));
    const __VLS_8 = __VLS_7({
        value: "starter",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "billing__option" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__option']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        value: "team",
    }));
    const __VLS_13 = __VLS_12({
        value: "team",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    // @ts-ignore
    [plan,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing__cell" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__cell']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
        ...{ class: "billing__selector" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__selector']} */ ;
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostToolbar | typeof GhostToolbar} */
    GhostToolbar;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ class: "billing__actions" }, label: "Plan actions",
    }));
    const __VLS_18 = __VLS_17({
        ...{ class: "billing__actions" },
        label: "Plan actions",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    /** @type {__VLS_StyleScopedClasses['billing__actions']} */ ;
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        size: "sm", variant: "outline",
    }));
    const __VLS_24 = __VLS_23({
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    // @ts-ignore
    [];
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        size: "sm",
    }));
    const __VLS_30 = __VLS_29({
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing__cell" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__cell']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
        ...{ class: "billing__selector" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__selector']} */ ;
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
    GhostLink;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        // @ts-ignore
        ...{ class: "billing__help" }, href: "#compare-plans",
    }));
    const __VLS_36 = __VLS_35({
        ...{ class: "billing__help" },
        href: "#compare-plans",
    }, ...__VLS_functionalComponentArgsRest(__VLS_35));
    /** @type {__VLS_StyleScopedClasses['billing__help']} */ ;
    var __VLS_37;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing__cell" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__cell']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
        ...{ class: "billing__selector" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__selector']} */ ;
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
        // @ts-ignore
        ...{ class: "billing__summary" },
    }));
    const __VLS_42 = __VLS_41({
        ...{ class: "billing__summary" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_41));
    /** @type {__VLS_StyleScopedClasses['billing__summary']} */ ;
    var __VLS_43;
    const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
    (plan.value === 'team' ? 'Team' : 'Starter');
    // @ts-ignore
    [plan,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
