import { useGhostKbd } from '@ghostvue/vue';
const { rootProps, keyItems } = useGhostKbd({
    keys: ['mod', 'k'],
    platform: 'pc',
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.kbd, __VLS_intrinsics.kbd)({
        ...(__VLS_unwrap(rootProps, {})),
    });
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(keyItems, {})));
    for (const [item, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (index),
        });
        if (index > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "separator",
            });
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.kbd, __VLS_intrinsics.kbd)({
            'data-part': "key",
        });
        (item.label);
        // @ts-ignore
        [rootProps, keyItems,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
