import { isVNode, } from 'vue';
import { resolveTextDirection } from './text-direction';
export const ghostTreeContextKey = Symbol('ghost-tree');
export const ghostTreeItemContextKey = Symbol('ghost-tree-item');
/** Component `name` shared by the headless and themed tree parts. */
export const GHOST_TREE_GROUP_NAME = 'GhostTreeGroup';
export const GHOST_TREE_TRIGGER_NAME = 'GhostTreeTrigger';
/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el` so themed wrappers resolve to
 * their inner element).
 */
export function resolveTreeHtmlElement(target) {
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
/**
 * Resolves the effective writing direction for a tree, SSR-safe.
 *
 * Priority: explicit `dir`, then the computed CSS `direction` of `element` (or
 * of `<html>` when no element is given), then `'ltr'`.
 */
export function resolveTreeDir(explicitDir, element) {
    const target = element ??
        (typeof document === 'undefined' ? null : document.documentElement);
    return resolveTextDirection(target, explicitDir);
}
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
function readStringProp(vnode, key) {
    const value = vnode.props?.[key];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
}
/**
 * Scans the vnodes an item is about to render for its own `GhostTreeGroup`
 * and labelling `GhostTreeTrigger`.
 *
 * Why: an item's attributes (`aria-expanded`, `aria-controls`,
 * `aria-labelledby`) are serialized before its child parts run `setup()`, so
 * runtime registration alone cannot produce them in server-rendered HTML.
 * Reading the slot's vnode types gives the same answer on the server and in
 * the hydration render, while registration stays the client source of truth
 * (it also covers parts hidden inside consumer wrapper components, which this
 * shallow scan cannot see). Matching is by component name so the themed
 * wrappers in `@ghostvue/themes` are recognized too. The scan descends
 * through elements and fragments but never into component slots, so nested
 * items and their parts are not mistaken for this item's own.
 */
export function scanTreeItemSlot(nodes) {
    const result = {
        hasGroup: false,
        groupId: undefined,
        hasLabelTrigger: false,
        labelTriggerId: undefined,
    };
    const visit = (items) => {
        for (const item of items) {
            if (Array.isArray(item)) {
                visit(item);
                continue;
            }
            if (!isVNode(item)) {
                continue;
            }
            const name = componentName(item.type);
            if (name === GHOST_TREE_GROUP_NAME) {
                if (!result.hasGroup) {
                    result.hasGroup = true;
                    result.groupId = readStringProp(item, 'id');
                }
                continue;
            }
            if (name === GHOST_TREE_TRIGGER_NAME) {
                if (!result.hasLabelTrigger && item.props?.['action'] !== 'toggle') {
                    result.hasLabelTrigger = true;
                    result.labelTriggerId = readStringProp(item, 'id');
                }
                continue;
            }
            if (name === undefined && Array.isArray(item.children)) {
                visit(item.children);
            }
        }
    };
    if (nodes) {
        visit(nodes);
    }
    return result;
}
