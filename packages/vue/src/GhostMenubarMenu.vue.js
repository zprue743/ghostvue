import { computed, inject, onMounted, onUnmounted, provide, shallowRef, watch, } from 'vue';
import { ghostMenubarContextKey, ghostMenubarMenuContextKey, } from './ghost-menubar';
import { useGhostMenubarMenu } from './use-ghost-menubar-menu';
const { defineProps, defineEmits, defineSlots, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const menubar = inject(ghostMenubarContextKey);
if (!menubar) {
    throw new Error('GhostMenubarMenu must be used inside GhostMenubar');
}
const menuRegistrationId = Symbol('ghost-menubar-menu-registration');
const { isOpen, open: openMenu, close, toggle, triggerId: defaultTriggerId, contentId: defaultContentId, } = useGhostMenubarMenu({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    onOpenChange: (next) => {
        emit('update:open', next);
    },
});
const openedAtMount = shallowRef(isOpen.value);
watch(isOpen, (open) => {
    if (!open) {
        openedAtMount.value = false;
        focusLastOnOpen.value = false;
    }
});
const customTriggerId = shallowRef(null);
const customContentId = shallowRef(null);
const triggerRegistered = shallowRef(false);
const triggerElement = shallowRef(null);
const focusLastOnOpen = shallowRef(false);
onMounted(() => {
    menubar.registerMenu(menuRegistrationId, {
        triggerElement,
        isOpen,
        open: openMenu,
        close,
        setFocusLastOnOpen(value) {
            focusLastOnOpen.value = value;
        },
    });
});
onUnmounted(() => {
    menubar.unregisterMenu(menuRegistrationId);
});
provide(ghostMenubarMenuContextKey, {
    isOpen,
    open: openMenu,
    close,
    toggle,
    defaultTriggerId,
    defaultContentId,
    triggerId: computed(() => customTriggerId.value ?? defaultTriggerId.value),
    contentId: computed(() => customContentId.value ?? defaultContentId.value),
    triggerRegistered,
    triggerElement,
    focusLastOnOpen,
    setFocusLastOnOpen(value) {
        focusLastOnOpen.value = value;
    },
    setTriggerElement(element) {
        triggerElement.value = element;
    },
    setTriggerId(id) {
        customTriggerId.value = id;
    },
    setTriggerRegistered(registered) {
        triggerRegistered.value = registered;
    },
    setContentId(id) {
        customContentId.value = id;
    },
    openedAtMount,
});
const __VLS_defaults = {
    open: undefined,
    defaultOpen: false,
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
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        open: (__VLS_unwrap(isOpen, {})),
        close: (__VLS_unwrap(close, {})),
    });
    // @ts-ignore
    [isOpen, close,];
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
