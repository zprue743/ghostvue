import { isVNode, } from 'vue';
/** @internal */
export const ghostListboxContextKey = Symbol('ghost-listbox');
/** @internal */
export const ghostListboxGroupContextKey = Symbol('ghost-listbox-group');
/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el` so themed wrappers resolve to
 * their inner element).
 */
export function resolveListboxHtmlElement(target) {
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
/** Component `name` shared by the headless and themed label parts. */
export const GHOST_LISTBOX_LABEL_NAME = 'GhostListboxLabel';
function componentName(type) {
    if (typeof type !== 'object' || type === null) {
        return undefined;
    }
    if ('name' in type && typeof type.name === 'string') {
        return type.name;
    }
    if ('__name' in type && typeof type.__name === 'string') {
        return type.__name;
    }
    return undefined;
}
/**
 * Finds a `GhostListboxLabel` among a group's slot vnodes, descending through
 * elements and fragments but not into other components. Matching is by
 * component name, so the themed wrapper is recognized too.
 * @internal
 */
export function findListboxLabelInSlot(nodes) {
    const visit = (items) => {
        for (const item of items) {
            if (Array.isArray(item)) {
                const nested = visit(item);
                if (nested)
                    return nested;
                continue;
            }
            if (!isVNode(item)) {
                continue;
            }
            const name = componentName(item.type);
            if (name === GHOST_LISTBOX_LABEL_NAME) {
                const id = item.props?.['id'];
                return {
                    found: true,
                    id: typeof id === 'string' && id.length > 0 ? id : undefined,
                };
            }
            if (name === undefined && Array.isArray(item.children)) {
                const nested = visit(item.children);
                if (nested)
                    return nested;
            }
        }
        return undefined;
    };
    return ((Array.isArray(nodes) ? visit(nodes) : undefined) ?? {
        found: false,
        id: undefined,
    });
}
