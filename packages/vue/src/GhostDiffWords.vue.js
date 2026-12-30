import { computed } from 'vue';
import { computeWordDiff } from './compute-word-diff';
const { defineProps, } = {};
const props = defineProps();
const parts = computed(() => computeWordDiff(props.line));
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(parts, {})));
    for (const [part, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (index),
        });
        if (part.changed) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.mark, __VLS_intrinsics.mark)({
                'data-part': "word",
            });
            (part.text);
        }
        else {
            (part.text);
        }
        // @ts-ignore
        [parts,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
