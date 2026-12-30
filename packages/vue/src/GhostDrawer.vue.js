import { computed, provide, shallowRef } from 'vue';
import { createDialogPartsContext } from './dialog-shared';
import { ghostDrawerContextKey, } from './ghost-drawer';
import { useGhostDrawer } from './use-ghost-drawer';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
// GhostDrawer renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostDrawer', 'GhostDrawerTrigger or GhostDrawerContent');
}
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
    modal: true,
    side: 'end',
    dir: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const state = useGhostDrawer({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    modal: () => props.modal,
    side: () => props.side,
    dir: () => props.dir,
    onOpenChange: (next) => {
        emit('update:open', next);
    },
});
// GhostDrawerContent may override `side`; trigger, overlay, and the slot all
// report the effective side so styling hooks stay consistent across parts.
const contentSide = shallowRef(null);
const effectiveSide = computed(() => contentSide.value ?? state.side.value);
provide(ghostDrawerContextKey, {
    ...createDialogPartsContext(state),
    side: effectiveSide,
    dir: state.dir,
    setContentSide(next) {
        contentSide.value = next;
    },
});
const { isOpen, close } = state;
const __VLS_defaults = {
    open: undefined,
    defaultOpen: false,
    modal: true,
    side: 'end',
    dir: undefined,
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
        side: (__VLS_unwrap(effectiveSide, {})),
    });
    // @ts-ignore
    [isOpen, close, effectiveSide,];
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
