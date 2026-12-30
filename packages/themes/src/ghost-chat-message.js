import { defineComponent, h } from 'vue';
import { GhostChatMessage as GhostUnstyledChatMessage, } from '@ghostvue/vue';
const GhostChatMessageComponent = defineComponent({
    name: 'GhostChatMessage',
    inheritAttrs: false,
    props: {
        side: {
            type: String,
            default: 'start',
        },
        status: {
            type: String,
            default: 'complete',
        },
        typingLabel: { type: String, default: 'Typing' },
    },
    setup(props, { attrs, slots }) {
        return () => h(GhostUnstyledChatMessage, {
            ...attrs,
            side: props.side,
            status: props.status,
            typingLabel: props.typingLabel,
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed wrapper: `data-themed` scopes the recipe on the `<article>` root
 * itself, so the component's `$el` stays the message root and a list item can
 * hold it directly. Behavior and part order stay on the unstyled primitive.
 */
export const GhostChatMessage = GhostChatMessageComponent;
