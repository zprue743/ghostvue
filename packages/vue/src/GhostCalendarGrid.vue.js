import { computed, inject, nextTick, onMounted, onUnmounted, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostCalendarContextKey, resolveCalendarHtmlElement, } from './ghost-calendar';
import GhostCalendarCell from './GhostCalendarCell.vue';
import { resolveTextDirection } from './text-direction';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const __VLS_props = withDefaults(defineProps(), { as: 'div', cellText: undefined });
const injected = inject(ghostCalendarContextKey);
if (!injected) {
    throw new Error('GhostCalendarGrid must be used inside GhostCalendar');
}
const context = injected;
const hostRef = useTemplateRef({});
const element = computed(() => resolveCalendarHtmlElement(hostRef.value));
/** Set during grid keyboard moves so post-flush focus follows re-rendered cells. */
const pendingKeyboardFocus = shallowRef(false);
const attrs = useAttrs();
// Consumer attributes fall through like every other calendar part, and the
// consumer class is merged with the part class rather than replacing it. The
// grid role, part hooks, disabled state, and the heading relationship stay
// component-owned so the grid keeps its APG semantics; a consumer
// `aria-labelledby` applies only when no `GhostCalendarHeading` is mounted.
const gridAttrs = computed(() => ({
    ...attrs,
    role: 'grid',
    class: ['ghost-calendar-grid', attrs.class],
    'data-part': 'grid',
    'data-ghost-calendar': '',
    'aria-labelledby': context.headingId.value ?? attrs['aria-labelledby'],
    // The text of the heading that is missing.
    'aria-label': attrs['aria-label'] ??
        (context.headingId.value || attrs['aria-labelledby']
            ? undefined
            : context.monthYearLabel.value),
    'aria-multiselectable': context.selectionMode.value === 'multiple' ? 'true' : undefined,
    'aria-disabled': context.disabled.value ? 'true' : undefined,
}));
const __VLS_slots = defineSlots();
void __VLS_slots;
function focusRovingTabStop() {
    const grid = element.value;
    if (!grid) {
        return;
    }
    context.syncFocusedTabStops(grid);
    grid
        .querySelector('[data-ghost-calendar-date][tabindex="0"]')
        ?.focus();
}
function moveKeyboardFocus(action) {
    pendingKeyboardFocus.value = true;
    action();
    // A key pressed at a bound changes nothing, so the watcher below never
    // consumes the request. Drop it after this flush, or the next month button
    // press would pull focus from the button into the grid.
    void nextTick(() => {
        pendingKeyboardFocus.value = false;
    });
}
function handleKeydown(event) {
    // Alt, Control and Meta combinations are browser and system shortcuts.
    if (context.disabled.value ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey) {
        return;
    }
    const rtl = resolveTextDirection(element.value) === 'rtl';
    const turnPage = event.shiftKey
        ? context.focusNextYear
        : context.focusNextMonth;
    const moves = {
        ArrowRight: () => {
            context.focusNextDay(rtl);
        },
        ArrowLeft: () => {
            context.focusNextDay(!rtl);
        },
        ArrowDown: () => {
            context.focusNextWeek(false);
        },
        ArrowUp: () => {
            context.focusNextWeek(true);
        },
        Home: () => {
            context.focusWeekBoundary(false);
        },
        End: () => {
            context.focusWeekBoundary(true);
        },
        PageDown: () => {
            turnPage(false);
        },
        PageUp: () => {
            turnPage(true);
        },
    };
    const move = moves[event.key];
    if (move) {
        event.preventDefault();
        moveKeyboardFocus(move);
    }
}
function syncTabStops() {
    const grid = element.value;
    if (grid) {
        context.syncFocusedTabStops(grid);
        context.setGridElement(grid);
    }
}
/**
 * Pressing a date of the next or previous month focuses it, which shows its
 * month, and that replaces the pressed cell. Read before the new month renders.
 */
