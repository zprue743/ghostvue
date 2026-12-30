import { computed, nextTick, onMounted, onScopeDispose, shallowRef, toValue, watch, } from 'vue';
import {} from './ghost-tree';
import { isImeComposing } from './is-ime-composing';
import { sortByDocumentOrder } from './sort-by-document-order';
import { useTextDirection } from './text-direction';
import { trackReactiveReads } from './track-reactive-reads';
import { findTypeaheadMatch } from './typeahead-match';
import { useControllableState } from './use-controllable-state';
/** APG typeahead window; matches Select and menu collections. */
const TYPEAHEAD_MS = 500;
const HIDDEN_ANCESTOR_SELECTOR = '[hidden],[inert],[aria-hidden="true"]';
/**
 * Headless APG Tree View state: controlled/uncontrolled selection and
 * expansion, a `Map` registry of mounted items, a single roving tab stop over
 * visible enabled items, hierarchical keyboard navigation, typeahead, and
 * focus recovery.
 *
 * Focus, selection, and expansion are independent: navigation only moves
 * `focusedValue`, and selection/expansion only change through `select`,
 * `setExpanded`, and `expandAllSiblings`. DOM listeners belong to the caller
 * (`GhostTree` attaches `handleKeydown` / `handleFocusIn` after mount), so
 * setup never touches `window` or `document` and stays SSR-safe.
 */
