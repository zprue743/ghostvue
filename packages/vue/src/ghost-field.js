import { Comment, Text, } from 'vue';
export const ghostFieldContextKey = Symbol('ghost-field');
/** Resolve the mounted HTMLElement for template refs on field parts. */
export function resolveFieldHtmlElement(target) {
    if (typeof HTMLElement === 'undefined') {
        return null;
    }
    if (target instanceof HTMLElement) {
        return target;
    }
    if (typeof target === 'object' && target !== null) {
        if ('element' in target && target.element instanceof HTMLElement) {
            return target.element;
        }
        if ('$el' in target && target.$el instanceof HTMLElement) {
            return target.$el;
        }
    }
    return null;
}
/** Whether a default slot renders visible text or element content. */
export function vnodeListHasContent(nodes) {
    return nodes.some((node) => {
        if (node.type === Comment) {
            return false;
        }
        if (node.type === Text) {
            return (typeof node.children === 'string' && node.children.trim().length > 0);
        }
        if (Array.isArray(node.children)) {
            return vnodeListHasContent(node.children);
        }
        return Boolean(node.type);
    });
}
