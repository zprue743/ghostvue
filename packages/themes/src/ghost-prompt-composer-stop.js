import { defineComponent, shallowRef } from 'vue';
import { GhostPromptComposerStop as GhostUnstyledPromptComposerStop, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostPromptComposerStopComponent = defineComponent({
    name: 'GhostPromptComposerStop',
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
        return () => themedScope(GhostUnstyledPromptComposerStop, { ref: inner, 'data-variant': 'outline', 'data-tone': 'neutral' }, slots);
    },
});
/** Themed {@link GhostPromptComposerStop}: the outline neutral button. */
export const GhostPromptComposerStop = GhostPromptComposerStopComponent;
