import { defineComponent } from 'vue';
import { GhostKbd as GhostUnstyledKbd, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostKbdComponent = defineComponent({
    name: 'GhostKbd',
    inheritAttrs: false,
    props: {
        keys: {
            type: [String, Array],
            default: undefined,
        },
        platform: {
            type: String,
            default: 'auto',
        },
        size: { type: String, default: 'md' },
    },
    setup(props, { slots }) {
        const themedScope = useThemedScopeWrapper('contents');
        return () => themedScope(GhostUnstyledKbd, {
            keys: props.keys ?? [],
            platform: props.platform,
            // CSS treats a missing attribute as the default (md).
            'data-size': props.size === 'md' ? undefined : props.size,
        }, slots);
    },
});
/**
 * Themed wrapper: size as `data-size`, instance-scoped CSS. Behavior stays on
 * the unstyled primitive; native attrs fall through.
 */
export const GhostKbd = GhostKbdComponent;
