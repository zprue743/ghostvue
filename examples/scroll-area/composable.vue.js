import { useGhostScrollArea } from '@ghostvue/vue';
import { ref } from 'vue';
const element = ref(null);
const { rootProps } = useGhostScrollArea({
    label: 'Composable scroll region',
    orientation: 'vertical',
}, element);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "element",
        ...(__VLS_unwrap(rootProps, {})),
        ...{ style: {} },
        'data-testid': "scroll-area-composable",
    });
    const __VLS_0 = __VLS_tryAsConstant((8));
    for (const [line] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            key: (line),
        });
        (line);
        // @ts-ignore
        [rootProps,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
