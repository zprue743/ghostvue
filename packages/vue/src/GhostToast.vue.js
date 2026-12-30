import { computed, inject, mergeProps, onBeforeUnmount, provide, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostToastItemContextKey, ghostToastProviderContextKey, ghostToastViewportContextKey, } from './ghost-toast';
import { isImeComposing } from './is-ime-composing';
import { useToastSwipe } from './use-toast-swipe';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostToastProviderContextKey, null);
if (!injected) {
    throw new Error('GhostToast must be used inside GhostToastProvider');
}
const provider = injected;
const viewport = inject(ghostToastViewportContextKey, null);
const attrs = useAttrs();
const host = useTemplateRef('host');
function dismiss() {
    provider.api.dismiss(props.toast.id);
}
function handleMouseenter() {
    provider.setPaused(props.toast.id, 'hover', true);
}
function handleMouseleave() {
    provider.setPaused(props.toast.id, 'hover', false);
}
function handleFocusin() {
    provider.setPaused(props.toast.id, 'focus', true);
}
function handleFocusout(event) {
    // Moving between the action and close buttons keeps the pause.
    const next = event.relatedTarget;
    if (next instanceof Node && host.value?.contains(next)) {
        return;
    }
    provider.setPaused(props.toast.id, 'focus', false);
}
function handleKeydown(event) {
    if (event.key !== 'Escape' ||
        event.defaultPrevented ||
        isImeComposing(event)) {
        return;
    }
    // T5: dismiss only this toast. Stopping propagation (and marking the event
    // handled) keeps a dialog behind the stack open: its dismissable layer
    // listens on `document` in the bubble phase and skips prevented events.
    event.preventDefault();
    event.stopPropagation();
    dismiss();
}
const swipe = useToastSwipe({
    enabled: () => provider.swipeToDismiss?.value === true,
    host: () => host.value,
    setPaused: (paused) => {
        provider.setPaused(props.toast.id, 'swipe', paused);
    },
    dismiss,
});
// A swipe ends where it is when its toast is dismissed, so the exit starts there.
watch(() => provider.api.toasts.value.some(({ id }) => id === props.toast.id), (visible) => {
    if (!visible)
        swipe.stop();
}, { flush: 'sync' });
// The viewport returns focus for a toast that it lets fade out. This covers one
// that is removed at once. A toast never takes focus, but if the user's focus is inside it when it
// leaves (Escape, Close, or an action that dismisses), return focus to where
// it was before it entered the region rather than dropping it on <body>.
onBeforeUnmount(() => {
    const element = host.value;
    const active = typeof document === 'undefined' ? null : document.activeElement;
    if (element && active && element.contains(active)) {
        viewport?.restoreFocus();
    }
});
provide(ghostToastItemContextKey, {
    toast: computed(() => props.toast),
    dismiss,
});
const bindings = computed(() => mergeProps(attrs, swipe.bindings.value, {
    class: 'ghost-toast',
    'data-ghost-toast': '',
    'data-part': 'root',
    // The viewport passes `closed` while the toast leaves.
    'data-state': attrs['data-state'] ?? 'open',
    // Omitted for the default type so selectors only match the variant.
    'data-type': props.toast.type === 'default' ? undefined : props.toast.type,
    onMouseenter: handleMouseenter,
    onMouseleave: handleMouseleave,
    onFocusin: handleFocusin,
    onFocusout: handleFocusout,
    onKeydown: handleKeydown,
}));
const slotProps = computed(() => ({
    toast: props.toast,
    dismiss,
}));
let __VLS_exposed;
defineExpose({
    get element() {
        return host.value;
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "host",
        ...(__VLS_unwrap(bindings, {})),
    });
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        ...(__VLS_unwrap(slotProps, {})),
    });
    // @ts-ignore
    [bindings, slotProps,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
