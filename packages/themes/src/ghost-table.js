import { defineComponent, ref } from 'vue';
import { GhostTable as GhostUnstyledTable, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostTableComponent = defineComponent({
    name: 'GhostTable',
    inheritAttrs: false,
    props: {
        containHorizontal: {
            type: Boolean,
            default: false,
        },
        scrollLabel: {
            type: String,
            default: undefined,
        },
    },
    setup(props, { slots, expose }) {
        const themedScope = useThemedScopeWrapper('table');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => themedScope(GhostUnstyledTable, {
            containHorizontal: props.containHorizontal,
            ...(props.scrollLabel ? { scrollLabel: props.scrollLabel } : {}),
            ref: inner,
        }, slots);
    },
});
/**
 * Themed {@link GhostTable} root. Sub-parts stay unstyled; recipes target
 * `data-part` under `.ghost-themed-scope`.
 */
export const GhostTable = GhostTableComponent;
