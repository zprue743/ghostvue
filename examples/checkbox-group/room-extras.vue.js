import { ref } from 'vue';
import { GhostCheckboxCard, GhostCheckboxGroup } from '@ghostvue/themes';
const extras = ref(['breakfast']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(extras, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['extras']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "extras" },
    });
    /** @type {__VLS_StyleScopedClasses['extras']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (extras.value), name: "extras", ...{ class: "extras__grid" },
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (extras.value),
        name: "extras",
        ...{ class: "extras__grid" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['extras__grid']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        ...{ class: "extras__legend" },
    });
    /** @type {__VLS_StyleScopedClasses['extras__legend']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostCheckboxCard | typeof GhostCheckboxCard} */
    GhostCheckboxCard;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "breakfast",
    }));
    const __VLS_8 = __VLS_7({
        value: "breakfast",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { description: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        // @ts-ignore
        [extras,];
    }
    // @ts-ignore
    [];
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostCheckboxCard | typeof GhostCheckboxCard} */
    GhostCheckboxCard;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        value: "late-checkout",
    }));
    const __VLS_15 = __VLS_14({
        value: "late-checkout",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    {
        const { description: __VLS_19 } = __VLS_nonNull(__VLS_16.slots);
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostCheckboxCard | typeof GhostCheckboxCard} */
    GhostCheckboxCard;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        value: "parking",
    }));
    const __VLS_22 = __VLS_21({
        value: "parking",
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    {
        const { description: __VLS_26 } = __VLS_nonNull(__VLS_23.slots);
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "extras__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['extras__status']} */ ;
    (extras.value.length ? extras.value.join(', ') : 'none');
    // @ts-ignore
    [extras, extras,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
