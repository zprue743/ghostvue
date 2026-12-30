import { provide } from 'vue';
import { ghostCommandPaletteContextKey, } from './ghost-command-palette';
import { useConfigMessages } from './ghost-config-provider';
import { useGhostCommandPalette } from './use-ghost-command-palette';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
// GhostCommandPalette renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostCommandPalette', 'GhostCommandPaletteTrigger or GhostCommandPaletteContent');
}
const props = withDefaults(defineProps(), {
    open: undefined,
    defaultOpen: false,
    search: undefined,
    defaultSearch: '',
    loading: false,
    modal: true,
    disabled: false,
    closeOnSelect: true,
    closeOnEscape: true,
    messages: undefined,
});
const configMessages = useConfigMessages('commandPalette', () => props.messages);
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const palette = useGhostCommandPalette({
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    search: () => props.search,
    defaultSearch: () => props.defaultSearch,
    loading: () => props.loading,
    modal: () => props.modal,
    disabled: () => props.disabled,
    closeOnSelect: () => props.closeOnSelect,
    closeOnEscape: () => props.closeOnEscape,
    messages: () => configMessages.value,
    onOpenChange: (next) => {
        emit('update:open', next);
    },
    onSearchChange: (next) => {
        emit('update:search', next);
    },
    onSearch: (payload) => {
        emit('search', payload);
    },
    onCommand: (payload) => {
        emit('command', payload);
    },
});
provide(ghostCommandPaletteContextKey, palette);
const { isOpen, searchValue, loading: isLoading, close, focusInput, inputElement, } = palette;
let __VLS_exposed;
defineExpose({
    get element() {
        return inputElement.value;
    },
    focus(options) {
        inputElement.value?.focus(options);
    },
    blur() {
        inputElement.value?.blur();
    },
    open: palette.open,
    close,
    focusInput,
});
const __VLS_defaults = {
    open: undefined,
    defaultOpen: false,
    search: undefined,
    defaultSearch: '',
    loading: false,
    modal: true,
    disabled: false,
    closeOnSelect: true,
    closeOnEscape: true,
    messages: undefined,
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
        search: (__VLS_unwrap(searchValue, {})),
        loading: (__VLS_unwrap(isLoading, {})),
        close: (__VLS_unwrap(close, {})),
        focusInput: (__VLS_unwrap(focusInput, {})),
    });
    // @ts-ignore
    [isOpen, searchValue, isLoading, close, focusInput,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
