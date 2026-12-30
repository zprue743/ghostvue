import { defineComponent, ref } from 'vue';
import { GhostInputGroupText as GhostUnstyledInputGroupText, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostInputGroupTextComponent = defineComponent({
    name: 'GhostInputGroupText',
    inheritAttrs: false,
    props: {
        decorative: { type: Boolean, default: false },
    },
    setup(props, { slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => themedScope(GhostUnstyledInputGroupText, { ref: inner, decorative: props.decorative }, slots);
    },
});
/** Themed wrapper for a prefix, unit or icon inside `GhostInputGroup`. */
export const GhostInputGroupText = GhostInputGroupTextComponent;
