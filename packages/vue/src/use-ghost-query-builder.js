import { computed, getCurrentInstance, shallowRef, toRaw, toValue, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { analyzeQueryFields, appendQueryChild, asValidatedQueryExpression, collectQueryDraftIssues, collectQueryNodeIds, createEmptyQueryDraft, createQueryGroup, createQueryRule, describeQueryValue, findQueryNode, freezeQueryDraftValue, isOfferedQueryField, isValuelessQueryOperator, queryDataEqual, queryDraftToExpression, queryExpressionToDraft, queryValueFitsField, updateQueryNode, validateQueryInput, withQueryGroupFlags, withQueryRule, } from '@ghostvue/core/query';
import { canMoveQueryNode } from './query-builder-moves';
import { useGhostId } from './use-ghost-id';
const DEFAULT_MAX_DEPTH = 3;
/** Puts `child` at `index` in a group, sharing every other node. */
function insertChild(draft, groupId, child, index) {
    return updateQueryNode(draft, groupId, (group) => {
        if (group.kind !== 'group')
            return group;
        const children = [...group.children];
        children.splice(index, 0, child);
        return withQueryGroupFlags({ ...group, children }, group.combinator, group.not);
    });
}
/*
 * Render-free behavior of the query builder
 * (docs/components/query-builder-spec.md §Composable, §State model).
 *
 * Two independent values: the draft the user edits, and the applied
 * expression that only a successful Apply replaces. Both are frozen
 * snapshots held in shallow refs, so Vue never walks them (no deep reactive
 * work, and Vue's `reactive()` leaves frozen objects unproxied) and consumers
 * can watch or cache them by reference.
 *
 * SSR: setup never calls `createId`, creates no listeners or timers and
 * touches no DOM. The bootstrap root has the fixed id `'root'`, and new ids
 * are minted only on client edits.
 */
/**
 * Draft/applied state, tree edits, Apply, restore, reset and clear for a
 * query builder. `GhostQueryBuilder` adds names, focus
 * movement and announcements on top.
 */
export function useGhostQueryBuilder(options) {
    /*
     * The schema is read shallowly: iterating a reactive array tracks its
     * length and entries, and `toRaw` stops Vue from tracking each field's
     * properties. Replacing the array or an entry rebuilds the lookup in
     * O(fields); a field mutated in place is not detected (spec §Consumer data).
     */
    const schema = computed(() => {
        const list = toValue(options.fields);
        const entries = [];
        for (const entry of list)
            entries.push(toRaw(entry));
        return analyzeQueryFields(entries);
    });
    const isLocked = () => toValue(options.disabled) === true || toValue(options.readonly) === true;
    // --- Initial state -------------------------------------------------------
    let initialDraft = createEmptyQueryDraft();
    let initialApplied = null;
    /** Draft that `reset()` returns to when nothing is applied. */
    let baseline = null;
    if (options.defaultExpression !== undefined &&
        options.defaultExpression !== null) {
        const result = validateQueryInput(options.defaultExpression, schema.value);
        if (result.status === 'malformed') {
            if (process.env.NODE_ENV !== 'production') {
                logGhostCode('GHOST042', { reason: result.reason });
            }
        }
        else {
            initialDraft = result.draft;
            baseline = result.draft;
            if (options.applyDefault === true && result.status === 'valid') {
                // A valid draft always converts; the wide snapshot is kept so reset
                // and revalidation need no narrowing.
                initialApplied =
                    queryDraftToExpression(result.draft, schema.value) ?? null;
            }
        }
    }
    const draft = shallowRef(initialDraft);
    /*
     * The applied expression is stored in the model's wide runtime form and
     * exposed with the schema's narrowed type: the same frozen object, since
     * only a validated draft is ever stored here.
     */
    const appliedSnapshot = shallowRef(initialApplied);
    const applied = computed(() => appliedSnapshot.value
        ? asValidatedQueryExpression(appliedSnapshot.value)
        : null);
    const revision = shallowRef(initialApplied ? 1 : 0);
    /** Uncommitted editor text per rule id. Kept outside the draft so it never affects `dirty` or a saved filter. */
    const pending = shallowRef(new Map());
    /** `true` after a failed Apply until the next successful Apply, reset, restore or clear. */
    const showAll = shallowRef(false);
    /**
     * Nodes whose issues are displayed live even before a failed Apply: nodes
     * the user did not break themselves (a restored filter or a schema change).
     * A repaired rule stays live, so `value-required` shows right after its
     * retired field is replaced (spec §Retired field and repair, step 3).
     */
    const liveNodes = shallowRef(new Set());
    const issues = computed(() => Object.freeze(collectQueryDraftIssues(draft.value, schema.value, pending.value)));
    const shownIssues = computed(() => {
        if (showAll.value)
            return issues.value;
        const live = liveNodes.value;
        // `value-pending` is always the user's own uncommitted text, so it waits
        // for a failed Apply even on a live node. Hiding it here, rather than in
        // the schema comparison, lets a schema-caused issue it masks show as soon
        // as the editor clears its pending state.
        return Object.freeze(issues.value.filter((issue) => live.has(issue.nodeId) && issue.code !== 'value-pending'));
    });
    const appliedIssues = computed(() => {
        const current = appliedSnapshot.value;
        if (!current)
            return Object.freeze([]);
        const result = validateQueryInput(current, schema.value);
        return result.status === 'needs-repair' ? result.issues : Object.freeze([]);
    });
    const dirty = computed(() => {
        const current = draft.value;
        const reference = appliedSnapshot.value ?? createEmptyQueryDraft(current.root.id);
        return !queryDataEqual(current, reference);
    });
    const nodesWithIssues = (target) => new Set(collectQueryDraftIssues(target, schema.value).map((issue) => issue.nodeId));
    liveNodes.value = nodesWithIssues(initialDraft);
    /*
     * A schema change revalidates through the computeds above. Here it only
     * reports configuration problems and makes issues the change caused
     * display at once. `immediate` reports
     * the initial schema's problems; Vue runs an immediate callback once during
     * SSR too, which is only a development warning.
     */
    watch(schema, (next, previous) => {
        if (process.env.NODE_ENV !== 'production') {
            for (const warning of next.warnings) {
                logGhostCode('GHOST039', {
                    field: warning.field,
                    problem: warning.problem,
                    consequence: warning.consequence,
                });
            }
        }
        if (previous === undefined)
            return;
        // Any issue the new schema reports that the previous schema did not
        // was caused by the schema change, not by the user, whatever its code
        // (a retired field, a removed option, a stricter `validate`), so its
        // node displays at once. Issues the draft already had, such as a
        // user's empty value, keep their timing.
        //
        // The comparison ignores pending editor text, so an issue the schema
        // adds behind a rule's `value-pending` is still recorded and shows once
        // the editor commits or clears; `shownIssues` keeps the pending message
        // itself hidden until a failed Apply.
        const key = (issue) => `${issue.nodeId}\u0000${issue.code}\u0000${issue.target}`;
        const before = new Set(collectQueryDraftIssues(draft.value, previous).map(key));
        const caused = collectQueryDraftIssues(draft.value, next)
            .filter((issue) => !before.has(key(issue)))
            .map((issue) => issue.nodeId);
        if (caused.length > 0)
            liveNodes.value = new Set([...liveNodes.value, ...caused]);
    }, { immediate: true, flush: 'sync' });
    // --- Ids -----------------------------------------------------------------
    /*
     * Default ids prefix a `useGhostId` value so two builders on a page never
     * share ids, plus a per-instance counter. `useGhostId` needs a component
     * instance; outside one (tests, a store) a fixed prefix is used. Ids are
     * only minted on client edits, so neither choice affects hydration.
     */
    const idPrefix = getCurrentInstance() ? useGhostId('query') : undefined;
    let counter = 0;
    const mintDefaultId = (kind, taken) => {
        let id;
        do {
            counter += 1;
            id = `${idPrefix?.value ?? 'ghost-query'}-${kind === 'rule' ? 'r' : 'g'}${String(counter)}`;
        } while (taken.has(id));
        return id;
    };
    const mintId = (kind, taken) => {
        let id;
        if (options.createId) {
            const proposed = options.createId(kind);
            if (typeof proposed === 'string' &&
                proposed !== '' &&
                proposed !== 'root' &&
                !taken.has(proposed)) {
                id = proposed;
            }
            else {
                id = mintDefaultId(kind, taken);
                if (process.env.NODE_ENV !== 'production') {
                    logGhostCode('GHOST041', {
                        kind,
                        id: describeQueryValue(proposed),
                        replacement: id,
                    });
                }
            }
        }
        else {
            id = mintDefaultId(kind, taken);
        }
        taken.add(id);
        return id;
    };
    // --- Helpers -------------------------------------------------------------
    // Call only in development, so that no reason text ships to production.
    const ignored = (method, id, reason) => {
        logGhostCode('GHOST040', { method, id, reason });
    };
    /** Locates a node of the given kind, warning in development when it is missing. */
    const locate = (method, id, kind) => {
        const found = findQueryNode(draft.value, id);
        if (found?.node.kind !== kind) {
            if (process.env.NODE_ENV !== 'production')
                ignored(method, id, `the draft has no ${kind} with this id`);
            return undefined;
        }
        return found;
    };
    /** Locates a node that has a parent, warning in development for the root or an unknown id. */
    const locateChild = (method, id) => {
        const found = findQueryNode(draft.value, id);
        if (found?.parent)
            return { node: found.node, parent: found.parent };
        if (process.env.NODE_ENV !== 'production')
            ignored(method, id, found
                ? 'the root group is never removed, copied or moved; call clear() to empty it'
                : 'the draft has no node with this id');
        return undefined;
    };
    const setPendingMap = (next) => {
        pending.value = next;
    };
    /** Drops pending editor text for nodes that are not in `kept`. */
    const prunePending = (kept) => {
        if (pending.value.size === 0)
            return;
        const ids = collectQueryNodeIds(kept);
        const next = new Map([...pending.value].filter(([id]) => ids.has(id)));
        if (next.size !== pending.value.size)
            setPendingMap(next);
    };
    /** Drops one rule's pending editor text, when it has any. */
    const dropPending = (ruleId) => {
        if (!pending.value.has(ruleId))
            return;
        const next = new Map(pending.value);
        next.delete(ruleId);
        setPendingMap(next);
    };
    /*
     * Restore, reset and clear replace the whole draft and discard unapplied
     * edits (spec §State model), and uncommitted editor text is one of them.
     * Pending state is cleared even for rule ids that survive, otherwise
     * `restore(valid, { apply: true })` could fail to apply over a stale
     * message. The component remounts value editors on these replacements, so
     * no editor keeps text the draft no longer reflects.
     */
    const replaceDraft = (next) => {
        draft.value = next;
        if (pending.value.size > 0)
            setPendingMap(new Map());
    };
    const resolveMaxDepth = () => {
        const value = toValue(options.maxDepth);
        return typeof value === 'number' && Number.isFinite(value)
            ? Math.max(1, Math.floor(value))
            : DEFAULT_MAX_DEPTH;
    };
    // --- Apply, restore, reset, clear ------------------------------------------
    function apply() {
        const current = issues.value;
        if (current.length > 0) {
            showAll.value = true;
            return { ok: false, issues: current };
        }
        const expression = queryDraftToExpression(draft.value, schema.value);
        if (!expression) {
            // Unreachable while `issues` and the conversion share `checkRule`;
            // fails closed rather than applying an unvalidated expression.
            showAll.value = true;
            return { ok: false, issues: current };
        }
        const typed = asValidatedQueryExpression(expression);
        // Apply normalizes the draft (de-duplicated choices, `-0` as `0`). Ids,
        // order and pending state are unchanged, so no editor remounts; an
        // unchanged draft keeps its object.
        const normalized = queryExpressionToDraft(expression);
        if (!queryDataEqual(normalized, draft.value))
            draft.value = normalized;
        appliedSnapshot.value = expression;
        revision.value += 1;
        showAll.value = false;
        liveNodes.value = new Set();
        const nextRevision = revision.value;
        options.onApply?.({ expression: typed, revision: nextRevision });
        return { ok: true, expression: typed, revision: nextRevision };
    }
    function restore(input, restoreOptions) {
        const result = validateQueryInput(input, schema.value);
        if (result.status === 'malformed')
            return { ok: false, reason: result.reason };
        // Restore discards unapplied draft edits; the app confirms first when
        // `dirty` is true (spec §State model).
        replaceDraft(result.draft);
        baseline = result.draft;
        showAll.value = false;
        liveNodes.value = new Set(result.issues.map((issue) => issue.nodeId));
        let didApply = false;
        if (restoreOptions?.apply === true && result.status === 'valid') {
            didApply = apply().ok;
        }
        return { ok: true, issues: result.issues, applied: didApply };
    }
    function reset() {
        const current = appliedSnapshot.value;
        const next = current
            ? queryExpressionToDraft(current)
            : (baseline ?? createEmptyQueryDraft(draft.value.root.id));
        replaceDraft(queryDataEqual(next, draft.value) ? draft.value : next);
        showAll.value = false;
        // Display returns to restore-time issues: whatever the baseline itself
        // carries under the current schema.
        liveNodes.value = nodesWithIssues(draft.value);
    }
    function clear() {
        replaceDraft(createEmptyQueryDraft(draft.value.root.id));
        showAll.value = false;
        liveNodes.value = new Set();
    }
    // --- Tree edits ------------------------------------------------------------
    // While disabled or read-only every edit is a silent no-op (spec
    // §Composable); apply, restore, reset and clear still work.
    function addRule(groupId) {
        if (isLocked())
            return null;
        if (!locate('addRule', groupId, 'group'))
            return null;
        const taken = collectQueryNodeIds(draft.value);
        const ruleId = mintId('rule', taken);
        draft.value = updateQueryNode(draft.value, groupId, (node) => node.kind === 'group'
            ? appendQueryChild(node, createQueryRule(ruleId))
            : node);
        return ruleId;
    }
    function addGroup(groupId) {
        if (isLocked())
            return null;
        const found = locate('addGroup', groupId, 'group');
        // Restored deeper groups are kept and stay editable, but a group at or
        // beyond `maxDepth` offers no Add group action.
        if (!found || found.depth >= resolveMaxDepth())
            return null;
        const taken = collectQueryNodeIds(draft.value);
        const newGroupId = mintId('group', taken);
        const ruleId = mintId('rule', taken);
        draft.value = updateQueryNode(draft.value, groupId, (node) => node.kind === 'group'
            ? appendQueryChild(node, createQueryGroup(newGroupId, ruleId))
            : node);
        return newGroupId;
    }
    function removeNode(nodeId) {
        if (isLocked())
            return;
        if (!locateChild('removeNode', nodeId))
            return;
        draft.value = updateQueryNode(draft.value, nodeId, () => null);
        prunePending(draft.value);
        // Forget display state of the removed subtree too, so an id that a
        // custom `createId` reuses later does not inherit live issue display.
        const remaining = collectQueryNodeIds(draft.value);
        if ([...liveNodes.value].some((id) => !remaining.has(id))) {
            liveNodes.value = new Set([...liveNodes.value].filter((id) => remaining.has(id)));
        }
    }
    function duplicateNode(nodeId) {
        if (isLocked())
            return null;
        const found = locateChild('duplicateNode', nodeId);
        if (!found)
            return null;
        const taken = collectQueryNodeIds(draft.value);
        const live = new Set(liveNodes.value);
        const copy = (node) => {
            const id = mintId(node.kind, taken);
            // Issues shown on the original show on the copy too.
            if (live.has(node.id))
                live.add(id);
            return node.kind === 'rule'
                ? withQueryRule({ ...node, id }, node.field, node.operator, node.value)
                : withQueryGroupFlags({ ...node, id, children: node.children.map(copy) }, node.combinator, node.not);
        };
        const created = copy(found.node);
        draft.value = insertChild(draft.value, found.parent.id, created, found.parent.children.indexOf(found.node) + 1);
        liveNodes.value = live;
        return created.id;
    }
    function moveNode(nodeId, groupId, index) {
        if (isLocked())
            return false;
        const found = locateChild('moveNode', nodeId);
        const target = found && locate('moveNode', groupId, 'group');
        if (!found || target?.node.kind !== 'group')
            return false;
        if (!canMoveQueryNode(draft.value, nodeId, groupId, resolveMaxDepth()))
            return false;
        const { node, parent } = found;
        const siblings = target.node.children.filter((child) => child !== node);
        const last = siblings.length;
        const at = Math.min(Math.max(Math.trunc(index ?? last) || 0, 0), last);
        const sameGroup = parent.id === groupId;
        if (sameGroup && parent.children.indexOf(node) === at)
            return false;
        // Removing first also turns NOT off on a group that this empties.
        const without = updateQueryNode(draft.value, nodeId, () => null);
        // Another group renders new editors, so the item's uncommitted text goes.
        if (!sameGroup)
            prunePending(without);
        draft.value = insertChild(without, groupId, node, at);
        return true;
    }
    function setCombinator(groupId, combinator) {
        if (isLocked())
            return;
        const found = locate('setCombinator', groupId, 'group');
        if (found?.node.kind !== 'group' || found.node.combinator === combinator)
            return;
        draft.value = updateQueryNode(draft.value, groupId, (node) => node.kind === 'group'
            ? withQueryGroupFlags(node, combinator, node.not)
            : node);
    }
    function setNot(groupId, not) {
        if (isLocked())
            return;
        const found = locate('setNot', groupId, 'group');
        if (found?.node.kind !== 'group' || found.node.not === not)
            return;
        // The NOT control is disabled while its group is empty: NOT on an empty
        // group would match nothing.
        if (not && found.node.children.length === 0)
            return;
        draft.value = updateQueryNode(draft.value, groupId, (node) => node.kind === 'group'
            ? withQueryGroupFlags(node, node.combinator, not)
            : node);
    }
    function setField(ruleId, fieldId) {
        if (isLocked())
            return;
        const found = locate('setField', ruleId, 'rule');
        if (found?.node.kind !== 'rule' || found.node.field === fieldId)
            return;
        const info = schema.value.byId.get(fieldId);
        if (!isOfferedQueryField(info)) {
            if (process.env.NODE_ENV !== 'production')
                ignored('setField', ruleId, `field "${fieldId}" is unknown, retired or set up incorrectly, so it is not offered`);
            return;
        }
        const rule = found.node;
        // The operator is kept when the new field supports it; otherwise the
        // field's first operator is the default. The value is kept only when it
        // still fits the field and operator.
        const keepOperator = rule.operator !== null && info.operators.includes(rule.operator);
        const operator = keepOperator ? rule.operator : (info.operators[0] ?? null);
        const value = keepOperator &&
            operator !== null &&
            rule.value !== undefined &&
            queryValueFitsField(rule.value, info, operator)
            ? rule.value
            : undefined;
        draft.value = updateQueryNode(draft.value, ruleId, () => withQueryRule(rule, fieldId, operator, value));
        // A field change replaces the value editor, so its uncommitted text goes.
        dropPending(ruleId);
    }
    function setOperator(ruleId, operator) {
        if (isLocked())
            return;
        const found = locate('setOperator', ruleId, 'rule');
        if (found?.node.kind !== 'rule' || found.node.operator === operator)
            return;
        const rule = found.node;
        const info = rule.field === null ? undefined : schema.value.byId.get(rule.field);
        if (!isOfferedQueryField(info) || !info.operators.includes(operator)) {
            if (process.env.NODE_ENV !== 'production')
                ignored('setOperator', ruleId, `operator "${operator}" is not offered for this rule's field`);
            return;
        }
        // A value that does not fit the new operator is kept and reports
        // `value-invalid` on Apply. Two changes remove it: to a valueless
        // operator, and to or from `during`, because a date is not a period.
        const removesValue = isValuelessQueryOperator(operator) ||
            operator === 'during' ||
            rule.operator === 'during';
        const value = removesValue ? undefined : rule.value;
        draft.value = updateQueryNode(draft.value, ruleId, () => withQueryRule(rule, rule.field, operator, value));
        // These changes also unmount the value editor. Its uncommitted text must
        // not survive to block Apply in the next editor.
        if (removesValue)
            dropPending(ruleId);
    }
    function setValue(ruleId, value) {
        if (isLocked())
            return;
        const found = locate('setValue', ruleId, 'rule');
        if (found?.node.kind !== 'rule')
            return;
        const rule = found.node;
        // An operator without a value never carries a `value` key.
        if (rule.operator === null || isValuelessQueryOperator(rule.operator))
            return;
        const next = value === undefined ? undefined : freezeQueryDraftValue(value);
        if (queryDataEqual(next, rule.value))
            return;
        draft.value = updateQueryNode(draft.value, ruleId, () => withQueryRule(rule, rule.field, rule.operator, next));
    }
    function setPending(ruleId, message) {
        // Clearing is not an edit: an editor that unmounts because the builder
        // became read-only must still be able to take its message back, or Apply
        // stays blocked by text that no longer exists.
        if (message !== null && isLocked())
            return;
        if (!locate('setPending', ruleId, 'rule'))
            return;
        const current = pending.value.get(ruleId);
        if (message === null ? current === undefined : current === message)
            return;
        const next = new Map(pending.value);
        if (message === null)
            next.delete(ruleId);
        else
            next.set(ruleId, message);
        setPendingMap(next);
    }
    return {
        draft: computed(() => draft.value),
        applied,
        revision: computed(() => revision.value),
        dirty,
        appliedIssues,
        issues,
        shownIssues,
        apply,
        restore,
        reset,
        clear,
        addRule,
        addGroup,
        removeNode,
        duplicateNode,
        moveNode,
        setCombinator,
        setNot,
        setField,
        setOperator,
        setValue,
        setPending,
    };
}
