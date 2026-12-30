import { computed, provide, shallowRef } from 'vue';
import { ghostCalendarContextKey, } from './ghost-calendar';
import { useConfigLocale } from './ghost-config-provider';
import { applyCalendarFocusTabStops } from './sync-calendar-focus-tab-stops';
import { useGhostCalendar } from './use-ghost-calendar';
import { useGhostVisuallyHidden } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    const props = withDefaults(defineProps(), {
        modelValue: undefined,
        defaultValue: undefined,
        // The generic default is `'single'` too; only the type needs help.
        selectionMode: 'single',
        minValue: undefined,
        maxValue: undefined,
        isDateDisabled: undefined,
        locale: undefined,
        weekStartsOn: undefined,
        visibleMonth: undefined,
        defaultVisibleMonth: undefined,
        today: undefined,
        disabled: false,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const FOCUSABLE_CELL_CONTROL = 'button, [href], input, select, textarea, [tabindex]';
    const gridElement = shallowRef(null);
    const liveRegion = useGhostVisuallyHidden();
    const resolvedLocale = useConfigLocale(props);
    const calendar = useGhostCalendar({
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        selectionMode: () => props.selectionMode ?? 'single',
        minValue: () => props.minValue,
        maxValue: () => props.maxValue,
        isDateDisabled: () => props.isDateDisabled,
        locale: resolvedLocale,
        weekStartsOn: () => props.weekStartsOn,
        visibleMonth: () => props.visibleMonth,
        defaultVisibleMonth: () => props.defaultVisibleMonth,
        today: () => props.today,
        disabled: () => props.disabled,
        onValueChange: (next) => {
            // Sound: the only write is `selectDate`, which builds the mode's shape
            // from calendar dates.
            emit('update:modelValue', next);
        },
        onSelect: (date) => {
            emit('select', date);
        },
        onVisibleMonthChange: (month) => {
            emit('update:visibleMonth', month);
        },
    });
    /** Date key of the grid's tab stop; unset when no visible date can take focus. */
    function tabStopKey() {
        return calendar.gridDates.value.find(calendar.isDateFocused)?.toString();
    }
    /**
     * Control for the roving focus date inside the mounted grid. Reads the cell by
     * its date key rather than its `tabindex`, because tab stops are synced in a
     * post-flush watcher that may not have run yet when a wrapper asks.
     */
    function resolveFocusTarget() {
        const grid = gridElement.value;
        const dateKey = tabStopKey();
        if (!grid || !dateKey) {
            return null;
        }
        const cell = grid.querySelector(`[data-ghost-calendar-date="${dateKey}"]`);
        if (!cell) {
            return null;
        }
        return cell.matches(FOCUSABLE_CELL_CONTROL)
            ? cell
            : cell.querySelector(FOCUSABLE_CELL_CONTROL);
    }
    let __VLS_exposed;
    defineExpose({
        get element() {
            return null;
        },
    });
    provide(ghostCalendarContextKey, {
        ...calendar,
        minValue: computed(() => props.minValue),
        maxValue: computed(() => props.maxValue),
        firstVisibleMonth: calendar.visibleMonth.value,
        setGridElement(element) {
            gridElement.value = element;
        },
        syncFocusedTabStops(gridRoot) {
            // Non-button cells have no native `disabled`, so a disabled root must
            // clear their tab stop here too.
            applyCalendarFocusTabStops(gridRoot, calendar.disabled.value ? undefined : tabStopKey());
        },
        focusTarget: {
            ready: computed(() => gridElement.value !== null),
            resolve: resolveFocusTarget,
        },
    });
    const __VLS_defaults = {
        modelValue: undefined,
        defaultValue: undefined,
        // The generic default is `'single'` too; only the type needs help.
        selectionMode: 'single',
        minValue: undefined,
        maxValue: undefined,
        isDateDisabled: undefined,
        locale: undefined,
        weekStartsOn: undefined,
        visibleMonth: undefined,
        defaultVisibleMonth: undefined,
        today: undefined,
        disabled: false,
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
        __VLS_withDotValue(calendar, {});
        __VLS_withDotValue(liveRegion, {});
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({
            modelValue: calendar.value.modelValue.value,
            visibleMonth: (calendar.value.visibleMonth.value),
            selectionMode: (calendar.value.selectionMode.value),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-live': "polite",
            ...{ class: "ghost-calendar-live" },
            ...(liveRegion.value.rootProps.value),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-calendar-live']} */ ;
        (calendar.value.announceMonth.value);
        // @ts-ignore
        [calendar, calendar, calendar, calendar, liveRegion,];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
