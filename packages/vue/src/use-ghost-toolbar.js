import { computed, toValue } from 'vue';
import { getFocusableElements, isDisabledElement, } from './get-tabbable-elements';
import { useRovingFocus } from './use-roving-focus';
/** Moves focus to the current roving tab stop, or the first enabled item. */
export function focusToolbarRovingItem(root, options) {
    if (!root) {
        return;
    }
    const items = getFocusableElements(root).filter((element) => element !== root);
    const enabled = items.filter((item) => !isDisabledElement(item));
    const current = enabled.find((item) => item.tabIndex >= 0) ?? enabled[0] ?? undefined;
    current?.focus(options);
}
/**
 * Toolbar semantics, roving focus, and focus helpers for composable or SFC
 * roots. Listeners attach in `onMounted` via {@link useRovingFocus}.
 */
export function useGhostToolbar(options) {
    const orientation = computed(() => toValue(options.orientation) ?? 'horizontal');
    const rootProps = computed(() => {
        const isVertical = orientation.value === 'vertical';
        const label = toValue(options.label);
        return {
            class: 'ghost-toolbar',
            'data-part': 'root',
            'data-ghost-toolbar': '',
            'data-orientation': orientation.value,
            role: 'toolbar',
            'aria-orientation': isVertical ? 'vertical' : undefined,
            ...(label === undefined ? {} : { 'aria-label': label }),
        };
    });
    const rovingOptions = {
        orientation: () => orientation.value,
        loop: () => toValue(options.loop) ?? true,
        dir: () => toValue(options.dir),
    };
    useRovingFocus(options.element, rovingOptions);
    function focus(focusOptions) {
        focusToolbarRovingItem(toValue(options.element), focusOptions);
    }
    function blur() {
        const root = toValue(options.element);
        const active = document.activeElement;
        if (root && active instanceof HTMLElement && root.contains(active)) {
            active.blur();
        }
    }
    return { rootProps, focus, blur };
}
