import { onBeforeUnmount, ref } from 'vue';
import { GhostButton } from '@ghostvue/themes';
const saving = ref(false);
let resetTimer;
function save() {
    saving.value = true;
    resetTimer = setTimeout(() => {
        saving.value = false;
    }, 1200);
}
onBeforeUnmount(() => {
    clearTimeout(resetTimer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "solid", tone: "accent", size: "md", loading: (__VLS_unwrap(saving, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        variant: "solid",
        tone: "accent",
        size: "md",
        loading: (__VLS_unwrap(saving, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (save),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [saving,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
