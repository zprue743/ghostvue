import { computed, toValue } from 'vue';
import { useGhostId } from './use-ghost-id';
/**
 * Root bindings for an empty-state region. When a title is present, links the
 * root to the generated heading id.
 */
export function useGhostEmptyState(options = {}) {
    const generatedTitleId = useGhostId('ghost-empty-state-title');
    const as = computed(() => toValue(options.as) ?? 'div');
    const headingLevel = computed(() => {
        const level = toValue(options.headingLevel) ?? 3;
        return level;
    });
    const headingTag = computed(() => {
        return `h${String(headingLevel.value)}`;
    });
    const titleId = computed(() => toValue(options.titleId) ?? generatedTitleId.value);
    const rootProps = computed(() => {
        const base = {
            class: 'ghost-empty-state',
            'data-part': 'root',
            'data-ghost-empty-state': '',
        };
        // aria-labelledby names the root; generic/div has no nameable role (axe
        // aria-prohibited-attr). section becomes a region once labelled.
        const labelledRoot = toValue(options.hasTitle) && as.value === 'section';
        if (labelledRoot) {
            return {
                ...base,
                'aria-labelledby': titleId.value,
            };
        }
        return base;
    });
    return { as, headingTag, titleId, rootProps };
}
