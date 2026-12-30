import { ref } from 'vue';
import { GhostPasswordInput } from '@ghostvue/vue';
const password = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['unlock__control']} */ ;
    /** @type {__VLS_StyleScopedClasses['unlock__control']} */ ;
    /** @type {__VLS_StyleScopedClasses['unlock__control']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "unlock" },
    });
    /** @type {__VLS_StyleScopedClasses['unlock']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "unlock__label" },
        for: "unlock-password",
    });
    /** @type {__VLS_StyleScopedClasses['unlock__label']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostPasswordInput} */
    GhostPasswordInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "unlock-password", modelValue: (__VLS_unwrap(password, {})), ...{ class: "unlock__control" }, autocomplete: "current-password",
    }));
    const __VLS_2 = __VLS_1({
        id: "unlock-password",
        modelValue: (__VLS_unwrap(password, {})),
        ...{ class: "unlock__control" },
        autocomplete: "current-password",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['unlock__control']} */ ;
    // @ts-ignore
    [password,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
