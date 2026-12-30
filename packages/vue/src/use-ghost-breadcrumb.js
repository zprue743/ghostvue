import { computed, toValue } from 'vue';
/**
 * Styling and accessibility bindings for the breadcrumb navigation root.
 */
export function useGhostBreadcrumb(options = {}) {
    const rootProps = computed(() => ({
        class: 'ghost-breadcrumb',
        'data-part': 'root',
        'data-ghost-breadcrumb': '',
        'aria-label': toValue(options.ariaLabel) ?? 'Breadcrumb',
    }));
    return { rootProps };
}
