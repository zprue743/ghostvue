import { inject, onBeforeUnmount, useTemplateRef, watch } from 'vue';
import { navigationMenuContextKey, navigationMenuItemKey, } from './ghost-navigation-menu';
import { useContentPartId } from './registration-owner';
import { useGhostPresence } from './use-ghost-presence';
const { defineProps, defineSlots, defineExpose, } = {};
const __VLS_props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const injectedMenu = inject(navigationMenuContextKey);
const injectedItem = inject(navigationMenuItemKey);
if (!injectedMenu || !injectedItem) {
    throw new Error('GhostNavigationMenuContent must be used inside GhostNavigationMenuItem');
}
const menu = injectedMenu;
const item = injectedItem;
const { orientation } = menu;
const { isOpen } = item;
const element = useTemplateRef('element');
const contentId = useContentPartId(item, () => isOpen.value);
const { dataState, isExiting, isPresent } = useGhostPresence({
    present: isOpen,
    element: () => element.value,
});
item.hasPanel.value = true;
watch(element, (panel) => {
    item.panel.value = panel;
}, { flush: 'post' });
// Runs before the panel is hidden, which would drop the focus in it.
watch(isOpen, (open) => {
    if (!open)
        menu.rescueFocus(item);
});
onBeforeUnmount(() => {
    menu.rescueFocus(item);
    item.panel.value = null;
    item.hasPanel.value = false;
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value ?? null;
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
    __VLS_withDotValue(isPresent, {});
    __VLS_withDotValue(menu, {});
    __VLS_withDotValue(isExiting, {});
    if (isPresent.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!(isPresent.value))
                        throw 0;
                    return (menu.value.keepOpen());
                    // @ts-ignore
                    [isPresent, menu,];
                } },
            ...{ onPointerenter: (menu.value.panelEnter) },
            ...{ onPointerleave: (menu.value.panelLeave) },
            id: (__VLS_unwrap(contentId, {})),
            ref: "element",
            ...{ class: "ghost-navigation-menu-content" },
            'data-part': "content",
            'data-orientation': (__VLS_unwrap(orientation, {})),
            'data-state': (__VLS_unwrap(dataState, {})),
            inert: (isExiting.value || undefined),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-navigation-menu-content']} */ ;
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({});
    }
    // @ts-ignore
    [menu, menu, contentId, orientation, dataState, isExiting,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
