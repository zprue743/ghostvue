import { inject, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';
import { navigationMenuContextKey, navigationMenuItemKey, } from './ghost-navigation-menu';
const { defineProps, defineSlots, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), { disabled: false });
const __VLS_slots = defineSlots();
void __VLS_slots;
const injectedMenu = inject(navigationMenuContextKey);
const injectedItem = inject(navigationMenuItemKey);
if (!injectedMenu || !injectedItem) {
    throw new Error('GhostNavigationMenuTrigger must be used inside GhostNavigationMenuItem');
}
const menu = injectedMenu;
const item = injectedItem;
const { contentId, hasPanel, isOpen } = item;
const element = useTemplateRef('element');
// Before the watchers of the parts read whether the item is open.
watch(() => props.disabled, (isDisabled) => {
    item.isDisabled.value = isDisabled;
}, { immediate: true, flush: 'sync' });
onMounted(() => {
    item.trigger.value = element.value;
});
onBeforeUnmount(() => {
    item.trigger.value = null;
    item.isDisabled.value = false;
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value ?? null;
    },
});
const __VLS_defaults = { disabled: false };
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
    __VLS_withDotValue(menu, {});
    __VLS_withDotValue(isOpen, {});
    __VLS_withDotValue(hasPanel, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onPointerdown: (...[$event]) => {
                void $event;
                return (menu.value.press(__VLS_unwrap(item, {})));
                // @ts-ignore
                [menu, item,];
            } },
        ...{ onClick: (...[$event]) => {
                void $event;
                return (menu.value.click(__VLS_unwrap(item, {}), $event));
                // @ts-ignore
                [menu, item,];
            } },
        ...{ onPointermove: (...[$event]) => {
                void $event;
                return (menu.value.triggerMove(__VLS_unwrap(item, {}), $event));
                // @ts-ignore
                [menu, item,];
            } },
        ...{ onPointerleave: (...[$event]) => {
                void $event;
                return (menu.value.triggerLeave(__VLS_unwrap(item, {}), $event));
                // @ts-ignore
                [menu, item,];
            } },
        ref: "element",
        type: "button",
        ...{ class: "ghost-navigation-menu-trigger" },
        'data-part': "trigger",
        'data-orientation': (menu.value.orientation.value),
        'data-state': (isOpen.value ? 'open' : 'closed'),
        disabled: (__VLS_ctx.disabled),
        'aria-expanded': (isOpen.value),
        'aria-controls': (isOpen.value && hasPanel.value ? __VLS_unwrap(contentId, {}) : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-navigation-menu-trigger']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        open: (isOpen.value),
    });
    // @ts-ignore
    [menu, isOpen, isOpen, isOpen, isOpen, disabled, hasPanel, contentId,];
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
