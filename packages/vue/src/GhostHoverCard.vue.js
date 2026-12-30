import { computed, onUnmounted, provide, shallowRef, watch, watchEffect, } from 'vue';
import { ghostHoverCardContextKey } from './ghost-hover-card';
import { useGhostHoverCard } from './use-ghost-hover-card';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
import { useSharedHoverTriggers } from './shared-hover-triggers';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
// GhostHoverCard renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostHoverCard', 'GhostHoverCardTrigger or GhostHoverCardContent');
}
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
    openDelay: 700,
    closeDelay: 300,
    closeOnEscape: true,
    disabled: false,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const { isOpen, open, close, triggerId: defaultTriggerId, contentId: defaultContentId, } = useGhostHoverCard({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen && !props.disabled,
    onOpenChange: (next) => {
        emit('update:open', next);
    },
});
const contentElement = shallowRef(null);
// Triggers with a `triggerValue` share the card through `shared`. The timers and
// flags below serve the one trigger without one, and are idle otherwise.
const shared = useSharedHoverTriggers({
    component: 'GhostHoverCard',
    defaultTriggerId,
    isOpen,
    open,
    close,
    openDelay: () => props.openDelay,
    closeDelay: () => props.closeDelay,
    isDisabled: () => props.disabled,
    contentElement: () => contentElement.value,
});
const { activeValue, anchor } = shared;
const { triggerElement } = anchor;
let openTimer = null;
let closeTimer = null;
const triggerPointer = shallowRef(false);
const triggerFocus = shallowRef(false);
const contentPointer = shallowRef(false);
const contentFocus = shallowRef(false);
function clearOpenTimer() {
    if (openTimer !== null) {
        clearTimeout(openTimer);
        openTimer = null;
    }
}
function clearCloseTimer() {
    if (closeTimer !== null) {
        clearTimeout(closeTimer);
        closeTimer = null;
    }
}
function shouldRemainOpen() {
    return (triggerPointer.value ||
        triggerFocus.value ||
        contentPointer.value ||
        contentFocus.value);
}
function scheduleOpen() {
    clearCloseTimer();
    if (isOpen.value || props.disabled) {
        return;
    }
    clearOpenTimer();
    openTimer = setTimeout(() => {
        openTimer = null;
        if (shouldRemainOpen()) {
            open();
        }
    }, props.openDelay);
}
function cancelClose() {
    if (shared.hasTriggers()) {
        shared.cancelClose();
    }
    clearCloseTimer();
}
function maybeScheduleClose() {
    if (shouldRemainOpen()) {
        return;
    }
    clearOpenTimer();
    if (!isOpen.value) {
        return;
    }
    clearCloseTimer();
    closeTimer = setTimeout(() => {
        closeTimer = null;
        if (!shouldRemainOpen()) {
            close();
        }
    }, props.closeDelay);
}
function hideImmediate() {
    if (shared.hasTriggers()) {
        shared.hide();
        return;
    }
    clearOpenTimer();
    clearCloseTimer();
    if (isOpen.value) {
        close();
    }
}
function notifyTriggerPointerEnter() {
    triggerPointer.value = true;
    scheduleOpen();
}
function notifyTriggerPointerLeave() {
    triggerPointer.value = false;
    maybeScheduleClose();
}
function notifyTriggerFocusIn() {
    triggerFocus.value = true;
    scheduleOpen();
}
function notifyTriggerFocusOut(relatedTarget) {
    if (relatedTarget instanceof Node &&
        triggerElement.value?.contains(relatedTarget)) {
        return;
    }
    triggerFocus.value = false;
    if (relatedTarget instanceof Node &&
        contentElement.value?.contains(relatedTarget)) {
        cancelClose();
        return;
    }
    maybeScheduleClose();
}
function notifyContentPointerEnter() {
    if (shared.hasTriggers()) {
        shared.contentPointerEnter();
        return;
    }
    contentPointer.value = true;
    cancelClose();
}
function notifyContentPointerLeave() {
    if (shared.hasTriggers()) {
        shared.contentPointerLeave();
        return;
    }
    contentPointer.value = false;
    maybeScheduleClose();
}
function notifyContentFocusIn() {
    if (shared.hasTriggers()) {
        shared.contentFocusIn();
        return;
    }
    contentFocus.value = true;
    cancelClose();
}
function notifyContentFocusOut(relatedTarget) {
    if (relatedTarget instanceof Node &&
        contentElement.value?.contains(relatedTarget)) {
        return;
    }
    if (shared.hasTriggers()) {
        shared.contentFocusOut(relatedTarget);
        return;
    }
    contentFocus.value = false;
    if (relatedTarget instanceof Node &&
        triggerElement.value?.contains(relatedTarget)) {
        cancelClose();
        return;
    }
    maybeScheduleClose();
}
watchEffect(() => {
    if (!isOpen.value) {
        contentPointer.value = false;
        contentFocus.value = false;
    }
});
// Runs before the parts update, so focus inside the card can still leave it.
watch(() => props.disabled, (isDisabled) => {
    if (isDisabled)
        hideImmediate();
});
onUnmounted(() => {
    clearOpenTimer();
    clearCloseTimer();
});
const customContentId = shallowRef(null);
provide(ghostHoverCardContextKey, {
    isOpen,
    closeDelay: computed(() => props.closeDelay),
    closeOnEscape: computed(() => props.closeOnEscape),
    cancelClose,
    hideImmediate,
    notifyTriggerPointerEnter,
    notifyTriggerPointerLeave,
    notifyTriggerFocusIn,
    notifyTriggerFocusOut,
    notifyContentPointerEnter,
    notifyContentPointerLeave,
    notifyContentFocusIn,
    notifyContentFocusOut,
    defaultTriggerId,
    defaultContentId,
    ...anchor,
    sharedTriggers: shared.context,
    contentId: computed(() => customContentId.value ?? defaultContentId.value),
    contentElement,
    setContentElement(element) {
        contentElement.value = element;
    },
    setContentId(id) {
        customContentId.value = id;
    },
});
const __VLS_defaults = {
    open: undefined,
    defaultOpen: false,
    openDelay: 700,
    closeDelay: 300,
    closeOnEscape: true,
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
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        open: (__VLS_unwrap(isOpen, {})),
        close: (__VLS_unwrap(close, {})),
        activeValue: (__VLS_unwrap(activeValue, {})),
    });
    // @ts-ignore
    [isOpen, close, activeValue,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
