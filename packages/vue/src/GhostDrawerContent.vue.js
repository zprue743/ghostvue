import { computed, nextTick, onMounted, onUnmounted, shallowRef, useTemplateRef, watch, } from 'vue';
import { injectDialogPartsContext, useDialogContentPart } from './dialog-shared';
import { useConfigField, usePortalDirection } from './ghost-config-provider';
import { ghostDrawerContextKey, resolveDrawerDir, } from './ghost-drawer';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import GhostPortal from './GhostPortal.vue';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    side: undefined,
    dir: undefined,
    role: 'dialog',
    closeOnEscape: true,
    closeOnOutsideClick: undefined,
    portal: true,
    portalTo: undefined,
    focusReady: true,
    initialFocus: undefined,
    returnFocus: undefined,
});
const context = injectDialogPartsContext(ghostDrawerContextKey, 'GhostDrawerContent', 'GhostDrawer');
const hostRef = useTemplateRef({});
watch(() => props.side, (side) => {
    context.setContentSide(side ?? null);
}, { immediate: true });
const configuredDir = useConfigField('dir');
const portalDirection = usePortalDirection(props);
// A provider's direction counts as requested once the drawer leaves its place;
// inline, the DOM around it decides after mount.
const explicitDir = computed(() => props.dir ?? context.dir.value ?? portalDirection().dir);
// Server render and the first client render agree on the requested direction
// or the provider's, else `ltr` (no DOM reads during setup), so hydration never
// mismatches. The DOM-based resolution below runs after mount.
const initialDir = () => explicitDir.value ?? configuredDir.value ?? 'ltr';
const resolvedDir = shallowRef(initialDir());
// Focus scope, dismissable layer, scroll lock, inert isolation, ARIA linking,
// and GHOST002/GHOST003 diagnostics are shared with GhostDialogContent.
const { attrs, presentElement, isPresent, contentAttrs, exposed } = useDialogContentPart(context, props, hostRef, {
    extraAttrs: () => {
        const hooks = {
            'data-side': context.side.value,
            'data-dir': resolvedDir.value,
        };
        // A portaled `position: fixed` surface inherits direction from <body>,
        // not from the subtree around the trigger. Mirror the resolved direction
        // onto the host so interior flow matches the edge it is anchored to.
        // `dir="ltr"` is only written when requested explicitly so ordinary LTR
        // drawers keep inheriting from the document.
        if (resolvedDir.value === 'rtl' || explicitDir.value !== undefined) {
            hooks['dir'] = resolvedDir.value;
        }
        return hooks;
    },
});
const portalTo = useConfigField('portalTo', () => props.portalTo);
let active = true;
let mounted = false;
onMounted(() => {
    mounted = true;
    refreshDir();
});
onUnmounted(() => {
    active = false;
    context.setContentSide(null);
});
// Resolve against the mounted surface (live through the exit) so the exit
// slide never flips edge when the open-gated element clears at close.
function refreshDir() {
    resolvedDir.value = mounted
        ? resolveDrawerDir({
            dir: explicitDir.value,
            contentElement: presentElement.value,
            triggerElement: context.triggerElement.value,
        })
        : initialDir();
}
watch([
    explicitDir,
    presentElement,
    () => context.triggerElement.value,
    () => props.portal,
    portalTo,
], () => {
    refreshDir();
    // GhostPortal may move an open-at-mount surface on the next tick; resolve
    // again from its final location.
    void nextTick(() => {
        if (active) {
            refreshDir();
        }
    });
}, { immediate: true, flush: 'post' });
let __VLS_exposed;
defineExpose(exposed);
// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs();
const __VLS_defaults = {
    as: 'div',
    side: undefined,
    dir: undefined,
    role: 'dialog',
    closeOnEscape: true,
    closeOnOutsideClick: undefined,
    portal: true,
    portalTo: undefined,
    focusReady: true,
    initialFocus: undefined,
    returnFocus: undefined,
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
    __VLS_withDotValue(isPresent, {});
    __VLS_withDotValue(attrs, {});
    const __VLS_0 = GhostPortal || GhostPortal;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        to: (__VLS_unwrap(portalTo, {})), disabled: (!__VLS_ctx.portal),
    }));
    const __VLS_2 = __VLS_1({
        to: (__VLS_unwrap(portalTo, {})),
        disabled: (!__VLS_ctx.portal),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    if (isPresent.value) {
        const __VLS_6 = (__VLS_ctx.as);
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ref: "host", ...{ class: (['ghost-drawer-content', attrs.value['class']]) }, ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }));
        const __VLS_8 = __VLS_7({
            ref: "host",
            ...{ class: (['ghost-drawer-content', attrs.value['class']]) },
            ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_11;
        /** @type {__VLS_StyleScopedClasses['ghost-drawer-content']} */ ;
        var __VLS_9;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
        var __VLS_14 = {};
        // @ts-ignore
        [portalTo, portal, isPresent, as, attrs, contentAttrs, consumerScopeAttrs,];
    }
    // @ts-ignore
    [];
    var __VLS_12 = __VLS_11, __VLS_15 = __VLS_14;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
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
