import { computed, inject, nextTick, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, } from 'vue';
import { logGhostCode } from './dev-codes';
import { navigationMenuContextKey, navigationMenuItemKey, } from './ghost-navigation-menu';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, } = {};
const props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const context = inject(navigationMenuContextKey);
if (!context) {
    throw new Error('GhostNavigationMenuItem must be used inside GhostNavigationMenu');
}
const { openItem, orientation, register } = context;
const element = useTemplateRef('element');
const defaultContentId = useGhostId('ghost-navigation-menu-content');
const customContentId = shallowRef(null);
const item = {
    value: () => props.value,
    isDisabled: shallowRef(false),
    isLeaving: false,
    element,
    trigger: shallowRef(null),
    panel: shallowRef(null),
    hasPanel: shallowRef(false),
    isOpen: computed(() => openItem.value === item),
    defaultContentId,
    contentId: computed(() => customContentId.value ?? defaultContentId.value),
    setContentId(id) {
        customContentId.value = id;
    },
};
const { isOpen, trigger } = item;
provide(navigationMenuItemKey, item);
const unregister = register(item);
onBeforeUnmount(() => {
    item.isLeaving = true;
    context.rescueFocus(item);
    unregister();
});
if (process.env.NODE_ENV !== 'production') {
    onMounted(async () => {
        await nextTick();
        if (trigger.value && !item.hasPanel.value) {
            logGhostCode('GHOST223', { value: String(props.value) });
        }
    });
}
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
    __VLS_withDotValue(isOpen, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
        ref: "element",
        ...{ class: "ghost-navigation-menu-item" },
        'data-part': "item",
        'data-orientation': (__VLS_unwrap(orientation, {})),
        'data-state': (isOpen.value ? 'open' : 'closed'),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-navigation-menu-item']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [orientation, isOpen,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
