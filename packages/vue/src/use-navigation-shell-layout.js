import { nextTick, onMounted, onUnmounted, shallowRef, watch, } from 'vue';
/**
 * Tracks which navigation shell layout the viewport calls for.
 *
 * `null` during server rendering and the first client render, so both match
 * and CSS alone decides what is visible until mount.
 */
export function useNavigationShellLayout(options) {
    const layout = shallowRef(null);
    let query;
    let mounted = true;
    function setLayout(next) {
        if (next === layout.value) {
            return;
        }
        const focused = document.activeElement;
        layout.value = next;
        if (!focused || focused === document.body) {
            return;
        }
        // The rail, the trigger, the drawer, and any layer opened from them unmount
        // with the old layout. If that took the focused element with it, the
        // browser has dropped focus to `<body>`; hand it to the new layout instead.
        void nextTick(() => {
            if (mounted && !focused.isConnected && layout.value === next) {
                options.focusTarget(next)?.focus({ preventScroll: true });
            }
        });
    }
    function update() {
        if (!query) {
            return;
        }
        // Print media evaluates widths against the page box, so printing a wide
        // window can match the narrow layout. Rebuilding the page for the printer
        // would also reset the panel's state on screen.
        if (layout.value !== null && window.matchMedia('print').matches) {
            return;
        }
        setLayout(query.matches ? 'wide' : 'narrow');
    }
    function disconnect() {
        query?.removeEventListener('change', update);
        query = undefined;
    }
    onMounted(() => {
        if (typeof window.matchMedia !== 'function') {
            setLayout('wide');
            return;
        }
        watch(options.minWidth, (minWidth) => {
            disconnect();
            query = window.matchMedia(`(min-width: ${minWidth})`);
            query.addEventListener('change', update);
            update();
        }, { immediate: true });
    });
    onUnmounted(() => {
        mounted = false;
        disconnect();
    });
    return layout;
}
