import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import { ghostCalendarContextKey, resolveCalendarHtmlElement, } from './ghost-calendar';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const __VLS_props = withDefaults(defineProps(), { as: 'div' });
const context = inject(ghostCalendarContextKey);
if (!context) {
    throw new Error('GhostCalendarHeader must be used inside GhostCalendar');
}
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const element = computed(() => resolveCalendarHtmlElement(hostRef.value));
const headerAttrs = computed(() => ({
    role: 'group',
    'data-part': 'header',
    'data-ghost-calendar': '',
    'aria-label': attrs['aria-label'] ?? 'Calendar navigation',
    ...attrs,
    // Merge rather than replace so a consumer class keeps the part hook.
    class: ['ghost-calendar-header', attrs.class],
}));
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
const __VLS_defaults = { as: 'div' };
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
        ref: "host", ...(__VLS_unwrap(headerAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(headerAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_8 = {};
    // @ts-ignore
    [as, headerAttrs,];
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
