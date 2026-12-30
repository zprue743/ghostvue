import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { isThemePreviewReady, sendThemeToPreview, themePreviewHash, themePreviewViews, } from './preview-theme';
/**
 * Connects the frame with the preview app to the page: sends the theme, and
 * keeps `view` in step with the links inside the app.
 */
export function usePreviewFrame(frame, theme) {
    const view = ref('overview');
    function send() {
        const current = theme();
        if (frame.value && current)
            sendThemeToPreview(frame.value, current);
    }
    function readView() {
        const hash = frame.value?.contentWindow?.location.hash;
        const current = themePreviewViews.find(({ id }) => themePreviewHash(id) === hash);
        if (current)
            view.value = current.id;
    }
    let loaded = false;
    /**
     * The frame has a new window, with no listeners, each time it loads. The view
     * can have been chosen before that.
     */
    function onLoad() {
        loaded = true;
        frame.value?.contentWindow?.addEventListener('hashchange', readView);
        show(view.value);
    }
    function show(next) {
        view.value = next;
        const location = frame.value?.contentWindow?.location;
        if (!loaded || !location)
            return;
        // The whole address, because the browser would add only a hash to that of
        // this page. `replace`, so that the Back button leaves the Studio.
        location.replace(new URL(themePreviewHash(next), location.href));
    }
    function onMessage({ data, source }) {
        if (source === frame.value?.contentWindow && isThemePreviewReady(data)) {
            send();
        }
    }
    watch(theme, send);
    onMounted(() => {
        window.addEventListener('message', onMessage);
    });
    onBeforeUnmount(() => {
        window.removeEventListener('message', onMessage);
    });
    return { view, onLoad, show };
}