let hadFocus = false;
watch(() => context.visibleMonth.value.toString(), () => {
    hadFocus = element.value?.contains(document.activeElement) ?? false;
});
watch(() => [
    context.focusedDate.value.toString(),
    context.visibleMonth.value.toString(),
    context.disabled.value,
], () => {
    syncTabStops();
    const lostFocus = hadFocus && document.activeElement === document.body;
    hadFocus = false;
    if (pendingKeyboardFocus.value || lostFocus) {
        pendingKeyboardFocus.value = false;
        // This post-flush callback runs after a new month has rendered. Focus it
        // now, not in a later frame: the old cell is gone, so until then focus is
        // on the body, where the next key of a fast repeat scrolls the page.
        focusRovingTabStop();
    }
}, { flush: 'post' });
onMounted(() => {
    const grid = element.value;
    if (grid) {
        grid.addEventListener('keydown', handleKeydown);
        context.setGridElement(grid);
        syncTabStops();
    }
});
onUnmounted(() => {
    const grid = element.value;
    if (grid) {
        grid.removeEventListener('keydown', handleKeydown);
    }
    context.setGridElement(null);
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        const grid = element.value;
        if (!grid) {
            return;
        }
        const tabStop = grid.querySelector('[data-ghost-calendar-date][tabindex="0"]');
        (tabStop ?? grid).focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = { as: 'div', cellText: undefined };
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
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(__VLS_unwrap(gridAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(gridAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-calendar-weekdays" },
        role: "row",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-calendar-weekdays']} */ ;
    const __VLS_8 = __VLS_tryAsConstant((context.value.weekdayLabels.value));
    for (const [label, index] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (`weekday-${index}`),
            ...{ class: "ghost-calendar-weekday" },
            role: "columnheader",
        });
        /** @type {__VLS_StyleScopedClasses['ghost-calendar-weekday']} */ ;
        (label);
        // @ts-ignore
        [as, gridAttrs, context,];
    }
    const __VLS_9 = __VLS_tryAsConstant((context.value.weekRows.value));
    for (const [week, rowIndex] of __VLS_vFor(__VLS_nonNull(__VLS_9))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (`week-${rowIndex}`),
            ...{ class: "ghost-calendar-week" },
            role: "row",
        });
        /** @type {__VLS_StyleScopedClasses['ghost-calendar-week']} */ ;
        if (__VLS_ctx.$slots['cell']) {
            const __VLS_10 = __VLS_tryAsConstant((week));
            for (const [date] of __VLS_vFor(__VLS_nonNull(__VLS_10))) {
                const __VLS_11 = GhostCalendarCell || GhostCalendarCell;
                // @ts-ignore
                const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
                    // @ts-ignore
                    key: (date.toString()), date: (date), cellText: (__VLS_ctx.cellText),
                }));
                const __VLS_13 = __VLS_12({
                    key: (date.toString()),
                    date: (date),
                    cellText: (__VLS_ctx.cellText),
                }, ...__VLS_functionalComponentArgsRest(__VLS_12));
                var __VLS_14;
                const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
                {
                    const { default: __VLS_17 } = __VLS_nonNull(__VLS_14.slots);
                    const [slotProps] = __VLS_vSlot(__VLS_nonNull(__VLS_17));
                    const __VLS_19 = __VLS_asFunctionalSlot(__VLS_slots.cell);
                    __VLS_19({
                        ...(slotProps),
                    });
                    // @ts-ignore
                    [context, $slots, cellText,];
                }
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
        }
        else if (__VLS_ctx.$slots['default']) {
            const __VLS_21 = __VLS_asFunctionalSlot(__VLS_slots['default']);
            __VLS_21({});
        }
        else {
            const __VLS_22 = __VLS_tryAsConstant((week));
            for (const [date] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
                const __VLS_23 = GhostCalendarCell;
                // @ts-ignore
                const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                    // @ts-ignore
                    key: (date.toString()), date: (date), cellText: (__VLS_ctx.cellText),
                }));
                const __VLS_25 = __VLS_24({
                    key: (date.toString()),
                    date: (date),
                    cellText: (__VLS_ctx.cellText),
                }, ...__VLS_functionalComponentArgsRest(__VLS_24));
                // @ts-ignore
                [$slots, cellText,];
            }
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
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
