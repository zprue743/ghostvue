import { onBeforeUnmount, ref } from 'vue';
import { GhostButton } from '@ghostvue/vue';
const saving = ref(false);
let saveTimer;
// Stands in for a request. The app owns the pending state and the result.
function save() {
    saving.value = true;
    saveTimer = setTimeout(() => {
        saving.value = false;
    }, 2000);
}
onBeforeUnmount(() => {
    clearTimeout(saveTimer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['own-button']} */ ;
    /** @type {__VLS_StyleScopedClasses['own-button']} */ ;
    /** @type {__VLS_StyleScopedClasses['own-button']} */ ;
    /** @type {__VLS_StyleScopedClasses['own-button']} */ ;
    /** @type {__VLS_StyleScopedClasses['own-button']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "own-buttons" },
    });
    /** @type {__VLS_StyleScopedClasses['own-buttons']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "own-button" }, loading: (__VLS_unwrap(saving, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        ...{ class: "own-button" },
        loading: (__VLS_unwrap(saving, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (save),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['own-button']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [saving,];
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ class: "own-button" }, loading: true,
    }));
    const __VLS_10 = __VLS_9({
        ...{ class: "own-button" },
        loading: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    /** @type {__VLS_StyleScopedClasses['own-button']} */ ;
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
