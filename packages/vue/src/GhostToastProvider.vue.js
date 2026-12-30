import { computed, inject, onMounted, onUnmounted, provide, ssrContextKey, watch, } from 'vue';
import { ghostToastProviderContextKey } from './ghost-toast';
import { useGhostId } from './use-ghost-id';
import { createGhostToastStore, validateGhostToastProviderProps, } from './use-ghost-toast';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineSlots, withDefaults, defineOptions, } = {};
// GhostToastProvider renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostToastProvider', 'GhostToastViewport');
}
const props = withDefaults(defineProps(), {
    duration: 8000,
    limit: 3,
    label: 'Notifications',
    swipeToDismiss: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
// Captured during setup only, so generated ids are unique per provider and
// SSR-stable; `toast()` itself never calls useId.
const storeKey = useGhostId('ghost-toast-store');
// `ssrContextKey` is provided only while rendering on the server. Checking
// it (instead of `typeof window`) keeps jsdom SSR tests honest. T1: toast()
// during SSR is a no-op, and the client queues until a viewport mounts.
const isServer = typeof window === 'undefined' ||
    inject(ssrContextKey, null) !== null;
const store = createGhostToastStore({
    storeKey: storeKey.value,
    duration: () => props.duration,
    limit: () => props.limit,
    isServer,
});
watch(() => [props.duration, props.limit], ([duration, limit]) => {
    if (process.env.NODE_ENV !== 'production') {
        validateGhostToastProviderProps({ duration, limit });
    }
    store.refresh();
}, { immediate: true });
function onVisibilityChange() {
    store.setPageHidden(document.visibilityState === 'hidden');
}
onMounted(() => {
    onVisibilityChange();
    document.addEventListener('visibilitychange', onVisibilityChange);
});
onUnmounted(() => {
    if (!isServer) {
        document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    store.dispose();
});
provide(ghostToastProviderContextKey, {
    api: store.api,
    label: computed(() => props.label),
    politeAnnouncement: store.politeAnnouncement,
    assertiveAnnouncement: store.assertiveAnnouncement,
    attachViewport: store.attachViewport,
    setPaused: store.setPaused,
    swipeToDismiss: computed(() => props.swipeToDismiss),
});
const __VLS_defaults = {
    duration: 8000,
    limit: 3,
    label: 'Notifications',
    swipeToDismiss: false,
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
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
