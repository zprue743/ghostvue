import { computed, ref } from 'vue';
import { GhostCheckbox, GhostCheckboxGroup } from '@ghostvue/themes';
const scopes = ref([]);
const isInvalid = computed(() => scopes.value.length === 0);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(isInvalid, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "scope-field" },
    });
    /** @type {__VLS_StyleScopedClasses['scope-field']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(scopes, {})), name: "scopes", invalid: (isInvalid.value), 'aria-describedby': (isInvalid.value ? 'scope-error' : 'scope-hint'),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(scopes, {})),
        name: "scopes",
        invalid: (isInvalid.value),
        'aria-describedby': (isInvalid.value ? 'scope-error' : 'scope-hint'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "scope-hint",
        ...{ class: "scope-field__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['scope-field__hint']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "scope-field__option" },
    });
    /** @type {__VLS_StyleScopedClasses['scope-field__option']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "read",
    }));
    const __VLS_8 = __VLS_7({
        value: "read",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "scope-field__option" },
    });
    /** @type {__VLS_StyleScopedClasses['scope-field__option']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        value: "write",
    }));
    const __VLS_13 = __VLS_12({
        value: "write",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "scope-field__option" },
    });
    /** @type {__VLS_StyleScopedClasses['scope-field__option']} */ ;
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        value: "admin",
    }));
    const __VLS_18 = __VLS_17({
        value: "admin",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    // @ts-ignore
    [scopes, isInvalid, isInvalid,];
    if (isInvalid.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: "scope-error",
            ...{ class: "scope-field__error" },
        });
        /** @type {__VLS_StyleScopedClasses['scope-field__error']} */ ;
    }
    // @ts-ignore
    [isInvalid,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
