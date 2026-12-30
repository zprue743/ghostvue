import { ref } from 'vue';
import { GhostCheckbox, GhostCheckboxGroup } from '@ghostvue/vue';
const features = ref(['audit']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['headless-group-demo']} */ ;
    /** @type {__VLS_StyleScopedClasses['headless-group-demo']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-checkbox-group']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "headless-group-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['headless-group-demo']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(features, {})), name: "features",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(features, {})),
        name: "features",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "headless-group-demo__option" },
    });
    /** @type {__VLS_StyleScopedClasses['headless-group-demo__option']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "audit",
    }));
    const __VLS_8 = __VLS_7({
        value: "audit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "headless-group-demo__option" },
    });
    /** @type {__VLS_StyleScopedClasses['headless-group-demo__option']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        value: "sso",
    }));
    const __VLS_13 = __VLS_12({
        value: "sso",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "headless-group-demo__option" },
    });
    /** @type {__VLS_StyleScopedClasses['headless-group-demo__option']} */ ;
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        value: "scim", disabled: true,
    }));
    const __VLS_18 = __VLS_17({
        value: "scim",
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    // @ts-ignore
    [features,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "headless-group-demo__status" },
    });
    /** @type {__VLS_StyleScopedClasses['headless-group-demo__status']} */ ;
    (JSON.stringify(__VLS_unwrap(features, {})));
    // @ts-ignore
    [features,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
