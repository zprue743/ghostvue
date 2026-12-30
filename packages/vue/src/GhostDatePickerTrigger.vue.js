import { computed, inject, onBeforeUnmount, useAttrs, useTemplateRef, watch, } from 'vue';
import { formatCalendarDateLabel } from './calendar-intl';
import { isPickerDate, isPickerRange } from './date-picker-value';
import { ghostDatePickerContextKey, } from './ghost-date-picker';
import { invokeAttrHandler } from './invoke-attr-handler';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_props = defineProps();
defineOptions({ inheritAttrs: false });
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostDatePickerContextKey);
if (!injected) {
    throw new Error('GhostDatePickerTrigger must be used inside GhostDatePicker');
}
const context = injected;
const attrs = useAttrs();
const element = useTemplateRef('element');
watch(element, (el) => {
    context.setTriggerElement(el);
}, { flush: 'post' });
onBeforeUnmount(() => {
    context.setTriggerElement(null);
});
/**
 * Default accessible name that includes the committed selection (APG Date
 * Picker Dialog). The root's `messages` localize it; native `aria-label` or
 * `aria-labelledby` replace it.
 */
const defaultLabel = computed(() => {
    const current = context.value.value;
    const locale = context.locale.value;
    const messages = context.messages.value;
    if (context.selectionMode.value === 'range') {
        if (isPickerRange(current)) {
            const start = formatCalendarDateLabel(current.start, locale);
            const end = formatCalendarDateLabel(current.end, locale);
            return (messages?.selectedRange?.(start, end) ??
                `Choose dates, selected range is ${start} to ${end}`);
        }
        return messages?.chooseDates ?? 'Choose dates';
    }
    if (isPickerDate(current)) {
        const date = formatCalendarDateLabel(current, locale);
        return (messages?.selectedDate?.(date) ?? `Choose date, selected date is ${date}`);
    }
    return messages?.chooseDate ?? 'Choose date';
});
const isBlocked = computed(() => context.isDisabled.value || context.isReadonly.value);
const triggerBindings = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'class' &&
            key !== 'onClick' &&
            key !== 'onFocusout' &&
            key !== 'type') {
            rest[key] = value;
        }
    }
    const labelled = attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined;
    return {
        ...rest,
        type: 'button',
        'aria-label': labelled ? attrs['aria-label'] : defaultLabel.value,
        'aria-haspopup': 'dialog',
        'aria-expanded': String(context.isOpen.value),
        'aria-controls': context.contentId.value,
        disabled: isBlocked.value || undefined,
        'data-part': 'trigger',
        'data-state': context.isOpen.value ? 'open' : 'closed',
        'data-ghost-date-picker': '',
    };
});
function handleClick(event) {
    invokeAttrHandler(attrs['onClick'], event);
    if (event.defaultPrevented || isBlocked.value) {
        return;
    }
    // Own focus before opening so the dialog records the trigger as opener.
    if (element.value && document.activeElement !== element.value) {
        element.value.focus({ preventScroll: true });
    }
    context.openFromTrigger();
}
function handleFocusout(event) {
    invokeAttrHandler(attrs['onFocusout'], event);
    context.handleFocusOut(event);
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
    __VLS_withDotValue(attrs, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (handleClick) },
        ...{ onFocusout: (handleFocusout) },
        ref: "element",
        ...{ class: (['ghost-date-picker-trigger', attrs.value['class']]) },
        ...(__VLS_unwrap(triggerBindings, {})),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-date-picker-trigger']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'aria-hidden': "true",
        focusable: "false",
        width: "16",
        height: "16",
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "1.5",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
        x: "2",
        y: "3",
        width: "12",
        height: "11",
        rx: "1.5",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M2 6.5h12M5.5 1.5v3M10.5 1.5v3",
    });
    // @ts-ignore
    [attrs, triggerBindings,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
