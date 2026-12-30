import { computed, inject, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { injectCommandPaletteContext } from './command-palette-context';
import { createDialogPartExposed, resolveDialogHtmlElement, } from './dialog-shared';
import { ghostCommandPaletteGroupLabelKey, } from './ghost-command-palette';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const __VLS_props = withDefaults(defineProps(), {
    as: 'div',
});
injectCommandPaletteContext('GhostCommandPaletteLabel');
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const groupLabel = inject(ghostCommandPaletteGroupLabelKey, null);
const generatedId = useGhostId('ghost-command-palette-label');
// A consumer `id` wins so existing `aria-labelledby` references keep working.
const labelId = computed(() => {
    const custom = attrs['id'];
    return typeof custom === 'string' && custom.length > 0
        ? custom
        : generatedId.value;
});
watch(labelId, (id) => {
    groupLabel?.setLabelId(id);
}, { immediate: true });
onUnmounted(() => {
    groupLabel?.setLabelId(null);
});
const labelAttrs = computed(() => ({
    ...attrs,
    id: labelId.value,
    'data-part': 'label',
    class: ['ghost-command-palette-label', attrs.class],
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
        ref: "host", ...(__VLS_unwrap(labelAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(labelAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_8 = {};
    // @ts-ignore
    [as, labelAttrs,];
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
