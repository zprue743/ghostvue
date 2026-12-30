import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostCalendarContextKey, resolveCalendarHtmlElement, } from './ghost-calendar';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { as = 'button' } = __VLS_props;
    const injected = inject(ghostCalendarContextKey);
    if (!injected) {
        throw new Error('GhostCalendarPrevButton must be used inside GhostCalendar');
    }
    const context = injected;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveCalendarHtmlElement(hostRef.value));
    const isNativeButton = computed(() => as === 'button');
    const buttonAttrs = computed(() => {
        const rest = { ...attrs };
        return {
            ...rest,
            ...disabledClickGuard(context.disabled.value),
            type: isNativeButton.value ? (attrs['type'] ?? 'button') : attrs['type'],
            class: ['ghost-calendar-prev', attrs.class],
            'data-part': 'prev',
            'data-ghost-calendar': '',
            'aria-label': attrs['aria-label'] ?? 'Previous month',
            disabled: context.disabled.value ? true : attrs['disabled'],
        };
    });
    function handleClick(event) {
        if (context.disabled.value) {
            event.preventDefault();
            return;
        }
        context.goToPreviousMonth();
    }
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
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, ref: "host", ...(__VLS_unwrap(buttonAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ref: "host",
            ...(__VLS_unwrap(buttonAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleClick),
        };
        void __VLS_6;
        var __VLS_7;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_10 = {};
        // @ts-ignore
        [buttonAttrs,];
        var __VLS_8 = __VLS_7, __VLS_11 = __VLS_10;
        // @ts-ignore
        [];
        return {
            __VLS_Slots: {},
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
