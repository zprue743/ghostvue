import { defineComponent, h, shallowRef, } from 'vue';
import { GhostAvatarGroup as GhostUnstyledAvatarGroup, GhostVisuallyHidden, } from '@ghostvue/vue';
import { GhostAvatar } from './ghost-avatar';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const propOptions = {
    items: {
        type: Array,
        required: true,
    },
    max: { type: Number, default: undefined },
    total: { type: Number, default: undefined },
    messages: {
        type: Object,
        default: () => ({}),
    },
    size: { type: String, default: 'md' },
};
// Vue infers the item type from setup. The runtime prop options are attached
// because a function component signature carries none.
const AvatarGroup = Object.assign(defineComponent((props, { slots, expose }) => {
    const themedScope = useThemedScopeWrapper('contents');
    const inner = shallowRef(null);
    expose({
        get element() {
            return inner.value?.element ?? null;
        },
    });
    const defaultItem = ({ item }) => [
        h(GhostAvatar, {
            name: item.name,
            src: item.src,
            size: props.size ?? 'md',
            'aria-hidden': 'true',
        }),
        h(GhostVisuallyHidden, null, () => item.name),
    ];
    return () => themedScope(GhostUnstyledAvatarGroup, {
        ref: inner,
        items: props.items,
        max: props.max,
        total: props.total,
        messages: props.messages,
        'data-size': props.size === 'md' ? undefined : props.size,
    }, { overflow: slots['overflow'], item: slots['item'] ?? defaultItem });
}, { name: 'GhostAvatarGroup', inheritAttrs: false }), { props: propOptions });
/**
 * Themed avatar group: overlapping themed avatars with a ring in the color of
 * the surface behind them.
 */
export const GhostAvatarGroup = AvatarGroup;
