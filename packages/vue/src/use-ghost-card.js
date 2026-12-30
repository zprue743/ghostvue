import { computed, toValue } from 'vue';
/**
 * Root bindings for a card surface. Layout and elevation stay consumer-owned.
 */
export function useGhostCard(options = {}) {
    const as = computed(() => toValue(options.as) ?? 'article');
    const isActionRoot = computed(() => as.value === 'a' || as.value === 'button');
    const rootProps = computed(() => ({
        class: 'ghost-card',
        'data-part': 'root',
        'data-ghost-card': '',
    }));
    return { as, rootProps, isActionRoot };
}
