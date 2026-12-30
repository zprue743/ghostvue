import { defineComponent } from 'vue';
import { GhostColorSwatch as GhostUnstyledColorSwatch, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostColorSwatchComponent = defineComponent({
    name: 'GhostColorSwatch',
    inheritAttrs: false,
    props: {
        color: { type: String, required: true },
        size: { type: String, default: 'md' },
    },
    setup(props) {
        const themedScope = useThemedScopeWrapper('contents');
        return () => themedScope(GhostUnstyledColorSwatch, {
            color: props.color,
            // CSS treats a missing attribute as the default (md).
            'data-size': props.size === 'md' ? undefined : props.size,
        });
    },
});
/** Themed color chip with a border, and a checkerboard behind the color. */
export const GhostColorSwatch = GhostColorSwatchComponent;
