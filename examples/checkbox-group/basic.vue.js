import { ref } from 'vue';
import { GhostCheckbox, GhostCheckboxGroup } from '@ghostvue/themes';
const channels = ref(['email']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(channels, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "basic-group" },
    });
    /** @type {__VLS_StyleScopedClasses['basic-group']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (channels.value), name: "channels",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (channels.value),
        name: "channels",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "basic-group__option" },
    });
    /** @type {__VLS_StyleScopedClasses['basic-group__option']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "email",
    }));
    const __VLS_8 = __VLS_7({
        value: "email",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "basic-group__option" },
    });
    /** @type {__VLS_StyleScopedClasses['basic-group__option']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        value: "slack",
    }));
    const __VLS_13 = __VLS_12({
        value: "slack",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "basic-group__option" },
    });
    /** @type {__VLS_StyleScopedClasses['basic-group__option']} */ ;
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        value: "webhooks",
    }));
    const __VLS_18 = __VLS_17({
        value: "webhooks",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    // @ts-ignore
    [channels,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "basic-group__summary" },
    });
    /** @type {__VLS_StyleScopedClasses['basic-group__summary']} */ ;
    (channels.value.length ? channels.value.join(', ') : 'none');
    // @ts-ignore
    [channels, channels,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
