import { computed, toValue } from 'vue';
import { useGhostId } from './use-ghost-id';
/**
 * One message in a conversation: side, arrival status, and part structure.
 *
 * The composable owns no browser work, so server and client markup match.
 * The root is an `<article>` named by its header; there is deliberately no
 * `aria-busy` in any status, because some screen readers drop busy subtrees
 * from their browse buffer and would hide the typing label and partial reply.
 */
export function useGhostChatMessage(options = {}) {
    const side = computed(() => toValue(options.side) ?? 'start');
    const status = computed(() => toValue(options.status) ?? 'complete');
    const headerId = useGhostId('ghost-chat-message-header');
    const rootProps = computed(() => {
        const props = {
            class: 'ghost-chat-message',
            'data-part': 'root',
            'data-side': side.value,
            'data-status': status.value,
        };
        if (toValue(options.hasHeader)) {
            props['aria-labelledby'] = headerId.value;
        }
        return props;
    });
    const headerProps = computed(() => ({
        'data-part': 'header',
        id: headerId.value,
    }));
    return {
        side,
        status,
        headerId,
        rootProps,
        avatarProps: { 'data-part': 'avatar' },
        headerProps,
        bubbleProps: { 'data-part': 'bubble' },
        footerProps: { 'data-part': 'footer' },
        typingProps: { 'data-part': 'typing' },
    };
}
