import { computed, inject, onBeforeUnmount, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostCalendarContextKey, resolveCalendarHtmlElement, } from './ghost-calendar';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), { as: 'h2' });
const context = inject(ghostCalendarContextKey);
if (!context) {
    throw new Error('GhostCalendarHeading must be used inside GhostCalendar');
}
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const element = computed(() => resolveCalendarHtmlElement(hostRef.value));
const defaultId = useGhostId('ghost-calendar-heading');
const headingId = computed(() => {
    const custom = attrs['id'];
    return typeof custom === 'string' && custom.length > 0
        ? custom
        : defaultId.value;
});
watch(headingId, (id) => {
    context.registerHeadingId(id);
}, { immediate: true });
// Before a replacement heading runs setup, so its id is not cleared.
onBeforeUnmount(() => {
    context.unregisterHeadingId();
});
const label = computed(() => context.monthYearLabel.value);
const headingAttrs = computed(() => {
    const rest = { ...attrs };
    delete rest['id'];
    return {
        ...rest,
        id: headingId.value,
        class: ['ghost-calendar-heading', attrs.class],
        'data-part': 'heading',
        'data-ghost-calendar': '',
    };
});
const __VLS_slots = defineSlots();
void __VLS_slots;
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = { as: 'h2' };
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
    __VLS_withDotValue(context, {});
    const __VLS_0 = (props.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(__VLS_unwrap(headingAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(headingAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_9({
        label: (__VLS_unwrap(label, {})),
        visibleMonth: (context.value.visibleMonth.value),
    });
    (__VLS_unwrap(label, {}));
    // @ts-ignore
    [headingAttrs, label, label, context,];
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
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
