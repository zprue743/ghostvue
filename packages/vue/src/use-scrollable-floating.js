import { shallowRef } from 'vue';
import { fitAvailableHeight } from './fit-available-height';
import { useFloatingWithMiddleware, } from './use-floating';
/**
 * Positions a popover or hover card and tells CSS how much room it has.
 *
 * `data-overflow` says whether the content needs more room than that, so a
 * recipe can make only a long surface scroll. Scrolling clips the menus and
 * lists rendered inline in it, and an ordinary surface must not.
 */
export function useScrollableFloating(anchor, surface, { property, subject, ...options }) {
    const isScrollable = shallowRef(false);
    let shownSubject;
    const floating = useFloatingWithMiddleware(anchor, surface, options, fitAvailableHeight({
        property,
        activeItem: (element) => element.querySelector(':focus'),
        onMeasure(element) {
            element.dataset['overflow'] = 'none';
            shownSubject = subject?.();
        },
        onFit(element, height) {
            // Runs again once the cap applies, so it never goes back to `none`.
            if (element.offsetHeight > height) {
                element.dataset['overflow'] = 'vertical';
            }
        },
        onFitted(element) {
            // Both heights are rounded, so one pixel between them is no overflow.
            isScrollable.value =
                element.scrollHeight - element.clientHeight > 1 &&
                    /auto|scroll/.test(getComputedStyle(element).overflowY);
        },
        onCleanup(element) {
            // Before it stops scrolling: browsers keep the position of a box that
            // no longer scrolls, and restore it when it does again.
            if (subject?.() !== shownSubject)
                element.scrollTop = 0;
            delete element.dataset['overflow'];
            isScrollable.value = false;
        },
    }));
    return { ...floating, isScrollable };
}
