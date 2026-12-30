import { ref } from 'vue';
import { GhostPinInput } from '@ghostvue/vue';
const code = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['pairing__control']} */ ;
    /** @type {__VLS_StyleScopedClasses['pairing__control']} */ ;
    /** @type {__VLS_StyleScopedClasses['pairing__control']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "pairing" },
    });
    /** @type {__VLS_StyleScopedClasses['pairing']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "pairing__label" },
        for: "pairing-code",
    });
    /** @type {__VLS_StyleScopedClasses['pairing__label']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostPinInput} */
    GhostPinInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "pairing-code", modelValue: (__VLS_unwrap(code, {})), ...{ class: "pairing__control" }, 'aria-describedby': "pairing-hint",
    }));
    const __VLS_2 = __VLS_1({
        id: "pairing-code",
        modelValue: (__VLS_unwrap(code, {})),
        ...{ class: "pairing__control" },
        'aria-describedby': "pairing-hint",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['pairing__control']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "pairing-hint",
        ...{ class: "pairing__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['pairing__hint']} */ ;
    // @ts-ignore
    [code,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
