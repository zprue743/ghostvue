import { ref } from 'vue';
import { GhostCheckbox } from '@ghostvue/themes';
const unchecked = ref(false);
const checked = ref(true);
const mixed = ref(false);
// Mixed until the first click, the way a select-all leaves it once resolved.
const isMixed = ref(true);
const digest = ref(true);
const updates = ref(true);
const purge = ref(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(isMixed, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['themed__option']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "themed" },
    });
    /** @type {__VLS_StyleScopedClasses['themed']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "themed__group" },
        role: "group",
        'aria-labelledby': "themed-states",
    });
    /** @type {__VLS_StyleScopedClasses['themed__group']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "themed-states",
        ...{ class: "themed__caption" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__caption']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "themed__grid" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__grid']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "themed__option" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__option']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(unchecked, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(unchecked, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "themed__option" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__option']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        modelValue: (__VLS_unwrap(checked, {})),
    }));
    const __VLS_7 = __VLS_6({
        modelValue: (__VLS_unwrap(checked, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "themed__option" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__option']} */ ;
    let __VLS_10;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(mixed, {})), indeterminate: (isMixed.value),
    }));
    const __VLS_12 = __VLS_11({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(mixed, {})),
        indeterminate: (isMixed.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    let __VLS_15;
    const __VLS_16 = {
        /** @type {typeof __VLS_15.'update:modelValue'} */
        'onUpdate:modelValue': (...[$event]) => {
            void $event;
            return (isMixed.value = false);
            // @ts-ignore
            [unchecked, checked, mixed, isMixed, isMixed,];
        },
    };
    void __VLS_16;
    var __VLS_13;
    var __VLS_14;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "themed__option" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__option']} */ ;
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_19 = __VLS_18({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "themed__option" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__option']} */ ;
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        disabled: true, defaultValue: true,
    }));
    const __VLS_24 = __VLS_23({
        disabled: true,
        defaultValue: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "themed__group" },
        role: "group",
        'aria-labelledby': "themed-tones",
    });
    /** @type {__VLS_StyleScopedClasses['themed__group']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "themed-tones",
        ...{ class: "themed__caption" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__caption']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "themed__grid" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__grid']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "themed__option" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__option']} */ ;
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        modelValue: (__VLS_unwrap(digest, {})), size: "sm", tone: "neutral",
    }));
    const __VLS_29 = __VLS_28({
        modelValue: (__VLS_unwrap(digest, {})),
        size: "sm",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "themed__option" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__option']} */ ;
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        modelValue: (__VLS_unwrap(updates, {})),
    }));
    const __VLS_34 = __VLS_33({
        modelValue: (__VLS_unwrap(updates, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_33));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "themed__option" },
    });
    /** @type {__VLS_StyleScopedClasses['themed__option']} */ ;
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        modelValue: (__VLS_unwrap(purge, {})), size: "lg", tone: "danger",
    }));
    const __VLS_39 = __VLS_38({
        modelValue: (__VLS_unwrap(purge, {})),
        size: "lg",
        tone: "danger",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    // @ts-ignore
    [digest, updates, purge,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
