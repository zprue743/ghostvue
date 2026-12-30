import { computed, useTemplateRef } from 'vue';
import { formatMonthNames } from './calendar-intl';
import { injectCalendar, nearestAvailableMonth, useCalendarSelect, } from './use-calendar-select';
const { defineProps, defineExpose, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const __VLS_props = defineProps();
const context = injectCalendar('GhostCalendarMonthSelect');
const host = useTemplateRef('host');
const current = computed(() => context.visibleMonth.value.month);
const names = computed(() => formatMonthNames(context.locale.value));
const options = computed(() => names.value.map((label, index) => {
    const month = context.visibleMonth.value.set({ month: index + 1, day: 1 });
    return {
        value: index + 1,
        label,
        // A month without a date inside the bounds.
        disabled: nearestAvailableMonth(month, context).compare(month) !== 0,
    };
}));
const { selectAttrs, handleChange } = useCalendarSelect({
    part: 'month-select',
    label: 'Month',
    context,
    host,
    current: () => current.value,
    monthFor: (month) => context.visibleMonth.value.set({ month, day: 1 }),
});
let __VLS_exposed;
defineExpose({
    get element() {
        return host.value;
    },
    focus(options) {
        host.value?.focus(options);
    },
    blur() {
        host.value?.blur();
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
    __VLS_withDotValue(current, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
        ...{ onChange: (__VLS_unwrap(handleChange, {})) },
        ref: "host",
        ...(__VLS_unwrap(selectAttrs, {})),
    });
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(options, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
            key: (option.value),
            value: (option.value),
            disabled: (option.disabled),
            selected: (option.value === current.value),
        });
        (option.label);
        // @ts-ignore
        [handleChange, selectAttrs, options, current,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
export default {};
