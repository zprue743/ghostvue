import { defineComponent, ref } from 'vue';
import { GhostToolbar as GhostUnstyledToolbar, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostToolbarComponent = defineComponent({
    name: 'GhostToolbar',
    inheritAttrs: false,
    setup(_props, { slots, expose }) {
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
        return () => themedScope(GhostUnstyledToolbar, { ref: inner }, slots);
    },
});
/** Themed wrapper: layout via instance-scoped CSS. Behavior stays unstyled. */
export const GhostToolbar = GhostToolbarComponent;
