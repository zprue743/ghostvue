import { computed, useAttrs, useTemplateRef } from 'vue';
import { injectCommandPaletteContext } from './command-palette-context';
import { useDialogLabelPart } from './dialog-shared';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const __VLS_props = withDefaults(defineProps(), {
    as: 'h2',
});
const context = injectCommandPaletteContext('GhostCommandPaletteTitle');
const attrs = useAttrs();
const hostRef = useTemplateRef({});
// Registers the title id so the content is labelled by it (C2). There is no
// hidden default title: a palette without a Title or aria-label on the
// content logs GHOST002 in development.
const { labelAttrs, exposed } = useDialogLabelPart(context.dialog, 'title', hostRef);
const titleAttrs = computed(() => ({
    ...labelAttrs.value,
    class: ['ghost-command-palette-title', attrs.class],
}));
let __VLS_exposed;
defineExpose(exposed);
const __VLS_defaults = {
    as: 'h2',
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
        ref: "host", ...(__VLS_unwrap(titleAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(titleAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_8 = {};
    // @ts-ignore
    [as, titleAttrs,];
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
