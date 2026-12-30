import { computed, toValue } from 'vue';
import { mergeLinkRel, } from './ghost-link';
/** Styling hooks, disabled navigation, and safe `rel` for `target="_blank"`. */
export function useGhostLink(options = {}) {
    const isDisabled = computed(() => Boolean(toValue(options.disabled)));
    const as = computed(() => toValue(options.as) ?? 'a');
    const isNativeAnchor = computed(() => as.value === 'a');
    const isComponentHost = computed(() => typeof as.value !== 'string');
    const target = computed(() => toValue(options.target));
    const href = computed(() => toValue(options.href));
    const rel = computed(() => toValue(options.rel));
    const opensInNewTab = computed(() => target.value === '_blank');
    const showExternalIndicator = computed(() => {
        if (isDisabled.value) {
            return false;
        }
        return Boolean(toValue(options.external)) || opensInNewTab.value;
    });
    const showNewTabHint = computed(() => !isDisabled.value && opensInNewTab.value);
    const rootProps = computed(() => {
        const base = {
            class: 'ghost-link',
            'data-part': 'root',
            'data-state': isDisabled.value ? 'disabled' : undefined,
        };
        const mergedRel = mergeLinkRel(target.value, rel.value);
        if (mergedRel !== undefined) {
            base.rel = mergedRel;
        }
        if (isDisabled.value) {
            return {
                ...base,
                'aria-disabled': 'true',
                tabindex: -1,
            };
        }
        if (isNativeAnchor.value && href.value) {
            base.href = href.value;
        }
        return base;
    });
    return {
        isDisabled,
        isNativeAnchor,
        isComponentHost,
        showExternalIndicator,
        showNewTabHint,
        rootProps,
    };
}
