import GhostCodeBlock from './GhostCodeBlock.vue';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, } = {};
const __VLS_props = defineProps();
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
    const __VLS_0 = GhostCodeBlock || GhostCodeBlock;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        code: (__VLS_ctx.code), title: (__VLS_ctx.label), foldLines: (__VLS_ctx.foldLines), messages: (__VLS_ctx.messages),
    }));
    const __VLS_2 = __VLS_1({
        code: (__VLS_ctx.code),
        title: (__VLS_ctx.label),
        foldLines: (__VLS_ctx.foldLines),
        messages: (__VLS_ctx.messages),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { title: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-hidden': "true",
        });
        (__VLS_ctx.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
        });
        (__VLS_ctx.label);
        // @ts-ignore
        [code, label, label, foldLines, messages, title, visuallyHiddenStyle,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
