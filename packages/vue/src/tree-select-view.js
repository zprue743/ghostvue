/** Reads the items once. The first item in tree order keeps a repeated value. */
export function indexTreeSelectItems(items, onRepeated) {
    const byValue = new Map();
    function read(source, parent) {
        const nodes = [];
        for (const item of source) {
            if (byValue.has(item.value)) {
                onRepeated(item.value);
                continue;
            }
            const children = [];
            const node = {
                item,
                parent,
                children,
                level: (parent?.level ?? 0) + 1,
                branch: Boolean(item.hasChildren) || Boolean(item.children?.length),
            };
            byValue.set(item.value, node);
            nodes.push(node);
            children.push(...read(item.children ?? [], node));
        }
        return nodes;
    }
    return { roots: read(items, undefined), byValue };
}
/** From the root to `node`. */
export function treeSelectPath(node) {
    const path = [];
    for (let current = node; current; current = current.parent) {
        path.unshift(current.item);
    }
    return path;
}
/** The tree without a search: branches are open as `isExpanded` says. */
export function browseTreeSelect(nodes, isExpanded) {
    return nodes.map((node) => {
        const expanded = node.branch && isExpanded(node.item.value);
        return {
            node,
            expanded,
            match: false,
            children: expanded ? browseTreeSelect(node.children, isExpanded) : [],
        };
    });
}
/**
 * The tree during a search: matches and their ancestors, with those ancestors
 * open. `toggled` holds the branches the user opened or closed in this view.
 */
export function searchTreeSelect({ roots, byValue }, matches, toggled) {
    const matching = new Set();
    const leadsToMatch = new Set();
    for (const node of byValue.values()) {
        if (!matches(node.item))
            continue;
        matching.add(node);
        for (let ancestor = node.parent; ancestor && !leadsToMatch.has(ancestor); ancestor = ancestor.parent) {
            leadsToMatch.add(ancestor);
        }
    }
    /** `reached`: shown because the user opened a match above. */
    function toRow(node, reached) {
        const match = matching.has(node);
        const choice = toggled.get(node.item.value);
        const expanded = node.branch && (choice ?? leadsToMatch.has(node));
        // A found branch that the user opens leads on to all its children.
        const showAll = choice === true && (match || reached);
        const children = expanded
            ? node.children.filter((child) => showAll || matching.has(child) || leadsToMatch.has(child))
            : [];
        return {
            node,
            expanded,
            match,
            children: children.map((child) => toRow(child, showAll)),
        };
    }
    return {
        rows: roots
            .filter((node) => matching.has(node) || leadsToMatch.has(node))
            .map((node) => toRow(node, false)),
        matchCount: matching.size,
    };
}
/** Visible rows from top to bottom. */
export function* walkTreeSelectRows(rows) {
    for (const row of rows) {
        yield row;
        yield* walkTreeSelectRows(row.children);
    }
}
