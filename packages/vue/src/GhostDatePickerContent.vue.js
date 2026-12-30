import { size } from '@floating-ui/dom';
import { computed, inject, provide, useAttrs, useTemplateRef, watch } from 'vue';
import { createDialogPartsContext, resolveDialogHtmlElement, useDialogState, } from './dialog-shared';
import { ghostDialogContextKey } from './ghost-dialog';
import { ghostDatePickerContextKey, } from './ghost-date-picker';
import GhostDatePickerCalendar from './GhostDatePickerCalendar.vue';
import GhostDialogContent from './GhostDialogContent.vue';
import { useFloatingWithMiddleware } from './use-floating';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    placement: 'bottom-start',
    offset: 4,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
    closeLabel: undefined,
    endDateInstruction: undefined,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostDatePickerContextKey);
if (!injected) {
    throw new Error('GhostDatePickerContent must be used inside GhostDatePicker');
}
const context = injected;
const { messages } = context;
const attrs = useAttrs();
/**
 * Anchored modal (spec "Composition"): GhostDialog's content part owns focus
 * trapping, background inert, scroll lock, and dismissable-layer stacking,
 * while `useFloating` positions it like a popover. The dialog state is
 * provided here, not on the root, so dialog parts a consumer renders beside
 * the picker inputs keep resolving their own enclosing GhostDialog.
 */
const dialogState = useDialogState({
    open: () => context.isOpen.value,
    onOpenChange: (open) => {
        // Escape and outside dismissal discard calendar-only progress.
        if (!open) {
            context.close();
        }
    },
}, 'ghost-date-picker');
const dialogRef = useTemplateRef({});
const closeRef = useTemplateRef('closeButton');
// The inner GhostDialogContent exposes its mounted surface, which stays live
// while the exit fade runs, so useFloating keeps the anchored coordinates and
// `data-placement` until physical removal (presence spec P5).
const contentElement = computed(() => resolveDialogHtmlElement(dialogRef.value));
const anchor = computed(() => context.inputElement('single') ??
    context.inputElement('start') ??
    context.triggerElement.value);
