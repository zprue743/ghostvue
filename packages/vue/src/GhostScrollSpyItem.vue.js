import { computed, inject, useTemplateRef } from 'vue';
import { ghostScrollSpyContextKey, resolveScrollSpyHtmlElement, } from './ghost-scroll-spy';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    as: 'li',
    target: '',
});
const context = inject(ghostScrollSpyContextKey);
if (!context) {
    throw new Error('GhostScrollSpyItem must be used inside GhostScrollSpy');
}
const hostRef = useTemplateRef({});
const element = computed(() => resolveScrollSpyHtmlElement(hostRef.value));
const active = computed(() => props.target.length > 0 ? context.isActive(props.target) : false);
const itemAttrs = computed(() => ({
    class: 'ghost-scroll-spy-item',
    'data-part': 'item',
    ...(active.value ? { 'data-state': 'active' } : {}),
}));
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    as: 'li',
    target: '',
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
    __VLS_withDotValue(itemAttrs, {});
    const __VLS_0 = (props.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...({ ...itemAttrs.value, ...__VLS_ctx.$attrs, class: [itemAttrs.value.class, __VLS_ctx.$attrs.class] }),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...({ ...itemAttrs.value, ...__VLS_ctx.$attrs, class: [itemAttrs.value.class, __VLS_ctx.$attrs.class] }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_8 = {};
    // @ts-ignore
    [itemAttrs, itemAttrs, $attrs, $attrs,];
    var __VLS_6 = __VLS_5, __VLS_9 = __VLS_8;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
        __VLS_TemplateRefs: {},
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
