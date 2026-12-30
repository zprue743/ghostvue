import { computed, toValue } from 'vue';
import { useGhostId } from './use-ghost-id';
/**
 * Root bindings for inline contextual feedback. Live-region `role` values apply
 * only when `announce` is `status` or `alert`; static alerts use section
 * labelling when a title is present.
 */
export function useGhostInlineAlert(options = {}) {
    const generatedTitleId = useGhostId('ghost-inline-alert-title');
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
        const announce = toValue(options.announce) ?? 'off';
        const base = {
            class: 'ghost-inline-alert',
            'data-part': 'root',
            'data-ghost-inline-alert': '',
        };
        if (announce === 'status') {
            return { ...base, role: 'status' };
        }
        if (announce === 'alert') {
            return { ...base, role: 'alert' };
        }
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
