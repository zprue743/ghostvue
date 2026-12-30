import { ref } from 'vue';
import { GhostButton, GhostTextarea } from '@ghostvue/themes';
const comment = ref('');
const submitted = ref('');
function submit(event) {
    event.preventDefault();
    const value = new FormData(event.target).get('comment');
    submitted.value = typeof value === 'string' ? value : '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(submitted, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (submit) },
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "comment",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTextarea} */
    GhostTextarea;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "comment", modelValue: (__VLS_unwrap(comment, {})), name: "comment", required: true,
    }));
    const __VLS_2 = __VLS_1({
        id: "comment",
        modelValue: (__VLS_unwrap(comment, {})),
        name: "comment",
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_7 = __VLS_6({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    // @ts-ignore
    [comment,];
    if (submitted.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (submitted.value);
    }
    // @ts-ignore
    [submitted, submitted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
