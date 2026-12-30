import { inject, useTemplateRef } from 'vue';
import { ghostAccordionItemContextKey, } from './ghost-accordion';
import GhostCollapsibleContent from './GhostCollapsibleContent.vue';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
// Only the presence of the item context is required here; GhostCollapsibleContent
// reads the open state from the collapsible context the item provides.
if (!inject(ghostAccordionItemContextKey)) {
    throw new Error('GhostAccordionContent must be used inside GhostAccordionItem');
}
const __VLS_props = withDefaults(defineProps(), {
    as: 'div',
    disableAnimation: false,
    lazy: false,
});
const innerRef = useTemplateRef('inner');
let __VLS_exposed;
defineExpose({
    get element() {
        return innerRef.value?.element ?? null;
    },
    focus(options) {
        innerRef.value?.focus(options);
    },
    blur() {
        innerRef.value?.blur();
    },
});
const __VLS_defaults = {
    as: 'div',
    disableAnimation: false,
    lazy: false,
};
void __VLS_defaults;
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
    const __VLS_0 = GhostCollapsibleContent || GhostCollapsibleContent;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "inner", as: (__VLS_ctx.as), disableAnimation: (__VLS_ctx.disableAnimation), lazy: (__VLS_ctx.lazy),
    }));
    const __VLS_2 = __VLS_1({
        ref: "inner",
        as: (__VLS_ctx.as),
        disableAnimation: (__VLS_ctx.disableAnimation),
        lazy: (__VLS_ctx.lazy),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    (__VLS_ctx.$attrs);
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_6 = {};
    // @ts-ignore
    [as, disableAnimation, lazy, $attrs,];
    var __VLS_7 = __VLS_6;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
