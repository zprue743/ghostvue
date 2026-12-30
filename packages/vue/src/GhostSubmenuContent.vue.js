import { computed, inject, provide, useTemplateRef, watch, watchPostEffect, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import GhostPortal from './GhostPortal.vue';
import { isImeComposing } from './is-ime-composing';
import { menuLevelKey, submenuKey } from './use-ghost-menu-branch';
import { focusFirstMenuItem, useGhostMenuLevelCollection, } from './use-ghost-menu-collection';
import { useMenuFloating } from './use-menu-floating';
import { useMenuPresence } from './use-menu-presence';
const { defineProps, defineSlots, withDefaults, defineOptions, } = {};
const props = withDefaults(defineProps(), { portal: false, portalTo: undefined });
const __VLS_slots = defineSlots();
void __VLS_slots;
defineOptions({ inheritAttrs: false });
const injected = inject(submenuKey);
if (!injected)
    throw new Error('GhostSubmenuContent must be used inside GhostSubmenu');
const submenu = injected;
const { branch } = submenu;
const { level } = branch;
provide(menuLevelKey, level);
const host = useTemplateRef('surface');
const presence = useMenuPresence({
    open: level.visible,
    element: () => host.value,
    positioned: () => floating.isPositioned.value,
    replaced: () => level.parent?.activeChild() !== undefined,
});
const { presentElement, openElement: element } = presence;
watch(element, submenu.setSurface, { flush: 'sync' });
const direction = computed(() => level.root.direction());
const floating = useMenuFloating(branch.trigger, presentElement, {
    placement: () => (direction.value === 'rtl' ? 'left-start' : 'right-start'),
    flip: true,
    // With no room on either side, the submenu covers its menu instead of
    // leaving the screen.
    shift: { crossAxis: true },
    // Fixed positioning takes an inline child out of a scrolling parent's clip.
    strategy: () => !props.portal && level.parent?.clips.value ? 'fixed' : 'absolute',
}, () => level);
watchPostEffect(() => {
    const surface = element.value;
    // Press can request focus after hover has already positioned the submenu.
    if (surface && floating.isPositioned.value) {
        submenu.focusOnEntry(surface, (target) => {
            level.root.active.value = level;
            if (!focusFirstMenuItem(target))
                target.focus({ preventScroll: true });
        });
    }
});
useGhostMenuLevelCollection(element, {
    active: () => level.root.active.value === level,
    onFocusIn() {
        level.root.active.value = level;
    },
    onNavigate: level.dismissOnNavigate,
    onTab: level.root.tab,
});
const contentStyle = computed(() => ({
    position: floating.strategy.value,
    left: `${String(floating.x.value)}px`,
    top: `${String(floating.y.value)}px`,
    visibility: floating.isPositioned.value ? undefined : 'hidden',
    ...presence.exitStyle.value,
}));
function handleKeydown(event) {
    const back = direction.value === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (event.defaultPrevented ||
        isImeComposing(event) ||
        // Browser and system shortcuts, such as Alt+Left for back.
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight'))
        return;
    const target = event.target;
    if (!(target instanceof Element) ||
        target.closest('[data-ghost-menu-level]') !== element.value)
        return;
    if (event.key === back) {
        event.preventDefault();
        submenu.close(true);
    }
    else if (level.root.adjacent) {
        event.preventDefault();
        level.root.adjacent(event.key);
    }
}
function onPointerEnter(event) {
    if (event.pointerType === 'mouse')
        submenu.keepHoveredBranch();
}
// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs();
const __VLS_defaults = { portal: false, portalTo: undefined };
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
    __VLS_withDotValue(presence, {});
    __VLS_withDotValue(submenu, {});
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
    if (presence.value.isPresent.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onKeydown: (handleKeydown) },
            ...{ onPointerenter: (onPointerEnter) },
            ...{ onPointerleave: (...[$event]) => {
                    void $event;
                    if (!(presence.value.isPresent.value))
                        throw 0;
                    return (submenu.value.hoverOut($event, 'surface'));
                    // @ts-ignore
                    [presence, submenu,];
                } },
            ...({
                ...__VLS_ctx.$attrs,
                ...__VLS_unwrap(consumerScopeAttrs, {})(),
                ...presence.value.exitAttrs.value,
            }),
            id: (submenu.value.contentId()),
            ref: "surface",
            role: "menu",
            tabindex: "-1",
            dir: (__VLS_unwrap(direction, {})),
            'aria-labelledby': (submenu.value.triggerId()),
            ...{ style: (__VLS_unwrap(contentStyle, {})) },
            'data-ghost-menu-level': true,
            'data-part': "sub-content",
            'data-state': (presence.value.dataState.value),
        });
        const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_7({});
    }
    // @ts-ignore
    [presence, presence, submenu, submenu, $attrs, consumerScopeAttrs, direction, contentStyle,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
