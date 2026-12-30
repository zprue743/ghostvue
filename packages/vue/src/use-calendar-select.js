import { computed, inject, nextTick, onMounted, useAttrs, watch, } from 'vue';
import { clampToSupportedDates, compareCalendarDate, toCalendarDate, } from './calendar-date-math';
import { ghostCalendarContextKey, } from './ghost-calendar';
export function injectCalendar(part) {
    const context = inject(ghostCalendarContextKey);
    if (!context) {
        throw new Error(`${part} must be used inside GhostCalendar`);
    }
    return context;
}
/** The date itself, or the bound of the calendar that it lies beyond. */
export function clampToCalendarBounds(date, { minValue, maxValue }) {
    const min = minValue.value;
    const max = maxValue.value;
    if (min && compareCalendarDate(date, min) < 0) {
        return clampToSupportedDates(toCalendarDate(min));
    }
    if (max && compareCalendarDate(date, max) > 0) {
        return clampToSupportedDates(toCalendarDate(max));
    }
    return date;
}
/**
 * The first of the month nearest to `month` that has a date inside the bounds.
 * `month` is the first day of its month, which can lie before `minValue` in a
 * month that `minValue` itself is in, so the month is compared and not the day.
 */
export function nearestAvailableMonth(month, context) {
    return clampToCalendarBounds(month, context).set({ day: 1 });
}
/** What the month and the year select share: attributes, change and value. */
export function useCalendarSelect(options) {
    const { context, host } = options;
    const attrs = useAttrs();
    const selectAttrs = computed(() => {
        const rest = { ...attrs };
        // The calendar owns the value, and one month shows at a time.
        delete rest['value'];
        delete rest['multiple'];
        return {
            ...rest,
            class: [`ghost-calendar-${options.part}`, attrs.class],
            'data-part': options.part,
            'data-ghost-calendar': '',
            'aria-label': attrs['aria-label'] ??
                (attrs['aria-labelledby'] ? undefined : options.label),
            disabled: context.disabled.value ? true : attrs['disabled'],
        };
    });
    /** The browser changes a select by itself, so the shown month is put back. */
    function showCurrent() {
        if (host.value) {
            host.value.value = String(options.current());
        }
    }
    function handleChange() {
        const chosen = Number(host.value?.value);
        const from = context.visibleMonth.value;
        const month = options.monthFor(chosen);
        context.visibleMonth.value = month;
        // The select reads its own new value. Only a month that changed along with
        // the year needs words. The text is emptied otherwise, so that the same
        // month is read out again the next time.
        context.announceMonth.value = '';
        // A parent that controls the month can refuse the change.
        void nextTick(() => {
            const shown = context.visibleMonth.value;
            if (options.part === 'year-select' && shown.month !== from.month) {
                context.announceMonth.value = context.monthYearLabel.value;
            }
            showCurrent();
        });
    }
    onMounted(showCurrent);
    watch(() => context.visibleMonth.value.toString(), showCurrent, {
        flush: 'post',
    });
    return { selectAttrs, handleChange };
}
