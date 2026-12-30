import { defineComponent } from 'vue';
import { GhostIcon as GhostUnstyledIcon } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostIconComponent = defineComponent({
    name: 'GhostIcon',
    inheritAttrs: false,
    props: {
        path: {
            type: [String, Array],
            default: () => [],
        },
        viewBox: { type: String, default: '0 0 24 24' },
        filled: { type: Boolean, default: false },
    },
    setup(props, { slots }) {
        const themedScope = useThemedScopeWrapper('contents');
        return () => themedScope(GhostUnstyledIcon, { ...props }, slots);
    },
});
/**
 * Themed wrapper: instance-scoped CSS sizes the icon from the text around it.
 * Behavior stays on the unstyled primitive; native attrs fall through.
 */
export const GhostIcon = GhostIconComponent;
