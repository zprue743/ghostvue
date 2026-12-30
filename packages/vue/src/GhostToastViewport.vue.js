import { computed, inject, mergeProps, onBeforeUnmount, onMounted, provide, queuePostFlushCb, useAttrs, useTemplateRef, watch, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { useConfigField, usePortalDirection } from './ghost-config-provider';
import GhostPortal from './GhostPortal.vue';
import GhostToast from './GhostToast.vue';
import GhostToastAction from './GhostToastAction.vue';
import GhostToastClose from './GhostToastClose.vue';
import GhostToastDescription from './GhostToastDescription.vue';
import GhostToastTitle from './GhostToastTitle.vue';
import { isFocusable } from './get-tabbable-elements';
import { ghostToastProviderContextKey, ghostToastViewportContextKey, } from './ghost-toast';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
import { ToastStackItem, useToastStack } from './use-toast-stack';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    portal: true,
    portalTo: undefined,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const context = inject(ghostToastProviderContextKey, null);
if (!context) {
    throw new Error('GhostToastViewport must be used inside GhostToastProvider');
}
const provider = context;
const attrs = useAttrs();
const host = useTemplateRef('host');
const toasts = computed(() => provider.api.toasts.value);
const politeAnnouncement = computed(() => provider.politeAnnouncement.value);
const assertiveAnnouncement = computed(() => provider.assertiveAnnouncement.value);
const portalDirection = usePortalDirection(props);
const bindings = computed(() => {
    const own = {
        ...portalDirection(),
        role: 'region',
        'data-ghost-live': '',
        'data-part': 'viewport',
        class: 'ghost-toast-viewport',
        onFocusin: handleFocusin,
        onFocusout: handleFocusout,
    };
    // T3: a consumer `aria-labelledby` (or `aria-label`) names the region, and
    // the provider `label` default is dropped instead of competing with it.
    if (attrs['aria-labelledby'] === undefined &&
        attrs['aria-label'] === undefined) {
        own['aria-label'] = provider.label.value;
    }
    return mergeProps(attrs, own);
});
// The announcers sit outside the region so the hidden copy is not read twice
// while browsing it. Each carries `data-ghost-live` so a modal's inert
// background (ADR 0012) never silences them.
const politeBindings = {
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
    'data-ghost-live': '',
    'data-part': 'announcer-polite',
    style: visuallyHiddenStyle,
};
const assertiveBindings = {
    role: 'alert',
    'aria-atomic': 'true',
    'data-ghost-live': '',
    'data-part': 'announcer-assertive',
    style: visuallyHiddenStyle,
};
/**
 * Element that had focus before focus entered the region (T5). Removing a
 * focused toast returns focus here instead of dropping it on `<body>`.
 */
let returnTarget = null;
/** Focused element inside the region, kept while a new target moves it. */
let focusedControl = null;
function handleFocusin(event) {
    focusedControl = event.target instanceof HTMLElement ? event.target : null;
    const from = event.relatedTarget;
    const region = host.value;
    if (from instanceof Node && region?.contains(from)) {
        return;
    }
    returnTarget = from instanceof HTMLElement ? from : null;
}
function handleFocusout(event) {
    // Moving or removing the region can fire this too, in the middle of an
    // update. `afterMove` reads the control before that update has ended.
    void Promise.resolve().then(() => {
        if (focusedControl === event.target)
            focusedControl = null;
    });
}
/**
 * Moving an element in the document drops its focus, and its toast may never
 * hear that the pointer or the focus left, which would pause it for good. Clear
 * both reasons and focus the same control again. A pointer that is still over a
 * toast enters it again by itself.
 */
function afterMove() {
    const control = focusedControl;
    for (const { id } of toasts.value) {
        provider.setPaused(id, 'hover', false);
        provider.setPaused(id, 'focus', false);
    }
    // Not when the user has moved on since the app removed the target.
    if (control &&
        document.activeElement === document.body &&
        host.value?.contains(control)) {
        const before = returnTarget;
        control.focus({ preventScroll: true });
        returnTarget = before;
    }
}
// The provider's target can change too.
watch(useConfigField('portalTo', () => props.portalTo), () => {
    const parent = host.value?.parentNode;
    queuePostFlushCb(() => {
        if (host.value?.parentNode !== parent)
            afterMove();
    });
});
function restoreFocus() {
    const target = returnTarget;
    returnTarget = null;
    if (target?.isConnected && isFocusable(target)) {
        target.focus({ preventScroll: true });
    }
}
provide(ghostToastViewportContextKey, { restoreFocus });
const { stack, setView, remove } = useToastStack(toasts, restoreFocus);
let detach;
// T1: records created before this point waited silently; attaching promotes
// them, announces them, and starts their timers now that the live regions
// exist in the document.
onMounted(() => {
    detach = provider.attachViewport();
});
onBeforeUnmount(() => {
    detach?.();
});
function dismiss(id) {
    provider.api.dismiss(id);
}
let __VLS_exposed;
defineExpose({
    get element() {
        return host.value;
    },
});
// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs();
const __VLS_defaults = {
    as: 'div',
    portal: true,
    portalTo: undefined,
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
    __VLS_withDotValue(politeAnnouncement, {});
    __VLS_withDotValue(assertiveAnnouncement, {});
    const __VLS_0 = GhostPortal || GhostPortal;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        to: (props.portalTo), disabled: (!props.portal),
    }));
    const __VLS_2 = __VLS_1({
        to: (props.portalTo),
        disabled: (!props.portal),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = (props.as);
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ref: "host", ...({ ...__VLS_unwrap(bindings, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
    }));
    const __VLS_8 = __VLS_7({
        ref: "host",
        ...({ ...__VLS_unwrap(bindings, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    const __VLS_13 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_13({
        toasts: (__VLS_unwrap(toasts, {})),
        dismiss: (dismiss),
    });
    const __VLS_14 = __VLS_tryAsConstant((__VLS_unwrap(stack, {})));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_14))) {
        let __VLS_15;
        /** @ts-ignore @type { | typeof ToastStackItem | typeof ToastStackItem} */
        ToastStackItem;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            ...{ 'onGone': {} }, key: (entry.key), ref: ((view) => __VLS_unwrap(setView, {})(entry, view)), leaving: (entry.leaving),
        }));
        const __VLS_17 = __VLS_16({
            ...{ 'onGone': {} },
            key: (entry.key),
            ref: ((view) => __VLS_unwrap(setView, {})(entry, view)),
            leaving: (entry.leaving),
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        let __VLS_20;
        const __VLS_21 = {
            /** @type {typeof __VLS_20.gone} */
            onGone: (...[$event]) => {
                void $event;
                return (__VLS_unwrap(remove, {})(entry));
                // @ts-ignore
                [bindings, consumerScopeAttrs, toasts, stack, setView, remove,];
            },
        };
        void __VLS_21;
        var __VLS_18;
        var __VLS_19;
        const { default: __VLS_22 } = __VLS_nonNull(__VLS_18.slots);
        const __VLS_24 = __VLS_asFunctionalSlot(__VLS_slots.toast);
        __VLS_24({
            toast: (entry.toast),
            dismiss: (dismiss),
        });
        const __VLS_25 = GhostToast || GhostToast;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            toast: (entry.toast),
        }));
        const __VLS_27 = __VLS_26({
            toast: (entry.toast),
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        const __VLS_31 = GhostToastTitle || GhostToastTitle;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        }));
        const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        (entry.toast.title);
        // @ts-ignore
        [];
        if (entry.toast.description) {
            const __VLS_37 = GhostToastDescription || GhostToastDescription;
            // @ts-ignore
            const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            }));
            const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
            var __VLS_40;
            const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
            (entry.toast.description);
            // @ts-ignore
            [];
        }
        if (entry.toast.action) {
            const __VLS_43 = GhostToastAction || GhostToastAction;
            // @ts-ignore
            const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            }));
            const __VLS_45 = __VLS_44({}, ...__VLS_functionalComponentArgsRest(__VLS_44));
            var __VLS_46;
            const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
            (entry.toast.action.label);
            // @ts-ignore
            [];
        }
        const __VLS_49 = GhostToastClose || GhostToastClose;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        }));
        const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
        var __VLS_52;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    const __VLS_55 = GhostPortal || GhostPortal;
    // @ts-ignore
    const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
        // @ts-ignore
        to: "body", disabled: (!props.portal),
    }));
    const __VLS_57 = __VLS_56({
        to: "body",
        disabled: (!props.portal),
    }, ...__VLS_functionalComponentArgsRest(__VLS_56));
    var __VLS_58;
    const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...(__VLS_unwrap(politeBindings, {})),
    });
    if (politeAnnouncement.value.text) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (politeAnnouncement.value.key),
        });
        (politeAnnouncement.value.text);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...(__VLS_unwrap(assertiveBindings, {})),
    });
    if (assertiveAnnouncement.value.text) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (assertiveAnnouncement.value.key),
        });
        (assertiveAnnouncement.value.text);
    }
    // @ts-ignore
    [politeBindings, politeAnnouncement, politeAnnouncement, politeAnnouncement, assertiveBindings, assertiveAnnouncement, assertiveAnnouncement, assertiveAnnouncement,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
