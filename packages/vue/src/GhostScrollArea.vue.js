import { computed, useAttrs, useTemplateRef, watch } from 'vue';
import { useGhostScrollArea } from './use-ghost-scroll-area';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    orientation: 'vertical',
    type: 'auto',
    stickToBottom: false,
    stuck: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const element = useTemplateRef('element');
const { as, rootProps, scheduleOverflowMeasure, scrollToBottom } = useGhostScrollArea({
    as: () => props.as,
    label: () => props.label,
    orientation: () => props.orientation,
    type: () => props.type,
    stickToBottom: () => props.stickToBottom,
    stuck: () => props.stuck,
    onStuckChange: (next) => {
        emit('update:stuck', next);
    },
}, element);
const hostAttrs = computed(() => ({
    ...attrs,
    ...rootProps.value,
    class: [attrs.class, rootProps.value.class],
    style: [attrs.style, rootProps.value.style],
}));
watch(() => element.value, () => {
    scheduleOverflowMeasure();
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value ?? undefined;
    },
    scrollToBottom,
});
const __VLS_defaults = {
    as: 'div',
    orientation: 'vertical',
    type: 'auto',
    stickToBottom: false,
    stuck: undefined,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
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
        ref: "element", ...(__VLS_unwrap(hostAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "element",
        ...(__VLS_unwrap(hostAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_7({});
    // @ts-ignore
    [as, hostAttrs,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
