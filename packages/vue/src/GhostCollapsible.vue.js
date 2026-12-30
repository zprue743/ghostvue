import { computed, provide, shallowRef, toRef } from 'vue';
import { ghostCollapsibleContextKey } from './ghost-collapsible';
import { useGhostCollapsible } from './use-ghost-collapsible';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
// GhostCollapsible renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostCollapsible', 'GhostCollapsibleTrigger or GhostCollapsibleContent');
}
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
    disabled: false,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const { isOpen, open: openPanel, close, toggle, triggerId: defaultTriggerId, contentId: defaultContentId, } = useGhostCollapsible({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    onOpenChange: (next) => {
        emit('update:open', next);
    },
});
const customTriggerId = shallowRef(null);
const customContentId = shallowRef(null);
const triggerRegistered = shallowRef(false);
provide(ghostCollapsibleContextKey, {
    isOpen,
    disabled: toRef(props, 'disabled'),
    open: openPanel,
    close,
    toggle,
    defaultTriggerId,
    defaultContentId,
    triggerId: computed(() => customTriggerId.value ?? defaultTriggerId.value),
    contentId: computed(() => customContentId.value ?? defaultContentId.value),
    triggerRegistered,
    setTriggerId(id) {
        customTriggerId.value = id;
    },
    setTriggerRegistered(registered) {
        triggerRegistered.value = registered;
    },
    setContentId(id) {
        customContentId.value = id;
    },
});
const __VLS_defaults = {
    open: undefined,
    defaultOpen: false,
    disabled: false,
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
        toggle: (__VLS_unwrap(toggle, {})),
    });
    // @ts-ignore
    [isOpen, toggle,];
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
