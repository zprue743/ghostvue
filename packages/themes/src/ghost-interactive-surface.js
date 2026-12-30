import { defineComponent, ref } from 'vue';
import { GhostInteractiveSurface as GhostUnstyledInteractiveSurface, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostInteractiveSurfaceComponent = defineComponent({
    name: 'GhostInteractiveSurface',
    inheritAttrs: false,
    props: {
        as: {
            type: String,
            default: 'div',
        },
        effects: {
            type: Array,
            default: () => ['spotlight'],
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
        return () => themedScope(GhostUnstyledInteractiveSurface, {
            ref: inner,
            as: props.as,
            effects: props.effects,
        }, slots);
    },
});
/**
 * Themed wrapper: instance-scoped CSS. Behavior stays on the unstyled
 * primitive; native attrs fall through.
 */
export const GhostInteractiveSurface = GhostInteractiveSurfaceComponent;