const availableHeightProperty = '--ghost-date-picker-available-height';
const floating = useFloatingWithMiddleware(anchor, contentElement, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
}, {
    // Size after flip so the calendar can use its full height if it fits on
    // either side. The theme uses the limit to scroll within the chosen side.
    create: (isCurrent) => size({
        apply({ availableHeight, elements }) {
            if (!isCurrent())
                return;
            elements.floating.style.setProperty(availableHeightProperty, `${String(Math.max(0, availableHeight))}px`);
        },
    }),
    cleanup(element) {
        element.style.removeProperty(availableHeightProperty);
    },
});
const positioned = computed(() => anchor.value === null || floating.isPositioned.value);
provide(ghostDialogContextKey, {
    ...createDialogPartsContext(dialogState),
    // Closed before the first position resolved: the surface never became
    // visible, so there is nothing to animate out.
    skipExitPresence: () => !positioned.value,
});
// Focus enters only after positioning and the calendar grid have rendered,
// so the first focus lands on the visible roving date cell.
const focusReady = computed(() => {
    const calendar = context.calendarFocus.value;
    return positioned.value && (calendar === null || calendar.ready.value);
});
function initialFocus() {
    const target = context.calendarFocus.value?.resolve() ?? null;
    // A disabled cell (for example a misconfigured calendar) cannot take
    // focus; the Close button is the documented fallback.
    if (target && !(target instanceof HTMLButtonElement && target.disabled)) {
        return target;
    }
    return closeRef.value;
}
function revealFocusedControl(event) {
    const { currentTarget: panel, target } = event;
    if (!(panel instanceof HTMLElement) ||
        !(target instanceof HTMLElement) ||
        target === panel) {
        return;
    }
    const isClipped = () => {
        const top = panel.getBoundingClientRect().top + panel.clientTop;
        const rect = target.getBoundingClientRect();
        return rect.top < top || rect.bottom > top + panel.clientHeight;
    };
    // On entry the focus scope scrolls the least that shows the control, right
    // after this event. That leaves it at the edge, where a panel that is still
    // being sized can clip it again.
    const { relatedTarget } = event;
    const enteredClipped = !(relatedTarget instanceof Node && panel.contains(relatedTarget)) &&
        isClipped();
    // Wait for focus entry and panel sizing, then scroll only this surface.
    requestAnimationFrame(() => {
        if (panel.ownerDocument.activeElement !== target ||
            panel.scrollHeight <= panel.clientHeight) {
            return;
        }
        if (enteredClipped || isClipped()) {
            // Centered, so its focus ring has room at the edge.
            const top = panel.getBoundingClientRect().top + panel.clientTop;
            const rect = target.getBoundingClientRect();
            const inset = Math.max(0, (panel.clientHeight - rect.height) / 2);
            panel.scrollTop += rect.top - top - inset;
        }
    });
}
function isUsable(element) {
    return (element !== null &&
        element.isConnected &&
        !((element instanceof HTMLButtonElement ||
            element instanceof HTMLInputElement) &&
            element.disabled));
}
function returnFocus() {
    const candidates = [
        context.triggerElement.value,
        context.inputElement('single'),
        context.inputElement('start'),
    ];
    return candidates.find(isUsable) ?? null;
}
const summaryRef = useTemplateRef('summary');
watch(summaryRef, (element) => {
    context.setSummaryElement(element);
}, { flush: 'post' });
const statusText = computed(() => {
    const error = context.calendarError.value;
    if (error) {
        return error.message;
    }
    return context.anchor.value
        ? (props.endDateInstruction ??
            messages.value?.chooseEndDate ??
            'Choose an end date')
        : '';
});
const summaryTextId = computed(() => `${context.summaryId.value}-text`);
const contentBindings = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'class' && key !== 'style' && key !== 'id') {
            rest[key] = value;
        }
    }
    const labelled = attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined;
    if (!labelled) {
        rest['aria-label'] =
            context.selectionMode.value === 'range'
                ? (messages.value?.chooseDates ?? 'Choose dates')
                : (messages.value?.chooseDate ?? 'Choose date');
    }
    return {
        ...rest,
        id: context.contentId.value,
        class: ['ghost-date-picker-content', attrs.class],
        style: [
            {
                position: floating.strategy.value,
                left: `${String(floating.x.value)}px`,
                top: `${String(floating.y.value)}px`,
                ...(positioned.value ? {} : { visibility: 'hidden' }),
            },
            attrs.style,
        ],
        'data-ghost-date-picker': '',
        'data-selection-mode': context.selectionMode.value,
    };
});
let __VLS_exposed;
defineExpose({
    get element() {
        return contentElement.value;
    },
    focus(options) {
        contentElement.value?.focus(options);
    },
    blur() {
        contentElement.value?.blur();
    },
});
const __VLS_defaults = {
    placement: 'bottom-start',
    offset: 4,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
    closeLabel: undefined,
    endDateInstruction: undefined,
};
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
    __VLS_withDotValue(messages, {});
    const __VLS_0 = GhostDialogContent || GhostDialogContent;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onFocusin': {} }, ref: "dialog", ...(__VLS_unwrap(contentBindings, {})), portal: (__VLS_ctx.portal), portalTo: (__VLS_ctx.portalTo), focusReady: (__VLS_unwrap(focusReady, {})), initialFocus: (initialFocus), returnFocus: (returnFocus),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onFocusin': {} },
        ref: "dialog",
        ...(__VLS_unwrap(contentBindings, {})),
        portal: (__VLS_ctx.portal),
        portalTo: (__VLS_ctx.portalTo),
        focusReady: (__VLS_unwrap(focusReady, {})),
        initialFocus: (initialFocus),
        returnFocus: (returnFocus),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.focusin} */
        onFocusin: (revealFocusedControl),
    };
    void __VLS_6;
    var __VLS_7;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (context.value.close());
                // @ts-ignore
                [contentBindings, portal, portalTo, focusReady, context,];
            } },
        ref: "closeButton",
        type: "button",
        ...{ class: "ghost-date-picker-close" },
        'data-part': "close",
        'aria-label': (__VLS_ctx.closeLabel ?? messages.value?.close ?? 'Close date picker'),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-date-picker-close']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        'aria-hidden': "true",
    });
    if (context.value.summaryErrors.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            id: (context.value.summaryId.value),
            ref: "summary",
            ...{ class: "ghost-date-picker-error-summary" },
            'data-part': "error-summary",
            role: "group",
            tabindex: "-1",
            'aria-labelledby': (__VLS_unwrap(summaryTextId, {})),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-date-picker-error-summary']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: (__VLS_unwrap(summaryTextId, {})),
        });
        (context.value.summaryErrors.value.map((error) => error.message).join('. '));
    }
    const __VLS_11 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_11({});
    const __VLS_12 = GhostDatePickerCalendar;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "ghost-date-picker-status" },
        'data-part': "status",
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-date-picker-status']} */ ;
    (__VLS_unwrap(statusText, {}));
    // @ts-ignore
    [context, context, context, closeLabel, messages, summaryTextId, summaryTextId, statusText,];
    var __VLS_8 = __VLS_7;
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
