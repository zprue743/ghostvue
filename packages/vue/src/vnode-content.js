import { Comment, Fragment, Text, isVNode, } from 'vue';
/**
 * Whether slot output renders nothing: only comments and whitespace text, such
 * as a `v-if` that is still false. An empty element counts as content. Decided
 * from the vnodes, so server and client agree.
 */
export function isEmptyChildren(children) {
    return children.every((child) => {
        if (child == null || typeof child === 'boolean')
            return true;
        if (typeof child === 'string')
            return child.trim() === '';
        if (typeof child === 'number')
            return false;
        if (Array.isArray(child))
            return isEmptyChildren(child);
        return isVNode(child) ? isEmptyVNode(child) : false;
    });
}
function isEmptyVNode(node) {
    if (node.type === Comment)
        return true;
    if (node.type === Text) {
        return typeof node.children !== 'string' || node.children.trim() === '';
    }
    if (node.type === Fragment) {
        return Array.isArray(node.children) ? isEmptyChildren(node.children) : true;
    }
    return false;
}
