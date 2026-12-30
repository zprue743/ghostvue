import { useTemplateRef } from 'vue';
import { GhostButton, GhostTextarea, } from '@ghostvue/vue';
const field = useTemplateRef('field');
function focusNotes() {
    field.value?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "ref-notes",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTextarea} */
    GhostTextarea;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "ref-notes", ref: "field", defaultValue: "Focus me.",
    }));
    const __VLS_2 = __VLS_1({
        id: "ref-notes",
        ref: "field",
        defaultValue: "Focus me.",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ 'onClick': {} }, type: "button",
    }));
    const __VLS_7 = __VLS_6({
        ...{ 'onClick': {} },
        type: "button",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    let __VLS_10;
    const __VLS_11 = {
        /** @type {typeof __VLS_10.click} */
        onClick: (focusNotes),
    };
    void __VLS_11;
    var __VLS_8;
    var __VLS_9;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_8.slots);
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
