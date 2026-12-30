import { computed, nextTick, onBeforeUnmount, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { useVirtualList } from './use-virtual-list';
/** Rows in the server HTML and the first client render. */
const INITIAL_ROWS = 20;
export const treeRootKey = Symbol('ghost-tree-root');
/** An item with its place in the tree. */
export class TreeLongRow {
    item;
    order;
    parent;
    position;
    siblingCount;
    elements;
    value;
    parentValue;
    level;
    constructor(item, 
    /** Position in the whole tree, closed branches included. */
    order, parent, 
    /** Position among its siblings, from 1. */
    position, siblingCount, elements) {
        this.item = item;
        this.order = order;
        this.parent = parent;
        this.position = position;
        this.siblingCount = siblingCount;
        this.elements = elements;
        this.value = item.value;
        this.parentValue = parent?.value;
        this.level = (parent?.level ?? 0) + 1;
    }
    getElement() {
        return this.elements.get(this.value) ?? null;
    }
    isDisabled() {
        return this.item.disabled === true;
    }
    isExpandable() {
        return Boolean(this.item.hasChildren) || Boolean(this.item.children?.length);
    }
    getTextValue() {
        return this.item.label;
    }
}
/** Reads the items once. The first item in tree order keeps a repeated value. */
function indexItems(items, elements, onRepeated) {
    const index = new Map();
    const read = (siblings, parent) => {
        siblings.forEach((item, at) => {
            if (index.has(item.value)) {
                onRepeated(item.value);
                return;
            }
            const row = new TreeLongRow(item, index.size, parent, at + 1, siblings.length, elements);
            index.set(item.value, row);
            if (item.children)
                read(item.children, row);
        });
    };
    read(items, undefined);
    return index;
}
/** The rows above `row`, closest first. */
function* ancestorsOf(row) {
    for (let above = row?.parent; above; above = above.parent)
        yield above;
}
/**
 * Connects the items of a {@link GhostTreeVirtualItems} to its tree. The root
 * keeps every rule about keys, focus and the Tab stop. This adds what depends
 * on rows that are not mounted.
 */
export function useTreeLongList(tree, props) {
    const { nodes, registeredValues, focusedValue } = tree;
    const elements = new Map();
    let repeated;
    const index = computed(() => {
        repeated = undefined;
        return indexItems(props.items, elements, (value) => {
            repeated ??= value;
        });
    });
    /** Items in open branches. */
    const visible = computed(() => {
        const open = new Set([undefined]);
        const values = [];
        for (const row of index.value.values()) {
            if (!open.has(row.parentValue))
                continue;
            values.push(row.value);
            if (tree.isExpanded(row.value))
                open.add(row.value);
        }
        return values;
    });
    function fillRegistry() {
        for (const [value, row] of index.value) {
            nodes.set(value, row);
            registeredValues.set(row, value);
        }
        tree.registryVersion.value += 1;
    }
    function clearRegistry(previous) {
        for (const [value, row] of previous) {
            if (nodes.get(value) === row)
                nodes.delete(value);
            registeredValues.delete(row);
        }
    }
    // The items on screen, which `index` can be one render ahead of.
    let shown = index.value;
    fillRegistry();
    // Before the render, while the rows that are about to go are still there.
    watch(index, (next, previous) => {
        const focused = focusedValue.value;
        const removed = focused !== undefined && !next.has(focused)
            ? previous.get(focused)
            : undefined;
        const hadFocus = removed !== undefined && tree.holdsDomFocus(removed.getElement());
        clearRegistry(previous);
        fillRegistry();
        if (removed) {
            const target = findSuccessor(removed, previous);
            focusedValue.value = target;
            if (hadFocus)
                focusAfterRemoval(target);
        }
        else if (previous.size === 0 &&
            tree.element.value !== null &&
            document.activeElement === tree.element.value) {
            // The empty tree held the focus until there was an item to take it.
            const [first] = tree.getNavigableValues();
            if (first !== undefined)
                tree.focusNode(first, { preventScroll: true });
        }
        // An item can also move into a closed branch.
        tree.recoverFromCollapse();
    });
    function findSuccessor(removed, previous) {
        const candidates = tree.getNavigableValues();
        const eligible = new Set(candidates);
        const above = [...ancestorsOf(removed)].map((row) => row.value);
        // Its branch closed in the same update: as after any other collapse.
        if (above.some((value) => nodes.has(value) && !tree.isExpanded(value))) {
            const ancestor = above.find((value) => eligible.has(value));
            if (ancestor !== undefined)
                return ancestor;
        }
        let before;
        for (const row of previous.values()) {
            if (!eligible.has(row.value))
                continue;
            if (row.order > removed.order)
                return row.value;
            before = row.value;
        }
        return before ?? candidates[0];
    }
    function focusAfterRemoval(target) {
        if (target !== undefined) {
            focus(target, { preventScroll: true });
            return;
        }
        // Without items, the tree is the Tab stop from the next render on.
        void nextTick(() => {
            if (document.activeElement === document.body) {
                tree.element.value?.focus({ preventScroll: true });
            }
        });
    }
    const virtual = useVirtualList({
        keys: () => visible.value,
        enabled: () => true,
        overscan: () => props.overscan,
        active: () => tree.tabStopValue.value,
        initialCount: INITIAL_ROWS,
        // A row whose branch closed around it leaves its place to the branch.
        getStandIn(value) {
            for (const { value: above } of ancestorsOf(shown.get(value))) {
                if (virtual.indexOf(above) >= 0) {
                    return tree.isExpanded(above) ? undefined : above;
                }
            }
            return undefined;
        },
        onUnscrollable() {
            if (process.env.NODE_ENV !== 'production') {
                logGhostCode('GHOST280', { count: String(visible.value.length) });
            }
        },
    });
    watch(index, (next) => {
        shown = next;
    }, { flush: 'post' });
    let request;
    /** Scrolls everything around the row, the page too. */
    function scrollAround(element) {
        // jsdom has no such method.
        if (typeof element?.scrollIntoView === 'function') {
            element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
    }
    function focusRow(element, { value, options, shows }) {
        element.focus({ ...options, preventScroll: true });
        if (!shows)
            return;
        virtual.reveal(value);
        scrollAround(element);
    }
    function focus(value, options) {
        const from = document.activeElement;
        const next = {
            value,
            options,
            from,
            shows: options?.preventScroll !== true ||
                [...elements].some(([key, element]) => key !== value && element.contains(from) && virtual.isInView(key)),
        };
        const element = elements.get(value);
        if (element) {
            focusRow(element, next);
            return;
        }
        // The Tab stop is always mounted, so the next render brings the row.
        request = next;
        void nextTick(() => {
            request = undefined;
        });
    }
    function rowMounted(value, element) {
        elements.set(value, element);
        virtual.setElement(value, element);
        if (request?.value !== value)
            return;
        const active = document.activeElement;
        // The application may have focused something else in the same update.
        if (active === request.from || active === document.body) {
            // The old row is still there, so focus never falls to the page.
            focusRow(element, request);
        }
        request = undefined;
    }
    let isUnmounting = false;
    function rowRemoved(value, element) {
        elements.delete(value);
        virtual.setElement(value, null);
        if (isUnmounting || !tree.holdsDomFocus(element))
            return;
        // A row with focus that is not the Tab stop, such as one disabled since.
        void nextTick(() => {
            const stop = tree.tabStopValue.value;
            if (stop !== undefined && document.activeElement === document.body) {
                tree.focusNode(stop, { preventScroll: true });
            }
        });
    }
    const list = {
        focus,
        neighborsOf(value, candidates) {
            const reference = index.value.get(value);
            let previous;
            for (const candidate of candidates) {
                const row = index.value.get(candidate);
                if (!reference || !row)
                    continue;
                if (row.order < reference.order)
                    previous = candidate;
                else if (![row, ...ancestorsOf(row)].includes(reference)) {
                    return { next: candidate, previous };
                }
            }
            return { next: undefined, previous };
        },
        isEmpty: () => index.value.size === 0,
    };
    tree.longList.value = list;
    onBeforeUnmount(() => {
        isUnmounting = true;
        clearRegistry(index.value);
        tree.registryVersion.value += 1;
        if (tree.longList.value === list)
            tree.longList.value = undefined;
    });
    if (process.env.NODE_ENV !== 'production') {
        watch(index, () => {
            if (repeated !== undefined)
                logGhostCode('GHOST281', { value: repeated });
        }, { immediate: true, flush: 'post' });
        let hasWarned = false;
        watch(tree.registryVersion, () => {
            if (hasWarned || tree.longList.value !== list)
                return;
            if (nodes.size > index.value.size) {
                hasWarned = true;
                logGhostCode('GHOST282');
            }
        }, { immediate: true, flush: 'post' });
    }
    return {
        virtual,
        getRow: (value) => index.value.get(value),
        scrollToItem(value) {
            const isVisible = virtual.indexOf(value) >= 0;
            if (isVisible) {
                virtual.reveal(value);
                // The page scrolls a tree that does not, once its rows are mounted.
                void nextTick(() => {
                    if (virtual.mountsAll.value)
                        scrollAround(elements.get(value));
                });
            }
            return isVisible;
        },
        rowMounted,
        rowRemoved,
    };
}
