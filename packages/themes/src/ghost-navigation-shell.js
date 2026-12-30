import { defineComponent, ref } from 'vue';
import { GhostNavigationShell as GhostUnstyledNavigationShell, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostNavigationShellComponent = defineComponent({
    name: 'GhostNavigationShell',
    inheritAttrs: false,
    props: {
        open: {
            type: Boolean,
            default: undefined,
        },
        defaultOpen: {
            type: Boolean,
            default: false,
        },
        breakpoint: {
            type: String,
            default: 'md',
        },
        closeOnNavigate: {
            type: Boolean,
            default: true,
        },
        messages: {
            type: Object,
            default: undefined,
        },
    },
    emits: {
        'update:open': (open) => typeof open === 'boolean',
    },
    setup(props, { emit, slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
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
        });
        return () => themedScope(GhostUnstyledNavigationShell, {
            ref: inner,
            open: props.open,
            defaultOpen: props.defaultOpen,
            breakpoint: props.breakpoint,
            closeOnNavigate: props.closeOnNavigate,
            messages: props.messages,
            'onUpdate:open': (next) => {
                emit('update:open', next);
            },
        }, slots);
    },
});
/**
 * Themed {@link GhostNavigationShell} root wrapper.
 * Importing it loads the default stylesheet, whose media queries pick the
 * layout before the shell mounts; behavior stays on the unstyled component.
 */
export const GhostNavigationShell = GhostNavigationShellComponent;
