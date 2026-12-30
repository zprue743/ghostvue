import { defineComponent, h, ref } from 'vue';
import { GhostCommandPalette as GhostUnstyledCommandPalette, } from '@ghostvue/vue';
const GhostCommandPaletteComponent = defineComponent({
    name: 'GhostCommandPalette',
    inheritAttrs: false,
    props: {
        open: {
            type: Boolean,
            default: undefined,
        },
        defaultOpen: { type: Boolean, default: false },
        search: {
            type: String,
            default: undefined,
        },
        defaultSearch: { type: String, default: '' },
        loading: { type: Boolean, default: false },
        modal: { type: Boolean, default: true },
        disabled: { type: Boolean, default: false },
        closeOnSelect: { type: Boolean, default: true },
        closeOnEscape: { type: Boolean, default: true },
        messages: {
            type: Object,
            default: undefined,
        },
    },
    emits: {
        'update:open': (open) => typeof open === 'boolean',
        'update:search': (search) => typeof search === 'string',
        search: (payload) => typeof payload.requestId === 'number',
        command: (payload) => typeof payload.id === 'string',
    },
    setup(props, { attrs, emit, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
            blur() {
                inner.value?.blur();
            },
            open() {
                inner.value?.open();
            },
            close() {
                inner.value?.close();
            },
            focusInput() {
                inner.value?.focusInput();
            },
        });
        // Same technique as the themed GhostTree: keeping the object-payload
        // forwarder out of the literal props object stops type-aware tooling from
        // resolving `h()` to the intrinsic-element overload.
        const eventForwarders = {
            onCommand: (payload) => {
                emit('command', payload);
            },
        };
        return () => h(GhostUnstyledCommandPalette, {
            ...attrs,
            ref: inner,
            open: props.open,
            defaultOpen: props.defaultOpen,
            search: props.search,
            defaultSearch: props.defaultSearch,
            loading: props.loading,
            modal: props.modal,
            disabled: props.disabled,
            closeOnSelect: props.closeOnSelect,
            closeOnEscape: props.closeOnEscape,
            messages: props.messages,
            'onUpdate:open': (next) => {
                emit('update:open', next);
            },
            'onUpdate:search': (next) => {
                emit('update:search', next);
            },
            onSearch: (payload) => {
                emit('search', payload);
            },
            ...eventForwarders,
        }, slots);
    },
});
/**
 * Themed {@link GhostCommandPalette} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled
 * primitive, including the exposed `open()`, `close()`, and `focusInput()`.
 */
export const GhostCommandPalette = GhostCommandPaletteComponent;