export function useGhostTree(options = {}) {
    return useTreeRoot(options);
}
/** {@link useGhostTree} and what {@link GhostTree} gives a long list. */
export function useTreeRoot(options) {
    const selectionMode = computed(() => toValue(options.selectionMode) ?? 'single');
    const disabled = computed(() => toValue(options.disabled) === true);
    // `allowControlledUndefined` lets a `v-model` parent clear single selection
    // (`undefined`) without dropping back to stale uncontrolled state.
    const selection = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: () => toValue(options.defaultValue),
        onChange: (next) => {
            options.onValueChange?.(next);
        },
        allowControlledUndefined: true,
    });
    const expandedState = useControllableState({
        prop: () => toValue(options.expanded),
        // Copy so internal writes never alias the consumer's default array.
        defaultValue: () => [...(toValue(options.defaultExpanded) ?? [])],
        onChange: (next) => {
            options.onExpandedChange?.(next);
        },
    });
    const modelValue = computed(() => selection.value);
    const expanded = computed(() => expandedState.value);
    const expandedSet = computed(() => new Set(expanded.value));
    /** Selected values normalized to the active mode (never mutated). */
    const selectedValues = computed(() => {
        const value = selection.value;
        if (selectionMode.value === 'multiple') {
            if (Array.isArray(value)) {
                return value;
            }
            return typeof value === 'string' ? [value] : [];
        }
        if (typeof value === 'string') {
            return [value];
        }
        return [];
    });
    const selectedSet = computed(() => new Set(selectedValues.value));
    // Registry: a plain Map plus a version counter so registering N items is
    // O(N) without cloning reactive arrays on every mount. Computeds that read
    // the registry depend on `registryVersion`.
    const nodes = new Map();
    // The value each record registered under, in registration order. An item that
    // changes its value registers the same record again and keeps its place here.
    const registeredValues = new Map();
    const registryVersion = shallowRef(0);
    // Fills the registry from its items, because most of them are not mounted.
    const longList = shallowRef();
    const focusedValue = shallowRef(undefined);
    // Tab stop candidates the application hides in place (`v-show`, `inert`, a
    // filter class): every one that comes before the current stop. Read from the
    // DOM after mount, so the server and hydration renders still agree.
    const hiddenValues = shallowRef(new Set());
    const mounted = shallowRef(false);
    onMounted(() => {
        mounted.value = true;
    });
    const { dir, read: readDirection } = useTextDirection(options.rootElement, options.dir);
    function isSelected(value) {
        return selectedSet.value.has(value);
    }
    function isExpanded(value) {
        return expandedSet.value.has(value);
    }
    function isDisabled(value) {
        if (disabled.value) {
            return true;
        }
        return nodes.get(value)?.isDisabled() === true;
    }
    function isDescendantOf(value, ancestor) {
        let parent = nodes.get(value)?.parentValue;
        while (parent !== undefined) {
            if (parent === ancestor) {
                return true;
            }
            parent = nodes.get(parent)?.parentValue;
        }
        return false;
    }
    /**
     * Logical visibility: every ancestor item is expanded. Used for tab stops
     * (deterministic during SSR) and so descendants leave navigation the moment
     * a branch collapses, even while a themed close transition still shows them.
     */
    function isLogicallyVisible(value) {
        let parent = nodes.get(value)?.parentValue;
        while (parent !== undefined) {
            if (!isExpanded(parent)) {
                return false;
            }
            parent = nodes.get(parent)?.parentValue;
        }
        return true;
    }
    function isEligible(value) {
        return nodes.has(value) && !isDisabled(value) && isLogicallyVisible(value);
    }
    /** With `root`, attributes on it or outside it (a modal's `inert`) are ignored. */
    function isDomVisible(record, root) {
        const element = record.getElement();
        if (!element?.isConnected) {
            return false;
        }
        const hider = element.closest(HIDDEN_ANCESTOR_SELECTOR);
        if (hider && !(root && hider.contains(root))) {
            return false;
        }
        // `checkVisibility` covers `display: none` ancestors and `visibility` in
        // browsers; jsdom lacks it, where the attribute check above is the whole
        // contract.
        if (typeof element.checkVisibility === 'function') {
            return element.checkVisibility({ visibilityProperty: true });
        }
        return true;
    }
    /** Values of the records that `test` accepts, in rendered document order. */
    function valuesInOrder(test) {
        const records = [...nodes.values()].filter(test);
        return (longList.value
            ? records
            : sortByDocumentOrder(records, (record) => record.getElement())).map((record) => record.value);
    }
    /** Visible enabled values in rendered document order (navigation only). */
    function getNavigableValues() {
        return valuesInOrder((record) => isEligible(record.value) &&
            (longList.value !== undefined || isDomVisible(record)));
    }
    /**
     * Items that may hold the roving tab stop, best first: the focused item, the
     * selected ones, then the rest. Uses registration order and logical
     * visibility only, so the server and the hydration render agree: setup (and
     * therefore registration) runs in document order in both.
     *
     * Lazy, because the stop is read again for every item that mounts: a caller
     * that takes the first candidate must not check all the others.
     */
    function* tabStopCandidates() {
        const focused = focusedValue.value;
        if (focused !== undefined && isEligible(focused)) {
            yield focused;
        }
        let hasSelected = false;
        if (selectedValues.value.some((value) => nodes.has(value))) {
            for (const value of registeredValues.values()) {
                if (selectedSet.value.has(value) && isEligible(value)) {
                    hasSelected = true;
                    yield value;
                }
            }
        }
        // Before mount a selected item may simply not have rendered yet (items
        // render one by one during SSR). Withhold the stop rather than giving it
        // to an earlier item that the selected one would later contradict.
        if (!mounted.value &&
            !hasSelected &&
            selectedValues.value.some((value) => !nodes.has(value))) {
            return;
        }
        for (const value of registeredValues.values()) {
            if (isEligible(value)) {
                yield value;
            }
        }
    }
    const tabStopValue = computed(() => {
        trackReactiveReads(registryVersion);
        let first;
        for (const value of tabStopCandidates()) {
            if (!hiddenValues.value.has(value)) {
                return value;
            }
            first ??= value;
        }
        // With every item hidden, the tree itself is (a closed panel): keep the
        // stop it needs when it is shown again.
        return first;
    });
    function getElement(value) {
        if (value === undefined) {
            return null;
        }
        return nodes.get(value)?.getElement() ?? null;
    }
    function focusNode(value, focusOptions) {
        const record = nodes.get(value);
        if (!record ||
            !isEligible(value) ||
            (record.getElement() && !isDomVisible(record))) {
            return false;
        }
        focusedValue.value = value;
        focusElement(value, focusOptions);
        return true;
    }
    function focusElement(value, focusOptions) {
        if (longList.value) {
            longList.value.focus(value, focusOptions);
        }
        else {
            getElement(value)?.focus(focusOptions);
        }
    }
    function select(value) {
        if (isDisabled(value)) {
            return;
        }
        if (selectionMode.value === 'multiple') {
            const current = selectedValues.value;
            const wasSelected = current.includes(value);
            // New arrays only: the consumer's `modelValue` is never mutated.
            selection.value = wasSelected
                ? current.filter((entry) => entry !== value)
                : [...current, value];
            options.onSelect?.({ value, selected: !wasSelected });
            return;
        }
        if (isSelected(value)) {
            if (toValue(options.allowDeselect) !== true) {
                return;
            }
            selection.value = undefined;
            options.onSelect?.({ value, selected: false });
            return;
        }
        selection.value = value;
        options.onSelect?.({ value, selected: true });
    }
    function setExpanded(value, open) {
        if (isDisabled(value) || isExpanded(value) === open) {
            return;
        }
        const current = expanded.value;
        expandedState.value = open
            ? [...current, value]
            : current.filter((entry) => entry !== value);
        options.onToggle?.({ value, expanded: open });
    }
    function toggleExpanded(value) {
        setExpanded(value, !isExpanded(value));
    }
    /** APG `*`: expand every closed enabled sibling branch in one update. */
    function expandAllSiblings(value) {
        const record = nodes.get(value);
        if (!record || disabled.value) {
            return;
        }
        const siblings = valuesInOrder((candidate) => candidate.parentValue === record.parentValue &&
            candidate.isExpandable() &&
            !isDisabled(candidate.value) &&
            !isExpanded(candidate.value));
        if (siblings.length === 0) {
            return;
        }
        expandedState.value = [...expanded.value, ...siblings];
        for (const sibling of siblings) {
            options.onToggle?.({ value: sibling, expanded: true });
        }
    }
    function closestEligibleAncestor(value) {
        let parent = nodes.get(value)?.parentValue;
        while (parent !== undefined) {
            if (isEligible(parent)) {
                return parent;
            }
            parent = nodes.get(parent)?.parentValue;
        }
        return undefined;
    }
    /** Nearest navigable values after / before `reference` in document order. */
    function neighborsOf(reference, candidates) {
        return (longList.value?.neighborsOf(reference, candidates) ??
            mountedNeighborsOf(getElement(reference), candidates));
    }
    function mountedNeighborsOf(reference, candidates) {
        if (!reference?.isConnected) {
            return { next: undefined, previous: undefined };
        }
        let next;
        let previous;
        for (const value of candidates) {
            const element = getElement(value);
            if (!element || element === reference) {
                continue;
            }
            const position = reference.compareDocumentPosition(element);
            if (position & Node.DOCUMENT_POSITION_CONTAINED_BY) {
                continue;
            }
            if (position & Node.DOCUMENT_POSITION_FOLLOWING) {
                next ??= value;
            }
            else if (position & Node.DOCUMENT_POSITION_PRECEDING) {
                previous = value;
            }
        }
        return { next, previous };
    }
    // Recovery waits for `nextTick`, when a removed subtree has left the
    // document and a moved one is back. Several items can unmount in one flush (a
    // parent and its children), so these survive until then.
    let recoveryPending = false;
    let restoreDomFocus = false;
    // The focused value before the first removal. The same value registering
    // again in this flush is the same item in a new place.
    let removedFocus;
    function scheduleRecovery(withDomFocus) {
        restoreDomFocus ||= withDomFocus;
        if (recoveryPending) {
            return;
        }
        recoveryPending = true;
        void nextTick(() => {
            const element = getElement(focusedValue.value);
            // The application may have focused something else in the same update.
            if (restoreDomFocus &&
                element?.isConnected &&
                document.activeElement === document.body) {
                element.focus({ preventScroll: true });
            }
            recoveryPending = false;
            restoreDomFocus = false;
            removedFocus = undefined;
        });
    }
    function holdsDomFocus(element) {
        if (!element || typeof document === 'undefined') {
            return false;
        }
        const active = document.activeElement;
        return active !== null && element.contains(active);
    }
    /**
     * An ancestor of the focused item collapsed: move the stop (and real focus,
     * if it was there) to the closest visible enabled ancestor, else the next,
     * else the previous visible enabled item. Runs before the DOM hides the
     * subtree, so focus never strands on a `hidden` node or falls to `<body>`.
     */
    function recoverFromCollapse() {
        const value = focusedValue.value;
        if (value === undefined || !nodes.has(value) || isLogicallyVisible(value)) {
            return;
        }
        let target = closestEligibleAncestor(value);
        if (target === undefined) {
            const { next, previous } = neighborsOf(value, getNavigableValues());
            target = next ?? previous;
        }
        const hadFocus = holdsDomFocus(getElement(value));
        focusedValue.value = target;
        if (hadFocus && target !== undefined) {
            focusElement(target, { preventScroll: true });
        }
    }
    watch(expanded, (next, previous) => {
        // A newly expanded value without an item may be the new value of a branch
        // whose props have not updated yet. Collapsing it here would pull focus out
        // of its children, so that case waits for the watcher below.
        if (next.every((value) => nodes.has(value) || previous.includes(value))) {
            recoverFromCollapse();
        }
    });
    // After every item has its new value: also covers a branch whose new value
    // is not expanded.
    watch([expanded, registryVersion], recoverFromCollapse, { flush: 'post' });
    // Whether DOM focus was last seen on the focused item. Chromium drops focus
    // from a hidden element before an observer runs, so `activeElement` is too
    // late to tell that from a user who had already left the tree.
    let ownsDomFocus = false;
    let leaving = false;
    function isHidden(value) {
        const record = value === undefined ? undefined : nodes.get(value);
        return (
        // The application cannot hide a row of a long list in place.
        !longList.value &&
            record !== undefined &&
            !isDomVisible(record, toValue(options.rootElement)));
    }
    /** Vue moves a row by removing and inserting it, which drops its focus. */
    function restoreMovedFocus(records) {
        const element = getElement(focusedValue.value);
        if (ownsDomFocus &&
            element?.isConnected &&
            document.activeElement === document.body &&
            records.some(({ removedNodes }) => [...removedNodes].some((node) => node.contains(element)))) {
            element.focus({ preventScroll: true });
        }
    }
    function createBlurHandler(observer) {
        return () => {
            const value = focusedValue.value;
            // A window that loses focus keeps its active element.
            if (isHidden(value) || holdsDomFocus(getElement(value))) {
                ownsDomFocus = true;
                return;
            }
            leaving = true;
            // Chromium reports a moved row like a user who leaves. Only a move has
            // changed the tree by the time this runs: a listener that reacts to the
            // user's blur updates the tree in a later microtask.
            queueMicrotask(() => {
                const records = observer.takeRecords();
                restoreMovedFocus(records);
                if (leaving) {
                    ownsDomFocus = false;
                }
                if (records.length > 0) {
                    syncHidden();
                }
            });
        };
    }
    /**
     * Keeps the tab stop on a visible item; focus leaves one that is hidden.
     * Runs for each change in the tree and each frame of a branch's height
     * transition, so it reads all items only when the answer can differ.
     */
    function syncHidden() {
        if (isHidden(tabStopValue.value) ||
            ![...hiddenValues.value].every(isHidden)) {
            const hidden = new Set();
            for (const value of tabStopCandidates()) {
                if (!isHidden(value)) {
                    break;
                }
                hidden.add(value);
            }
            hiddenValues.value = hidden;
        }
        const element = getElement(focusedValue.value);
        if (ownsDomFocus && isHidden(focusedValue.value)) {
            ownsDomFocus = false;
            const { next, previous } = neighborsOf(focusedValue.value ?? '', getNavigableValues());
            const target = next ?? previous;
            // The application may have hidden the item and focused something else.
            if (target !== undefined &&
                (holdsDomFocus(element) || document.activeElement === document.body)) {
                focusNode(target, { preventScroll: true });
            }
        }
    }
    // A new selection or item can move the stop to a row not checked yet.
    watch(tabStopValue, syncHidden, { flush: 'post' });
    watch(() => toValue(options.rootElement), (root, _previous, onCleanup) => {
        if (!root) {
            return;
        }
        syncHidden();
        const observer = new MutationObserver((records) => {
            restoreMovedFocus(records);
            syncHidden();
        });
        const handleBlur = createBlurHandler(observer);
        // `blur` in the capture phase comes before every listener in the tree.
        root.addEventListener('blur', handleBlur, true);
        observer.observe(root, {
            attributeFilter: ['hidden', 'inert', 'aria-hidden', 'style', 'class'],
            childList: true,
            subtree: true,
        });
        // Also sees a stylesheet hide a row, and a hidden tree come back.
        const resizeObserver = typeof ResizeObserver === 'function'
            ? new ResizeObserver(syncHidden)
            : undefined;
        resizeObserver?.observe(root);
        onCleanup(() => {
            root.removeEventListener('blur', handleBlur, true);
            observer.disconnect();
            resizeObserver?.disconnect();
        });
    }, { flush: 'post' });
    /** The focused item (or an ancestor of it) is unmounting. */
    function recoverFromRemoval(record) {
        const removed = record.value;
        const element = record.getElement();
        const remaining = getNavigableValues().filter((value) => value !== removed && !isDescendantOf(value, removed));
        const { next, previous } = neighborsOf(removed, remaining);
        const ancestor = closestEligibleAncestor(removed);
        // Removed by a collapse that is still waiting for recovery: the branch
        // takes focus, as it does when the children stay rendered.
        const collapsed = isLogicallyVisible(removed) ? undefined : ancestor;
        const target = collapsed ?? next ?? previous ?? ancestor ?? remaining[0];
        // Unmounting never commits state: only the focus pointer moves.
        removedFocus ??= focusedValue.value;
        focusedValue.value = target;
        scheduleRecovery(holdsDomFocus(element));
    }
    function registerNode(record) {
        const { value } = record;
        const previous = registeredValues.get(record);
        // The same item under a new value: focus follows it. Another item may have
        // taken the old value in this update, and then keeps it.
        if (previous !== undefined &&
            previous !== value &&
            nodes.get(previous) === record) {
            nodes.delete(previous);
            if (focusedValue.value === previous) {
                focusedValue.value = value;
            }
        }
        registeredValues.set(record, value);
        nodes.set(value, record);
        if (value === removedFocus) {
            focusedValue.value = value;
        }
        registryVersion.value++;
        return () => {
            if (registeredValues.get(record) !== value) {
                return;
            }
            registeredValues.delete(record);
            const focused = focusedValue.value;
            if (nodes.get(value) !== record) {
                // The item has already mounted in its new place.
                if (focused === value && holdsDomFocus(record.getElement())) {
                    scheduleRecovery(true);
                }
                return;
            }
            if (focused !== undefined &&
                (focused === value || isDescendantOf(focused, value))) {
                recoverFromRemoval(record);
            }
            nodes.delete(value);
            registryVersion.value++;
        };
    }
    function itemValueFromTarget(target) {
        if (typeof Element === 'undefined' || !(target instanceof Element)) {
            return undefined;
        }
        const item = target.closest('[role="treeitem"]');
        const value = item?.getAttribute('data-ghost-tree-value');
        if (value === null || value === undefined) {
            return undefined;
        }
        return nodes.get(value)?.getElement() === item ? value : undefined;
    }
    function handleFocusIn(event) {
        const value = itemValueFromTarget(event.target);
        if (value !== undefined && isEligible(value)) {
            focusedValue.value = value;
            ownsDomFocus = true;
            leaving = false;
            removedFocus = undefined;
        }
    }
    let typeaheadQuery = '';
    let typeaheadTimer;
    function clearTypeahead() {
        typeaheadQuery = '';
        if (typeaheadTimer !== undefined) {
            clearTimeout(typeaheadTimer);
            typeaheadTimer = undefined;
        }
    }
    onScopeDispose(clearTypeahead);
    function runTypeahead(current, key) {
        typeaheadQuery += key;
        if (typeaheadTimer !== undefined) {
            clearTimeout(typeaheadTimer);
        }
        typeaheadTimer = setTimeout(clearTypeahead, TYPEAHEAD_MS);
        const navigable = getNavigableValues();
        const match = findTypeaheadMatch(navigable, typeaheadQuery, navigable.includes(current) ? current : undefined, (value) => nodes.get(value)?.getTextValue() ?? '');
        if (match === undefined) {
            return false;
        }
        focusNode(match);
        return true;
    }
    /** Next/previous navigable value relative to `current` (which may be disabled). */
    function stepFrom(current, navigable, delta) {
        const loop = toValue(options.loop) === true;
        const index = navigable.indexOf(current);
        if (index >= 0) {
            const nextIndex = index + delta;
            if (nextIndex >= 0 && nextIndex < navigable.length) {
                return navigable[nextIndex];
            }
            if (!loop || navigable.length < 2) {
                return undefined;
            }
            return delta > 0 ? navigable[0] : navigable[navigable.length - 1];
        }
        const { next, previous } = neighborsOf(current, navigable);
        return delta > 0 ? next : previous;
    }
    function handleKeydown(event) {
        // Modifier chords belong to the browser/OS/AT (GHO-168) and IME keys to
        // the input method (GHO-167): neither moves focus nor prevents default.
        if (event.defaultPrevented ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            isImeComposing(event) ||
            disabled.value ||
            isEditableTarget(event.target)) {
            return;
        }
        const current = itemValueFromTarget(event.target);
        if (current === undefined) {
            return;
        }
        const resolvedDir = readDirection();
        const expandKey = resolvedDir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
        const collapseKey = resolvedDir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
        const record = nodes.get(current);
        const expandable = record?.isExpandable() === true;
        const currentDisabled = isDisabled(current);
        const moveTo = (target) => {
            if (target !== undefined && target !== current && focusNode(target)) {
                event.preventDefault();
            }
        };
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp': {
                moveTo(stepFrom(current, getNavigableValues(), event.key === 'ArrowDown' ? 1 : -1));
                return;
            }
            case expandKey: {
                if (!expandable || currentDisabled) {
                    return;
                }
                if (!isExpanded(current)) {
                    // Only propose expansion: a rejected controlled update must never
                    // move focus into children that stay hidden.
                    event.preventDefault();
                    setExpanded(current, true);
                    return;
                }
                moveTo(getNavigableValues().find((value) => isDescendantOf(value, current)));
                return;
            }
            case collapseKey: {
                if (expandable && !currentDisabled && isExpanded(current)) {
                    event.preventDefault();
                    setExpanded(current, false);
                    return;
                }
                moveTo(closestEligibleAncestor(current));
                return;
            }
            case 'Home':
            case 'End': {
                const navigable = getNavigableValues();
                moveTo(event.key === 'Home' ? navigable[0] : navigable[navigable.length - 1]);
                return;
            }
            case 'Enter': {
                event.preventDefault();
                select(current);
                return;
            }
            default:
                break;
        }
        if (event.key.length !== 1) {
            return;
        }
        if (typeaheadQuery.length === 0) {
            if (event.key === ' ') {
                event.preventDefault();
                select(current);
                return;
            }
            if (event.key === '*') {
                event.preventDefault();
                expandAllSiblings(current);
                return;
            }
        }
        // Space inside an active query is part of the label ("New file").
        if (runTypeahead(current, event.key) || event.key === ' ') {
            event.preventDefault();
        }
    }
    return {
        modelValue,
        expanded,
        focusedValue,
        tabStopValue,
        dir,
        disabled,
        isSelected,
        isExpanded,
        isDisabled,
        select,
        setExpanded,
        toggleExpanded,
        expandAllSiblings,
        registerNode,
        focusNode,
        handleKeydown,
        handleFocusIn,
        getNavigableValues,
        longList,
        nodes,
        registeredValues,
        registryVersion,
        recoverFromCollapse,
        holdsDomFocus,
    };
}
function isEditableTarget(target) {
    if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) {
        return false;
    }
    return (target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target.isContentEditable);
}
