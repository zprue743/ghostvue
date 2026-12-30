import { computed, inject, provide, useAttrs, useTemplateRef, watch, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { createDialogPartExposed } from './dialog-shared';
import { ghostDrawerContextKey } from './ghost-drawer';
import { isNavigationClick, navigationShellContextKey, } from './ghost-navigation-shell';
import GhostDrawerClose from './GhostDrawerClose.vue';
import GhostDrawerContent from './GhostDrawerContent.vue';
import GhostDrawerOverlay from './GhostDrawerOverlay.vue';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    label: undefined,
    closeLabel: undefined,
    closeAs: 'button',
    portalTo: undefined,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const shell = inject(navigationShellContextKey, null);
if (shell === null) {
    throw new Error('GhostNavigationShellPanel must be used inside GhostNavigationShell');
}
const { closeOnNavigate, drawer, layout, messages, panelElement } = shell;
const name = computed(() => props.label ?? messages.value?.label ?? 'Main navigation');
// Provided here and not by the shell root, so a stray drawer part in the page
// still reports its missing root instead of closing the navigation.
provide(ghostDrawerContextKey, drawer);
const attrs = useAttrs();
const navRef = useTemplateRef('nav');
// The rail and the drawer both bind `nav`, and only one exists at a time.
watch(navRef, (element) => {
    panelElement.value = element;
}, { flush: 'post' });
// Themed wrappers mark the panel with `data-themed`. The drawer is portaled out
// of the themed scope, so its own parts need the mark too.
const themedAttrs = computed(() => 'data-themed' in attrs ? { 'data-themed': '' } : {});
// Vue puts the consumer's scoped style id on neither the portaled drawer parts,
// which the consumer never wrote, nor the `nav`, which is slot content of
// another component. All of them are the consumer's to style.
const consumerScopeAttrs = useConsumerScopeAttrs();
const drawerPartAttrs = computed(() => ({
    ...themedAttrs.value,
    ...consumerScopeAttrs(),
}));
function onDrawerClick(event) {
    if (closeOnNavigate.value && isNavigationClick(event)) {
        drawer.close();
    }
}
let __VLS_exposed;
defineExpose(createDialogPartExposed(() => navRef.value));
const __VLS_defaults = {
    label: undefined,
    closeLabel: undefined,
    closeAs: 'button',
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
    __VLS_withDotValue(layout, {});
    __VLS_withDotValue(drawer, {});
    __VLS_withDotValue(messages, {});
    if (layout.value !== 'narrow') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.nav, __VLS_intrinsics.nav)({
            ref: "nav",
            tabindex: "-1",
            ...({ ...__VLS_unwrap(attrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
            'aria-label': (__VLS_unwrap(name, {})),
            ...{ class: "ghost-navigation-shell-panel" },
            'data-part': "panel",
            'data-shell-layout': "wide",
        });
        /** @type {__VLS_StyleScopedClasses['ghost-navigation-shell-panel']} */ ;
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({
            layout: "wide",
            close: (drawer.value.close),
        });
    }
    else {
        const __VLS_2 = GhostDrawerOverlay;
        // @ts-ignore
        const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
            // @ts-ignore
            ...{ class: "ghost-navigation-shell-overlay" }, portalTo: (__VLS_ctx.portalTo), ...(__VLS_unwrap(drawerPartAttrs, {})),
        }));
        const __VLS_4 = __VLS_3({
            ...{ class: "ghost-navigation-shell-overlay" },
            portalTo: (__VLS_ctx.portalTo),
            ...(__VLS_unwrap(drawerPartAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_3));
        /** @type {__VLS_StyleScopedClasses['ghost-navigation-shell-overlay']} */ ;
        const __VLS_7 = GhostDrawerContent || GhostDrawerContent;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            'aria-label': (__VLS_unwrap(name, {})), ...{ class: "ghost-navigation-shell-drawer" }, portalTo: (__VLS_ctx.portalTo), ...(__VLS_unwrap(drawerPartAttrs, {})),
        }));
        const __VLS_9 = __VLS_8({
            'aria-label': (__VLS_unwrap(name, {})),
            ...{ class: "ghost-navigation-shell-drawer" },
            portalTo: (__VLS_ctx.portalTo),
            ...(__VLS_unwrap(drawerPartAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        /** @type {__VLS_StyleScopedClasses['ghost-navigation-shell-drawer']} */ ;
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        const __VLS_13 = GhostDrawerClose || GhostDrawerClose;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            as: (__VLS_ctx.closeAs), dataCustom: (__VLS_ctx.closeAs === 'button' ? undefined : ''), ...{ class: "ghost-navigation-shell-close" }, ...(__VLS_unwrap(drawerPartAttrs, {})),
        }));
        const __VLS_15 = __VLS_14({
            as: (__VLS_ctx.closeAs),
            dataCustom: (__VLS_ctx.closeAs === 'button' ? undefined : ''),
            ...{ class: "ghost-navigation-shell-close" },
            ...(__VLS_unwrap(drawerPartAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        /** @type {__VLS_StyleScopedClasses['ghost-navigation-shell-close']} */ ;
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        const __VLS_20 = __VLS_asFunctionalSlot(__VLS_slots.close);
        __VLS_20({});
        (__VLS_ctx.closeLabel ?? messages.value?.close ?? 'Close');
        // @ts-ignore
        [layout, attrs, consumerScopeAttrs, name, name, drawer, portalTo, portalTo, drawerPartAttrs, drawerPartAttrs, drawerPartAttrs, closeAs, closeAs, closeLabel, messages,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.nav, __VLS_intrinsics.nav)({
            ...{ onClick: (onDrawerClick) },
            ref: "nav",
            ...({ ...__VLS_unwrap(attrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
            'aria-label': (__VLS_unwrap(name, {})),
            ...{ class: "ghost-navigation-shell-panel" },
            'data-part': "panel",
            'data-shell-layout': "narrow",
        });
        /** @type {__VLS_StyleScopedClasses['ghost-navigation-shell-panel']} */ ;
        const __VLS_22 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_22({
            layout: "narrow",
            close: (drawer.value.close),
        });
        // @ts-ignore
        [attrs, consumerScopeAttrs, name, drawer,];
    }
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
