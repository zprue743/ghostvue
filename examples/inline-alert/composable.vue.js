import { useGhostInlineAlert } from '@ghostvue/vue';
const { as, headingTag, titleId, rootProps } = useGhostInlineAlert({
    as: 'section',
    announce: 'off',
    hasTitle: true,
    headingLevel: 2,
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    const __VLS_0 = (__VLS_unwrap(as, {}));
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...(__VLS_unwrap(rootProps, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...(__VLS_unwrap(rootProps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = (__VLS_unwrap(headingTag, {}));
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        id: (__VLS_unwrap(titleId, {})), dataPart: "title",
    }));
    const __VLS_8 = __VLS_7({
        id: (__VLS_unwrap(titleId, {})),
        dataPart: "title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [as, rootProps, headingTag, titleId,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        'data-part': "message",
    });
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
