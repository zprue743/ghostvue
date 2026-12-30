import { logGhostCode } from './dev-codes';
/** Content that never contributes to a name, even when it holds text. */
const NAMELESS_CONTENT = '[aria-hidden="true"], [hidden], style, script, desc';
const NAME_ATTRIBUTES = ['aria-label', 'aria-labelledby', 'title'];
const MAX_MARKUP_LENGTH = 200;
function hasNameAttribute(element) {
    return (NAME_ATTRIBUTES.some((name) => element.getAttribute(name)?.trim()) ||
        // `alt` names an image only; a button or an inline SVG ignores it.
        (element.localName === 'img' &&
            Boolean(element.getAttribute('alt')?.trim())));
}
function hasNamedContent(root) {
    return Array.from(root.childNodes).some((node) => {
        if (node.nodeType === Node.TEXT_NODE)
            return Boolean(node.nodeValue?.trim());
        if (node.nodeType !== Node.ELEMENT_NODE)
            return false;
        const element = node;
        if (element.matches(NAMELESS_CONTENT))
            return false;
        return (hasNameAttribute(element) ||
            hasNamedContent(element) ||
            // Icon custom elements can carry their text in an open shadow root.
            (element.shadowRoot !== null && hasNamedContent(element.shadowRoot)));
    });
}
/**
 * Logs GHOST161 when a rendered button has nothing to name it. This is a
 * presence check, not the full accessible name computation: it does not follow
 * `aria-labelledby` references or read styles, so a wrong guess stays silent
 * instead of warning about a button that has a name. Callers must wrap it in
 * `process.env.NODE_ENV !== 'production'` like `logGhostCode`.
 */
export function warnUnnamedButton(button) {
    if (hasNameAttribute(button) ||
        hasNamedContent(button) ||
        Array.from(button.labels).some(hasNamedContent) ||
        // Assistive technology never reaches a hidden button.
        button.closest('[aria-hidden="true"]')) {
        return;
    }
    const markup = button.outerHTML;
    logGhostCode('GHOST161', {
        // The markup is what tells one icon button from another in the console.
        markup: markup.length > MAX_MARKUP_LENGTH
            ? `${markup.slice(0, MAX_MARKUP_LENGTH)}…`
            : markup,
    });
}
