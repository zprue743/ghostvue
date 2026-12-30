/** Direct-child accordion headers only; excludes triggers inside nested accordions. */
export const DIRECT_ACCORDION_TRIGGER_SELECTOR = ':scope > [data-part="item"] > [data-part="header"] > [data-part="trigger"]';
export function getDirectAccordionTriggers(root) {
    return Array.from(root.querySelectorAll(DIRECT_ACCORDION_TRIGGER_SELECTOR)).filter((node) => node instanceof HTMLElement);
}
export function isDirectAccordionTrigger(root, target) {
    if (!(target instanceof HTMLElement)) {
        return false;
    }
    if (target.getAttribute('data-part') !== 'trigger') {
        return false;
    }
    const header = target.closest('[data-part="header"]');
    if (!header ||
        !(header instanceof HTMLElement) ||
        header.getAttribute('data-part') !== 'header') {
        return false;
    }
    const item = header.parentElement;
    if (item?.getAttribute('data-part') !== 'item' ||
        item.parentElement !== root) {
        return false;
    }
    return true;
}
/**
 * Focuses the first trigger that takes focus. The browser decides: it ignores
 * `focus()` on a disabled or hidden trigger, and takes it on the locked open
 * trigger of non-collapsible `single` mode, which only has `aria-disabled`.
 */
function focusFirst(triggers, options) {
    return triggers.some((trigger) => {
        trigger.focus(options);
        return trigger.matches(':focus');
    });
}
export function focusFirstEnabledAccordionTrigger(root, options) {
    return focusFirst(getDirectAccordionTriggers(root), options);
}
/**
 * Optional APG header keys among direct triggers only; does not mutate tabindex.
 */
export function handleAccordionHeaderKeydown(event, root) {
    if (!isDirectAccordionTrigger(root, event.target)) {
        return;
    }
    // Alt, Control and Meta combinations are browser and system shortcuts.
    if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
    }
    const key = event.key;
    if (key !== 'ArrowDown' &&
        key !== 'ArrowUp' &&
        key !== 'Home' &&
        key !== 'End') {
        return;
    }
    event.preventDefault();
    const triggers = getDirectAccordionTriggers(root);
    if (key === 'ArrowUp' || key === 'End') {
        triggers.reverse();
    }
    if (key === 'ArrowDown' || key === 'ArrowUp') {
        // Start behind the current header and wrap around to it.
        triggers.push(...triggers.splice(0, triggers.indexOf(event.target) + 1));
    }
    focusFirst(triggers);
}
