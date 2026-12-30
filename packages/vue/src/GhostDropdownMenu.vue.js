import { computed, provide, shallowRef, watch } from 'vue';
import { ghostDropdownMenuContextKey } from './ghost-dropdown-menu';
import { useGhostDropdownMenu } from './use-ghost-dropdown-menu';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
// GhostDropdownMenu renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostDropdownMenu', 'GhostDropdownMenuTrigger or GhostDropdownMenuContent');
}
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const { isOpen, open: openMenu, close, toggle, triggerId: defaultTriggerId, contentId: defaultContentId, } = useGhostDropdownMenu({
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
provide(ghostDropdownMenuContextKey, {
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
