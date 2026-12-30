import { ref } from 'vue';
import { GhostField, GhostTagsInput } from '@ghostvue/themes';
const labels = ref(['frontend']);
const error = ref('');
function update(next) {
    const clean = [...new Set(next.map((label) => label.toLowerCase()))];
    const added = clean.some((label) => !labels.value.includes(label));
    error.value = '';
    if (clean.length > 5) {
        error.value = 'Use at most five labels.';
    }
    else if (next.length > labels.value.length && !added) {
        error.value = 'That label is already in the list.';
    }
    labels.value = clean.slice(0, 5);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "label-rules" }, label: "Labels", description: "Up to five labels in lowercase. Paste a list to add one label per line.", error: (__VLS_unwrap(error, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "label-rules" },
        label: "Labels",
        description: "Up to five labels in lowercase. Paste a list to add one label per line.",
        error: (__VLS_unwrap(error, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['label-rules']} */ ;
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ control }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostTagsInput} */
        GhostTagsInput;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...(control), modelValue: (__VLS_unwrap(labels, {})), placeholder: "Add a label",
        }));
        const __VLS_8 = __VLS_7({
            ...{ 'onUpdate:modelValue': {} },
            ...(control),
            modelValue: (__VLS_unwrap(labels, {})),
            placeholder: "Add a label",
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        let __VLS_11;
        const __VLS_12 = {
            /** @type {typeof __VLS_11.'update:modelValue'} */
            'onUpdate:modelValue': (update),
        };
        void __VLS_12;
        var __VLS_9;
        var __VLS_10;
        // @ts-ignore
        [error, labels,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
