import { defineComponent, shallowRef } from 'vue';
import { GhostPromptComposerSubmit as GhostUnstyledPromptComposerSubmit, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostPromptComposerSubmitComponent = defineComponent({
    name: 'GhostPromptComposerSubmit',
    inheritAttrs: false,
    setup(_props, { expose, slots }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = shallowRef(null);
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
        return () => themedScope(GhostUnstyledPromptComposerSubmit, { ref: inner }, slots);
    },
});
/** Themed {@link GhostPromptComposerSubmit}: the solid accent button. */
export const GhostPromptComposerSubmit = GhostPromptComposerSubmitComponent;
