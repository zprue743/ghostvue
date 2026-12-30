import { computed, nextTick, onBeforeUnmount, onMounted, provide, shallowReactive, useAttrs, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { getDismissableLayers, } from './dismissable-layer-stack';
import { navigationMenuContextKey, } from './ghost-navigation-menu';
import { isNavigationClick } from './ghost-navigation-shell';
import { useControllableState } from './use-controllable-state';
import { useDismissableLayer, useEscapeDismissableLayer, } from './use-dismissable-layer';
import { useNavigationMenuHover } from './use-navigation-menu-hover';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: undefined,
    orientation: 'horizontal',
    openOnHover: true,
    openDelay: 100,
    closeDelay: 300,
    closeOnNavigate: true,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const root = useTemplateRef('root');
const orientation = computed(() => props.orientation);
const isHorizontal = computed(() => orientation.value === 'horizontal');
const model = useControllableState({
    prop: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    onChange: (value) => {
        emit('update:modelValue', value);
    },
    allowControlledUndefined: true,
});
const items = shallowReactive(new Set());
let isUnmounting = false;
function findItem(value) {
    if (value === undefined)
        return undefined;
    for (const item of items) {
        if (item.value() === value)
            return item;
    }
    return undefined;
}
const openItem = computed(() => {
    const item = findItem(model.value);
    return item?.isDisabled.value ? undefined : item;
});
const hover = useNavigationMenuHover({
    isEnabled: () => props.openOnHover && isHorizontal.value,
    openDelay: () => props.openDelay,
    closeDelay: () => props.closeDelay,
    openItem: () => openItem.value,
    open: (item) => {
        model.value = item.value();
    },
    close,
});
function close() {
    if (model.value !== undefined)
        model.value = undefined;
}
// The open item was removed or disabled. A value that never named an item is
// left alone.
watch([model, () => openItem.value !== undefined], ([value, isFound], [previous, wasFound]) => {
    if (value === previous && wasFound && !isFound && !isUnmounting)
        close();
}, { flush: 'post' });
/** The trigger that the user pressed. Its click follows. */
let pressed;
/** The element that had focus last, also while the window has none. */
let lastFocused = null;
let isMovingFocus = false;
function moveFocus(element) {
    isMovingFocus = true;
    element?.focus({ preventScroll: true });
    isMovingFocus = false;
}
function getFocusTarget(item) {
    const canFocus = (entry) => !entry.isLeaving && !entry.isDisabled.value && entry.trigger.value !== null;
    if (canFocus(item))
        return item.trigger.value;
    const origin = item.element.value;
    let before = null;
    let after = null;
    for (const entry of items) {
        const trigger = entry.trigger.value;
        if (!origin || !trigger || !canFocus(entry))
            continue;
        const isAfter = (from) => (from.compareDocumentPosition(trigger) &
            Node.DOCUMENT_POSITION_FOLLOWING) !==
            0;
        if (isAfter(origin)) {
            if (!after || !isAfter(after))
                after = trigger;
        }
        else if (!before || isAfter(before)) {
            before = trigger;
        }
    }
    return after ?? before ?? root.value;
}
function rescueFocus(item) {
    const active = document.activeElement;
    // The trigger goes with its item, and a disabled one cannot keep focus.
    const container = item.isLeaving || item.isDisabled.value
        ? item.element.value
        : item.panel.value;
    if (isUnmounting || !active || !container?.contains(active))
        return;
    moveFocus(getFocusTarget(item));
    // The next trigger can go in the same update.
    void nextTick(() => {
        const current = document.activeElement;
        if (!isUnmounting && (!current || current === document.body)) {
            moveFocus(getFocusTarget(item));
        }
    });
}
function handleDismiss(reason) {
    const item = openItem.value;
    if (reason === 'escape' &&
        item?.element.value?.contains(document.activeElement)) {
        moveFocus(item.trigger.value);
    }
    close();
}
const openPanel = computed(() => openItem.value?.panel.value);
useDismissableLayer(() => (isHorizontal.value ? openPanel.value : null), {
    onDismiss: handleDismiss,
    // Triggers and links of the menu act on their own click.
    ignore: () => root.value,
});
// A vertical panel is part of the page's flow, so a press elsewhere passes on to
// what is around the menu, such as a drawer.
useEscapeDismissableLayer(() => (isHorizontal.value ? null : openPanel.value), () => {
    handleDismiss('escape');
});
/** Whether something opened from the panel, such as a select, is on top of it. */
function hasLayerAbove(panel) {
    const layers = getDismissableLayers();
    const index = layers.findIndex((layer) => layer.element === panel);
    return (index >= 0 && layers.slice(index + 1).some((layer) => !layer.escapeOnly));
}
function handleFocusin(event) {
    const target = event.target;
    const item = openItem.value;
    if (!(target instanceof Element) || !item)
        return;
    // The window got focus back.
    const isReturn = target === lastFocused;
    lastFocused = target;
    const isPress = pressed?.trigger.value === target;
    pressed = undefined;
    if (isMovingFocus ||
        isReturn ||
        isPress ||
        !isHorizontal.value ||
        item.element.value?.contains(target) ||
        // A press on something that takes no focus gives it to the closest ancestor
        // that does, such as the menu itself or a dialog around it.
        target.contains(item.element.value) ||
        hasLayerAbove(item.panel.value)) {
        return;
    }
    close();
}
function handlePopstate() {
    if (props.closeOnNavigate)
        close();
}
let stopListening;
onMounted(() => {
    watch(() => openItem.value !== undefined, (isOpen) => {
        stopListening?.();
        stopListening = undefined;
        if (!isOpen)
            return;
        lastFocused = document.activeElement;
        document.addEventListener('focusin', handleFocusin);
        window.addEventListener('popstate', handlePopstate);
        const stopHover = hover.listen();
        stopListening = () => {
            document.removeEventListener('focusin', handleFocusin);
            window.removeEventListener('popstate', handlePopstate);
            stopHover();
        };
    }, { immediate: true, flush: 'post' });
});
onBeforeUnmount(() => {
    isUnmounting = true;
    stopListening?.();
});
function handleClick(event) {
    if (props.closeOnNavigate && isNavigationClick(event))
        close();
}
provide(navigationMenuContextKey, {
    orientation,
    openItem,
    register(item) {
        items.add(item);
        return () => {
            items.delete(item);
        };
    },
    press(item) {
        pressed = item;
    },
    click(item, event) {
        pressed = undefined;
        if (item.isDisabled.value || item.value() === undefined)
            return;
        // A pointer that opened the panel by hovering and then clicks wants it
        // open. A key, whose click has no detail, always toggles.
        const isConfirming = event.detail > 0 && hover.isOpenedBy(item);
        hover.settle();
        if (openItem.value !== item)
            model.value = item.value();
        else if (!isConfirming)
            close();
    },
    triggerMove: hover.triggerMove,
    triggerLeave: hover.triggerLeave,
    panelEnter: hover.panelEnter,
    panelLeave: hover.panelLeave,
    keepOpen: hover.settle,
    rescueFocus,
});
if (process.env.NODE_ENV !== 'production') {
    const reported = new Set();
    watch(() => [...items]
        .filter((item) => item.trigger.value !== null)
        .map((item) => item.value()), (values) => {
        for (const [index, value] of values.entries()) {
            const isBad = value === undefined || values.indexOf(value) !== index;
            if (!isBad || reported.has(value))
                continue;
            reported.add(value);
            logGhostCode('GHOST224', { value: String(value) });
        }
    }, { flush: 'post' });
    onMounted(async () => {
        await nextTick();
        if (!root.value)
            return;
        if (!attrs['aria-label'] &&
            !attrs['aria-labelledby'] &&
            document.querySelectorAll('nav, [role=navigation]').length > 1) {
            logGhostCode('GHOST222');
        }
    });
}
let __VLS_exposed;
defineExpose({
    get element() {
        return root.value ?? null;
    },
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: undefined,
    orientation: 'horizontal',
    openOnHover: true,
    openDelay: 100,
    closeDelay: 300,
    closeOnNavigate: true,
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.nav, __VLS_intrinsics.nav)({
        ...{ onClick: (handleClick) },
        ref: "root",
        ...{ class: "ghost-navigation-menu" },
        tabindex: "-1",
        'data-part': "root",
        'data-orientation': (__VLS_unwrap(orientation, {})),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-navigation-menu']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [orientation,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
