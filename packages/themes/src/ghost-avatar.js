import { defineComponent, ref } from 'vue';
import { GhostAvatar as GhostUnstyledAvatar, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostAvatarComponent = defineComponent({
    name: 'GhostAvatar',
    inheritAttrs: false,
    props: {
        src: { type: String, default: undefined },
        alt: { type: String, default: undefined },
        name: { type: String, default: undefined },
        as: { type: String, default: 'span' },
        size: { type: String, default: 'md' },
    },
    setup(props, { slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => {
            const avatarProps = {
                ref: inner,
                as: props.as,
                'data-size': props.size === 'md' ? undefined : props.size,
                ...(props.src !== undefined ? { src: props.src } : {}),
                ...(props.alt !== undefined ? { alt: props.alt } : {}),
                ...(props.name !== undefined ? { name: props.name } : {}),
            };
            return themedScope(GhostUnstyledAvatar, avatarProps, slots);
        };
    },
});
/**
 * Themed wrapper: `data-size` hooks and scoped CSS. Behavior stays on the
 * unstyled primitive; native attrs fall through.
 */
export const GhostAvatar = GhostAvatarComponent;
