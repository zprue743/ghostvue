import { onBeforeUnmount, onMounted } from 'vue';
import { LINK_MARK } from './theme-file';
/**
 * Hands the theme in the address to `open`, now and when another link is pasted
 * there. It takes the theme out of the address, because a reload would bring it
 * back over the changes made since.
 */
export function useThemeLink(open) {
    function read() {
        const { hash, pathname, search } = window.location;
        if (!hash.startsWith(LINK_MARK))
            return;
        window.history.replaceState(window.history.state, '', pathname + search);
        void open(hash);
    }
    onMounted(() => {
        read();
        window.addEventListener('hashchange', read);
    });
    onBeforeUnmount(() => {
        window.removeEventListener('hashchange', read);
    });
}
