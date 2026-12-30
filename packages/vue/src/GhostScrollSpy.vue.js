import { computed, provide, useAttrs, useTemplateRef, watch } from 'vue';
import { ghostScrollSpyContextKey, resolveScrollSpyHtmlElement, } from './ghost-scroll-spy';
import { useGhostScrollSpy } from './use-ghost-scroll-spy';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    as: 'nav',
    label: 'Page sections',
    orientation: 'vertical',
    scrollBehavior: 'smooth',
    historyMode: 'replace',
    focusTarget: true,
    travelSettleMs: 180,
    beforeFirst: 'first',
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const scrollSpy = useGhostScrollSpy({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    orientation: () => props.orientation,
    container: () => props.container,
    probeOffset: () => props.probeOffset,
    endThreshold: () => props.endThreshold,
    scrollBehavior: () => props.scrollBehavior,
    historyMode: () => props.historyMode,
    focusTarget: () => props.focusTarget,
    travelSettleMs: () => props.travelSettleMs,
    beforeFirst: () => props.beforeFirst,
    onValueChange: (next) => {
        emit('update:modelValue', next);
    },
    onActivate: (detail) => {
        emit('activate', detail);
    },
});
const element = computed(() => resolveScrollSpyHtmlElement(hostRef.value));
watch(element, (next) => {
    scrollSpy.attachRoot(next);
}, { immediate: true });
const rootAttrs = computed(() => {
    const rest = { ...attrs };
    const ariaLabel = typeof rest['aria-label'] === 'string' ? rest['aria-label'] : undefined;
    const ariaLabelledby = typeof rest['aria-labelledby'] === 'string'
        ? rest['aria-labelledby']
        : undefined;
    if (!ariaLabel && !ariaLabelledby) {
        rest['aria-label'] = props.label;
    }
    return {
        ...rest,
        class: ['ghost-scroll-spy', attrs.class],
        'data-part': 'root',
        'data-orientation': scrollSpy.orientation.value,
    };
});
provide(ghostScrollSpyContextKey, {
    orientation: scrollSpy.orientation,
    activeId: scrollSpy.activeId,
    isActive: (target, registrationId) => scrollSpy.isActive(target, registrationId),
    registerItem: (id, target, disabled, getLinkElement) => {
        scrollSpy.registerItem(id, target, disabled, getLinkElement);
    },
    unregisterItem: (id) => {
        scrollSpy.unregisterItem(id);
    },
    setItemDisabled: (id, disabled) => {
        scrollSpy.setItemDisabled(id, disabled);
    },
    handleActivate: (detail) => {
        scrollSpy.handleActivate(detail);
    },
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    get activeId() {
        return scrollSpy.activeId.value;
    },
    scrollTo(targetId, options) {
        scrollSpy.scrollTo(targetId, options);
    },
    measure() {
        scrollSpy.measure();
    },
});
const __VLS_defaults = {
    as: 'nav',
    label: 'Page sections',
    orientation: 'vertical',
    scrollBehavior: 'smooth',
    historyMode: 'replace',
    focusTarget: true,
    travelSettleMs: 180,
    beforeFirst: 'first',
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
    __VLS_withDotValue(scrollSpy, {});
    const __VLS_0 = (props.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(__VLS_unwrap(rootAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(rootAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_9({
        activeId: (scrollSpy.value.activeId.value),
        travelDirection: (scrollSpy.value.travelDirection.value),
        itemCount: (scrollSpy.value.itemCount.value),
        scrollTo: (scrollSpy.value.scrollTo),
    });
    // @ts-ignore
    [rootAttrs, scrollSpy, scrollSpy, scrollSpy, scrollSpy,];
    var __VLS_6 = __VLS_5;
    // @ts-ignore
    [];
    return {
        __VLS_TemplateRefs: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
