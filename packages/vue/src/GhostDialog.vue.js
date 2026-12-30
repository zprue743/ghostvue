import { provide } from 'vue';
import { createDialogPartsContext } from './dialog-shared';
import { ghostDialogContextKey } from './ghost-dialog';
import { useGhostDialog } from './use-ghost-dialog';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
// GhostDialog renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostDialog', 'GhostDialogTrigger or GhostDialogContent');
}
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
    modal: true,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const state = useGhostDialog({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    modal: () => props.modal,
    onOpenChange: (next) => {
        emit('update:open', next);
    },
});
// Part registration, custom-id tracking, and the non-modal `openedAtMount`
// rule live in the internal dialog-shared module (also used by GhostDrawer).
const context = createDialogPartsContext(state);
provide(ghostDialogContextKey, context);
const { isOpen, close } = state;
const __VLS_defaults = {
    open: undefined,
    defaultOpen: false,
    modal: true,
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
