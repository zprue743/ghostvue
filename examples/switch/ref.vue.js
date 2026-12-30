import { useTemplateRef } from 'vue';
import { GhostSwitch } from '@ghostvue/vue';
const control = useTemplateRef('control');
function focusSwitch() {
    control.value?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['switch-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['switch-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['switch-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['switch-row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "switch-row" },
    });
    /** @type {__VLS_StyleScopedClasses['switch-row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "focus-demo",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "focus-demo", ref: "control",
    }));
    const __VLS_2 = __VLS_1({
        id: "focus-demo",
        ref: "control",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (focusSwitch) },
        type: "button",
    });
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
