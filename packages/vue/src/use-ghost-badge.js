import { computed } from 'vue';
/**
 * Styling-hook bindings for a non-interactive badge. No `data-state`: the
 * contract has no behavioral states, and inventing one would pre-empt GHO-38.
 */
export function useGhostBadge() {
    const rootProps = computed(() => ({
        class: 'ghost-badge',
        'data-part': 'root',
    }));
    return { rootProps };
}
