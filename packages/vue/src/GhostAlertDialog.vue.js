import { nextTick, onBeforeUnmount, shallowRef, useTemplateRef, watch, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import GhostButton from './GhostButton.vue';
import GhostDialog from './GhostDialog.vue';
import GhostDialogContent from './GhostDialogContent.vue';
import GhostDialogDescription from './GhostDialogDescription.vue';
import GhostDialogOverlay from './GhostDialogOverlay.vue';
import GhostDialogTitle from './GhostDialogTitle.vue';
import { useControllableState } from './use-controllable-state';
import { canTakeFocus } from './use-focus-scope';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
// Attributes go to the dialog surface, not to the root, which has no element.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
    confirmDisabled: false,
    returnFocus: undefined,
    portalTo: undefined,
    messages: () => ({}),
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
// The surface is rendered inside a portal, so Vue cannot give it the
// consumer's `<style scoped>` id.
const scopeAttrs = useConsumerScopeAttrs();
const content = useTemplateRef('content');
const cancelButton = useTemplateRef('cancelButton');
const confirmButton = useTemplateRef('confirmButton');
const configMessages = useConfigMessages('alertDialog', () => props.messages);
const isOpen = useControllableState({
    prop: () => props.open,
    defaultValue: () => props.defaultOpen,
    onChange: (open) => {
        emit('update:open', open);
    },
});
/** Only while a promise is awaited, so a synchronous action shows no spinner. */
const pending = shallowRef(false);
const error = shallowRef('');
// The confirmation being worked on, or null. A result that finds another one
// here is late: the app closed the dialog, or unmounted it, in the meantime.
let current = null;
function endRun() {
    current = null;
    pending.value = false;
}
watch(isOpen, (open) => {
    endRun();
    // Not on close: the text would vanish while the surface fades out.
    if (open)
        error.value = '';
});
onBeforeUnmount(endRun);
/** Escape, Cancel, a close control in the slot, and the trigger end up here. */
function requestOpen(open) {
    if (!open) {
        if (current)
            return;
        emit('cancel');
    }
    isOpen.value = open;
}
async function confirm() {
    if (current || props.confirmDisabled || !isOpen.value)
        return;
    const run = (current = Symbol('confirmation'));
    // WebKit does not focus a button on click; the next press should retry.
    confirmButton.value?.focus({ preventScroll: true });
    error.value = '';
    let failure;
    try {
        const result = props.action();
        pending.value =
            typeof result?.then ===
                'function';
        await result;
    }
    catch (cause) {
        failure = { error: cause };
        if (process.env.NODE_ENV !== 'production') {
            logGhostCode('GHOST215', {
                error: cause instanceof Error
                    ? (cause.stack ?? cause.message)
                    : String(cause),
            });
        }
    }
    // One update later, an element that the action removed is gone, so focus is
    // not sent there. An earlier error is gone too, so the same text is announced
    // again.
    await nextTick();
    if (run !== current)
        return;
    endRun();
    if (failure) {
        const failed = configMessages.value?.failed ?? 'That did not work. Try again.';
        error.value = typeof failed === 'function' ? failed(failure.error) : failed;
    }
    else {
        isOpen.value = false;
    }
}
/** Cancel changes nothing, so it comes first unless the slot asks for focus. */
function initialFocus() {
    const designated = content.value?.element?.querySelector('[data-autofocus]');
    return canTakeFocus(designated)
        ? designated
        : (cancelButton.value?.element ?? null);
}
// Not the native attribute: a disabled button would drop focus. The state is
// what the button recipe styles.
const blocked = { 'aria-disabled': 'true', 'data-state': 'disabled' };
const __VLS_defaults = {
    open: undefined,
    defaultOpen: false,
    confirmDisabled: false,
    returnFocus: undefined,
    portalTo: undefined,
    messages: () => ({}),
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
    __VLS_withDotValue(pending, {});
    __VLS_withDotValue(configMessages, {});
    const __VLS_0 = GhostDialog || GhostDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(isOpen, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(isOpen, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:open'} */
        'onUpdate:open': (requestOpen),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots.trigger);
    __VLS_9({
        open: (__VLS_unwrap(isOpen, {})),
    });
    const __VLS_10 = GhostDialogOverlay;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
        // @ts-ignore
        ...{ class: "ghost-alert-dialog-overlay" }, portalTo: (__VLS_ctx.portalTo), dataThemed: (__VLS_ctx.$attrs['data-themed']),
    }));
    const __VLS_12 = __VLS_11({
        ...{ class: "ghost-alert-dialog-overlay" },
        portalTo: (__VLS_ctx.portalTo),
        dataThemed: (__VLS_ctx.$attrs['data-themed']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    /** @type {__VLS_StyleScopedClasses['ghost-alert-dialog-overlay']} */ ;
    const __VLS_15 = GhostDialogContent || GhostDialogContent;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        ...({ ...__VLS_ctx.$attrs, ...__VLS_unwrap(scopeAttrs, {})() }), ref: "content", ...{ class: "ghost-alert-dialog-content" }, role: "alertdialog", portalTo: (__VLS_ctx.portalTo), initialFocus: (initialFocus), returnFocus: (__VLS_ctx.returnFocus), dataPending: (pending.value ? '' : undefined),
    }));
    const __VLS_17 = __VLS_16({
        ...({ ...__VLS_ctx.$attrs, ...__VLS_unwrap(scopeAttrs, {})() }),
        ref: "content",
        ...{ class: "ghost-alert-dialog-content" },
        role: "alertdialog",
        portalTo: (__VLS_ctx.portalTo),
        initialFocus: (initialFocus),
        returnFocus: (__VLS_ctx.returnFocus),
        dataPending: (pending.value ? '' : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    /** @type {__VLS_StyleScopedClasses['ghost-alert-dialog-content']} */ ;
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    const __VLS_21 = GhostDialogTitle || GhostDialogTitle;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
    // @ts-ignore
    }));
    const __VLS_23 = __VLS_22({}, ...__VLS_functionalComponentArgsRest(__VLS_22));
    var __VLS_24;
    const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
    (__VLS_ctx.title);
    // @ts-ignore
    [isOpen, isOpen, portalTo, portalTo, $attrs, $attrs, scopeAttrs, returnFocus, pending, title,];
    const __VLS_27 = GhostDialogDescription || GhostDialogDescription;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
    // @ts-ignore
    }));
    const __VLS_29 = __VLS_28({}, ...__VLS_functionalComponentArgsRest(__VLS_28));
    var __VLS_30;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
    (__VLS_ctx.description);
    // @ts-ignore
    [description,];
    if (__VLS_ctx.$slots['default']) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "body",
        });
        const __VLS_34 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_34({
            pending: (pending.value),
        });
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        role: "alert",
        'data-part': "error",
    });
    (__VLS_unwrap(error, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        role: "status",
        ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
    });
    (pending.value ? (configMessages.value?.pending ?? 'Working') : '');
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        'data-part': "actions",
    });
    const __VLS_35 = GhostButton || GhostButton;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        ...{ 'onClick': {} }, ref: "cancelButton", dataPart: "cancel", ...(pending.value ? __VLS_unwrap(blocked, {}) : {}),
    }));
    const __VLS_37 = __VLS_36({
        ...{ 'onClick': {} },
        ref: "cancelButton",
        dataPart: "cancel",
        ...(pending.value ? __VLS_unwrap(blocked, {}) : {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    let __VLS_40;
    const __VLS_41 = {
        /** @type {typeof __VLS_40.click} */
        onClick: (...[$event]) => {
            void $event;
            return (requestOpen(false));
            // @ts-ignore
            [pending, pending, pending, $slots, error, visuallyHiddenStyle, configMessages, blocked,];
        },
    };
    void __VLS_41;
    var __VLS_38;
    var __VLS_39;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_38.slots);
    (configMessages.value?.cancel ?? 'Cancel');
    // @ts-ignore
    [configMessages,];
    const __VLS_43 = GhostButton || GhostButton;
    // @ts-ignore
    const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
        // @ts-ignore
        ...{ 'onClick': {} }, ref: "confirmButton", dataPart: "confirm", loading: (pending.value), ...(__VLS_ctx.confirmDisabled && !pending.value ? __VLS_unwrap(blocked, {}) : {}),
    }));
    const __VLS_45 = __VLS_44({
        ...{ 'onClick': {} },
        ref: "confirmButton",
        dataPart: "confirm",
        loading: (pending.value),
        ...(__VLS_ctx.confirmDisabled && !pending.value ? __VLS_unwrap(blocked, {}) : {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_44));
    let __VLS_48;
    const __VLS_49 = {
        /** @type {typeof __VLS_48.click} */
        onClick: (confirm),
    };
    void __VLS_49;
    var __VLS_46;
    var __VLS_47;
    const { default: __VLS_50 } = __VLS_nonNull(__VLS_46.slots);
    (__VLS_ctx.confirmLabel);
    // @ts-ignore
    [pending, pending, blocked, confirmDisabled, confirmLabel,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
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
