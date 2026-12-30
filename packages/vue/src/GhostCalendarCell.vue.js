import { isSameMonth } from '@internationalized/date';
import { computed, inject, useAttrs, useTemplateRef, watch } from 'vue';
import { formatCalendarDateLabel } from './calendar-intl';
import { ghostCalendarContextKey, resolveCalendarHtmlElement, } from './ghost-calendar';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), { as: 'button', cellText: undefined });
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostCalendarContextKey);
if (!injected) {
    throw new Error('GhostCalendarCell must be used inside GhostCalendar');
}
const context = injected;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const element = computed(() => resolveCalendarHtmlElement(hostRef.value));
const isNativeButton = computed(() => props.as === 'button');
const focusDisabled = computed(() => context.isDateFocusDisabled(props.date));
const unavailable = computed(() => context.isDateUnavailable(props.date));
const selectionDisabled = computed(() => context.isDateSelectionDisabled(props.date));
const focused = computed(() => context.isDateFocused(props.date));
const state = computed(() => context.getCellState(props.date));
const outsideMonth = computed(() => !isSameMonth(props.date, context.visibleMonth.value));
const isToday = computed(() => {
    const today = context.today.value;
    return today ? props.date.compare(today) === 0 : false;
});
// What the cell's accessible name starts with: a full localized date.
// The slot also passes it as `formattedDate`, a deprecated alias kept until
// at least 1.0 so existing #cell templates keep compiling.
const accessibleLabel = computed(() => formatCalendarDateLabel(props.date, context.locale.value));
const selected = computed(() => state.value !== 'none' && state.value !== 'range-middle');
// Dates outside min/max, and every date of a disabled root, cannot take focus.
const receivesTabStop = computed(() => focused.value && !focusDisabled.value);
const slotProps = computed(() => ({
    date: props.date,
    disabled: selectionDisabled.value,
    selected: selected.value,
    focused: focused.value,
    today: isToday.value,
    outsideMonth: outsideMonth.value,
    state: state.value,
    accessibleLabel: accessibleLabel.value,
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- the alias must keep its value until removal.
    formattedDate: accessibleLabel.value,
}));
const cellAttrs = computed(() => {
    const rest = { ...attrs };
    delete rest['type'];
    delete rest['tabindex'];
    const text = props.cellText?.(slotProps.value);
    const base = {
        ...rest,
        role: 'gridcell',
        class: ['ghost-calendar-cell', attrs.class],
        'data-part': 'cell',
        'data-ghost-calendar': '',
        'data-ghost-calendar-date': props.date.toString(),
        'data-outside-month': outsideMonth.value ? '' : undefined,
        'data-today': isToday.value ? '' : undefined,
        // Announces "current date" so today is not conveyed by styling alone.
        'aria-current': isToday.value ? 'date' : undefined,
        'data-state': state.value,
        tabindex: receivesTabStop.value ? 0 : -1,
        'aria-label': accessibleLabel.value + (text ? `, ${text}` : ''),
        'aria-selected': state.value === 'none' ? 'false' : 'true',
    };
    if (isNativeButton.value) {
        base['type'] = attrs['type'] ?? 'button';
        base['disabled'] = focusDisabled.value;
        if ((unavailable.value || outsideMonth.value) &&
            !focusDisabled.value &&
            !context.disabled.value) {
            base['aria-disabled'] = 'true';
        }
    }
    else if (selectionDisabled.value || context.disabled.value) {
        base['aria-disabled'] = 'true';
    }
    return base;
});
watch(() => [focused.value, context.disabled.value], () => {
    const grid = element.value?.closest('[data-part="grid"]');
    if (grid instanceof HTMLElement) {
        context.syncFocusedTabStops(grid);
    }
}, { flush: 'post' });
function handleClick(event) {
    if (selectionDisabled.value || context.disabled.value) {
        event.preventDefault();
        return;
    }
    context.selectDate(props.date);
}
function handleFocus() {
    if (!context.disabled.value) {
        context.setFocusedDate(props.date, { announce: false });
    }
}
function handleKeydown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
        if (selectionDisabled.value || context.disabled.value) {
            event.preventDefault();
            return;
        }
        if (!(element.value instanceof HTMLButtonElement)) {
            event.preventDefault();
            context.selectDate(props.date);
        }
    }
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
const __VLS_defaults = { as: 'button', cellText: undefined };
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
        ...{ 'onClick': {} }, ...{ 'onFocus': {} }, ...{ 'onKeydown': {} }, ref: "host", ...(__VLS_unwrap(cellAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        ...{ 'onFocus': {} },
        ...{ 'onKeydown': {} },
        ref: "host",
        ...(__VLS_unwrap(cellAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (handleClick),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.focus} */
        onFocus: (handleFocus),
    };
    void __VLS_7;
    const __VLS_8 = {
        /** @type {typeof __VLS_5.keydown} */
        onKeydown: (handleKeydown),
    };
    void __VLS_8;
    var __VLS_9;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_13 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_13({
        ...(__VLS_unwrap(slotProps, {})),
    });
    (__VLS_ctx.date.day);
    // @ts-ignore
    [as, cellAttrs, slotProps, date,];
    var __VLS_10 = __VLS_9;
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
