import { computed, provide, shallowRef } from 'vue';
import { ghostContextMenuContextKey, ghostContextMenuFocusStateKey, } from './ghost-context-menu';
import { useGhostContextMenu } from './use-ghost-context-menu';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
// GhostContextMenu renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostContextMenu', 'GhostContextMenuTrigger or GhostContextMenuContent');
}
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const { isOpen, open: openMenu, close, openAtPointer, triggerId: defaultTriggerId, contentId: defaultContentId, virtualReference, pointerPosition, } = useGhostContextMenu({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    onOpenChange: (next) => {
        emit('update:open', next);
    },
});
const customTriggerId = shallowRef(null);
const customContentId = shallowRef(null);
const triggerElement = shallowRef(null);
// Written by the trigger, read by the content: where focus returns on close
// when the trigger wraps a composite widget (`focusTarget="descendant"`).
provide(ghostContextMenuFocusStateKey, {
    focusTarget: shallowRef('self'),
    restoreTarget: shallowRef(null),
    restoreDescendant: shallowRef(null),
});
provide(ghostContextMenuContextKey, {
    isOpen,
    open: openMenu,
    close,
    openAtPointer,
    defaultTriggerId,
    defaultContentId,
    triggerId: computed(() => customTriggerId.value ?? defaultTriggerId.value),
    contentId: computed(() => customContentId.value ?? defaultContentId.value),
    triggerElement,
    virtualReference,
    pointerPosition,
    setTriggerElement(element) {
        triggerElement.value = element;
    },
    setTriggerId(id) {
        customTriggerId.value = id;
    },
    setContentId(id) {
        customContentId.value = id;
    },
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
