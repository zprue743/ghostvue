import { computed, useAttrs, useTemplateRef } from 'vue';
import { injectCommandPaletteContext } from './command-palette-context';
import { createDialogPartExposed, resolveDialogHtmlElement, } from './dialog-shared';
import { useGhostSeparator } from './use-ghost-separator';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    as: 'div',
});
injectCommandPaletteContext('GhostCommandPaletteSeparator');
const attrs = useAttrs();
const hostRef = useTemplateRef({});
/*
 * Always decorative (C5): a listbox may only own options and groups, so a
 * `role="separator"` child would be invalid. `role="none"` keeps the divider
 * purely visual; it is never a highlight or focus target.
 */
const { rootProps, as } = useGhostSeparator({
    as: () => props.as,
    decorative: true,
    orientation: 'horizontal',
});
const separatorAttrs = computed(() => ({
    ...attrs,
    ...rootProps.value,
    'data-part': 'separator',
    class: ['ghost-command-palette-separator', attrs.class],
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
    const __VLS_0 = (__VLS_unwrap(as, {}));
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(__VLS_unwrap(separatorAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(separatorAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    var __VLS_6 = __VLS_5;
    // @ts-ignore
    [as, separatorAttrs,];
    return {
        __VLS_TemplateRefs: {},
    };
};
void [__VLS_template, {}];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
export default {};
