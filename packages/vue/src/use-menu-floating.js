import { toValue } from 'vue';
import { fitAvailableHeight } from './fit-available-height';
import { useFloatingWithMiddleware, } from './use-floating';
import { belongsToMenu } from './use-ghost-menu-collection';
/**
 * Positions one menu level and tells CSS how much room it has.
 *
 * `data-overflow` says whether the items need more room than that, so a recipe
 * can make only a long menu scroll. A scrolling surface clips the submenus
 * rendered inside it, and an ordinary menu must not.
 */
export function useMenuFloating(anchor, surface, options, level) {
    return useFloatingWithMiddleware(anchor, surface, options, fitAvailableHeight({
        property: '--ghost-menu-available-height',
        activeItem(element) {
            const active = element.ownerDocument.activeElement;
            return active instanceof HTMLElement &&
                active !== element &&
                element.contains(active) &&
                belongsToMenu(element, active)
                ? active
                : null;
        },
        onMeasure(element) {
            element.dataset['overflow'] = 'none';
        },
        onFit(element, height) {
            if (element.offsetHeight > height) {
                element.dataset['overflow'] = 'vertical';
            }
        },
        onFitted(element) {
            level().clips.value = getComputedStyle(element).overflowY !== 'visible';
        },
        onCleanup(element) {
            delete element.dataset['overflow'];
            if (!toValue(surface))
                level().clips.value = false;
        },
    }));
}
