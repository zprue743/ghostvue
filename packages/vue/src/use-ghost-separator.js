import { computed, toValue } from 'vue';
/**
 * Role / `aria-orientation` matrix and `data-part` / `data-orientation` hooks.
 * Native horizontal `hr` already implies separator, so those attributes stay unset.
 */
export function useGhostSeparator(options = {}) {
    const orientation = computed(() => toValue(options.orientation) ?? 'horizontal');
    const decorative = computed(() => Boolean(toValue(options.decorative)));
    const as = computed(() => {
        const explicit = toValue(options.as);
        if (explicit)
            return explicit;
        // Vertical has no native thematic-break element; `hr` stays horizontal-only.
        return orientation.value === 'vertical' ? 'div' : 'hr';
    });
    const rootProps = computed(() => {
        const isDecorative = decorative.value;
        const isVertical = orientation.value === 'vertical';
        const isNativeHorizontalHr = as.value === 'hr' && !isVertical;
        return {
            class: 'ghost-separator',
            'data-part': 'root',
            'data-orientation': orientation.value,
            // Decorative drops semantics. Native horizontal `hr` already is separator.
            role: isDecorative
                ? 'none'
                : isNativeHorizontalHr
                    ? undefined
                    : 'separator',
            // ARIA default for separator is horizontal; only vertical needs the attribute.
            'aria-orientation': isDecorative || !isVertical ? undefined : 'vertical',
        };
    });
    return { as, decorative, orientation, rootProps };
}
