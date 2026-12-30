import { computed, useTemplateRef } from 'vue';
import { formatYearLabels } from './calendar-intl';
import { clampToCalendarBounds, injectCalendar, nearestAvailableMonth, useCalendarSelect, } from './use-calendar-select';
const { defineProps, defineExpose, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const __VLS_props = defineProps();
const context = injectCalendar('GhostCalendarYearSelect');
const host = useTemplateRef('host');
/** Years listed on a side that has no bound. */
const REACH = 100;
const LAST_YEAR = 9999;
const current = computed(() => context.visibleMonth.value.year);
const years = computed(() => {
    const anchor = clampToCalendarBounds(context.today.value ?? context.firstVisibleMonth, context).year;
    const first = Math.max(context.minValue.value?.year ?? anchor - REACH, 1);
    const last = Math.min(context.maxValue.value?.year ?? anchor + REACH, LAST_YEAR);
    const list = Array.from({ length: Math.max(last - first + 1, 0) }, (_, index) => first + index);
    // The buttons can move past either end.
    if (current.value < first) {
        list.unshift(current.value);
    }
    else if (current.value > last) {
        list.push(current.value);
    }
    return list;
});
const options = computed(() => {
    const labels = formatYearLabels(years.value, context.visibleMonth.value.month, context.locale.value);
    return years.value.map((value, index) => ({
        value,
        label: labels[index] ?? String(value),
    }));
});
const { selectAttrs, handleChange } = useCalendarSelect({
    part: 'year-select',
    label: 'Year',
    context,
    host,
    current: () => current.value,
    monthFor: (year) => nearestAvailableMonth(context.visibleMonth.value.set({ year, day: 1 }), context),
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
