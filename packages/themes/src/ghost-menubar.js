import { defineComponent, ref } from 'vue';
import { GhostMenubar as GhostUnstyledMenubar, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostMenubarComponent = defineComponent({
    name: 'GhostMenubar',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
        dir: {
            type: String,
            default: undefined,
        },
    },
    setup(props, { slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => themedScope(GhostUnstyledMenubar, {
            ref: inner,
            as: props.as,
            dir: props.dir,
        }, slots);
    },
});
/** Themed {@link GhostMenubar} root wrapper. */
export const GhostMenubar = GhostMenubarComponent;
