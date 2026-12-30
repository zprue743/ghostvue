import { defineComponent, ref } from 'vue';
import { GhostDateTimePickerOccurrence as GhostUnstyledDateTimePickerOccurrence, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostDateTimePickerOccurrenceComponent = defineComponent({
    name: 'GhostDateTimePickerOccurrence',
    inheritAttrs: false,
    setup(_props, { expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
        });
        return () => themedScope(GhostUnstyledDateTimePickerOccurrence, { ref: inner });
    },
});
/** Themed {@link GhostDateTimePickerOccurrence}: the radio group recipe. */
export const GhostDateTimePickerOccurrence = GhostDateTimePickerOccurrenceComponent;
