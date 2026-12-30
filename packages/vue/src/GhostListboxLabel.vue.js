import { computed, inject, mergeProps, onBeforeUnmount, useAttrs, useTemplateRef, } from 'vue';
import { ghostListboxGroupContextKey, resolveListboxHtmlElement, } from './ghost-listbox';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
// Fallthrough attributes are merged in `labelAttrs` so a consumer
// `data-part` cannot replace the label's styling hook.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    as: 'div',
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const group = inject(ghostListboxGroupContextKey, null);
const attrs = useAttrs();
const hostRef = useTemplateRef('host');
const element = computed(() => resolveListboxHtmlElement(hostRef.value));
const fallbackId = useGhostId('ghost-listbox-label');
const labelId = computed(() => {
    const custom = attrs['id'];
    if (typeof custom === 'string' && custom.length > 0) {
        return custom;
    }
    return group ? group.defaultLabelId.value : fallbackId.value;
});
// Consumer attributes first so the owned id and data-part win; class and
// style merge. A consumer id is already honored through labelId.
const labelAttrs = computed(() => mergeProps(attrs, {
    id: labelId.value,
    class: 'ghost-listbox-label',
    'data-part': 'label',
}));
// Registered in setup so the group's `aria-labelledby` is in server HTML.
const unregister = group?.registerLabel(() => labelId.value);
onBeforeUnmount(() => {
    unregister?.();
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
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
    const __VLS_0 = (props.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(__VLS_unwrap(labelAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(labelAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_7({});
    // @ts-ignore
    [labelAttrs,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
