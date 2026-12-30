import { computed, useAttrs, useTemplateRef } from 'vue';
import { injectCommandPaletteContext } from './command-palette-context';
import { createDialogPartExposed, resolveDialogHtmlElement, } from './dialog-shared';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const __VLS_props = withDefaults(defineProps(), {
    as: 'div',
});
const context = injectCommandPaletteContext('GhostCommandPaletteEmpty');
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const visible = computed(() => context.isOpen.value &&
    !context.loading.value &&
    context.itemCount.value === 0);
const emptyAttrs = computed(() => ({
    ...attrs,
    'data-part': 'empty',
    class: ['ghost-command-palette-empty', attrs.class],
}));
let __VLS_exposed;
defineExpose(createDialogPartExposed(() => resolveDialogHtmlElement(hostRef.value)));
const __VLS_defaults = {
    as: 'div',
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
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(__VLS_unwrap(emptyAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(emptyAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    const __VLS_5 = __VLS_asFunctionalDirective(__VLS_directives.vShow, {});
    __VLS_5(__VLS_nonNull(null), { ...__VLS_directiveBindingRestFields, value: (__VLS_unwrap(visible, {})), }, ...__VLS_directiveHookArgsRest(__VLS_5));
    var __VLS_6;
    var __VLS_3;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_9 = {};
    // @ts-ignore
    [as, emptyAttrs, visible,];
    var __VLS_7 = __VLS_6, __VLS_10 = __VLS_9;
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
