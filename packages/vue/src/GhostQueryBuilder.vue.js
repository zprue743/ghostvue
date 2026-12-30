import { computed, nextTick, onBeforeUnmount, onMounted, provide, shallowRef, toRaw, useAttrs, useSlots, useTemplateRef, } from 'vue';
import { logGhostCode } from './dev-codes';
import { afterNativeFormResetSettled } from './form-reset';
import { useConfigMessages } from './ghost-config-provider';
import { getTabbableElements } from './get-tabbable-elements';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import QueryBuilderGroup from './QueryBuilderGroup.vue';
import { defaultQueryBuilderMessages, queryBuilderContextKey, queryChildPath, queryNodeDomIds, } from './query-builder-context';
import { canMoveQueryNode } from './query-builder-moves';
import { analyzeQueryFields, findQueryNode, isOfferedQueryField, queryOperatorText, } from '@ghostvue/core/query';
import { canTakeFocus } from './use-focus-scope';
import { useGhostId } from './use-ghost-id';
import { useGhostQueryBuilder } from './use-ghost-query-builder';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Thin unstyled editor over useGhostQueryBuilder
     * (docs/components/query-builder-spec.md). The composable owns the draft,
     * the applied expression and every tree edit; this component adds only DOM
     * concerns: names, issue relationships, focus movement and announcements
     * (spec Q2). Groups and rules render through private components that read
     * this context.
     *
     * The builder is a structured form, not a composite widget: every control
     * is its own Tab stop with its primitive's keyboard contract, and the
     * builder binds no keys of its own (spec §Keyboard interaction).
     */
    const props = withDefaults(defineProps(), {
        applyDefault: false,
        createId: undefined,
        maxDepth: 3,
        disabled: false,
        readonly: false,
        messages: undefined,
    });
    const configMessages = useConfigMessages('queryBuilder', () => props.messages);
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const slots = useSlots();
    const root = useTemplateRef('root');
    const baseId = useGhostId('query-builder');
    const builder = useGhostQueryBuilder({
        fields: () => props.fields,
        defaultExpression: props.defaultExpression,
        applyDefault: props.applyDefault,
        ...(props.createId ? { createId: props.createId } : {}),
        maxDepth: () => props.maxDepth,
        disabled: () => props.disabled,
        readonly: () => props.readonly,
        onApply: (event) => {
            emit('apply', event);
        },
    });
    // --- Schema lookups for display ------------------------------------------
    /*
     * The model reads the schema the same way (shallowly, via `toRaw`), so the
     * labels shown here always match the issues the model reports.
     */
    const schema = computed(() => analyzeQueryFields(props.fields.map((field) => toRaw(field))));
    const fieldsById = computed(() => {
        const map = new Map();
        for (const entry of props.fields) {
            const field = toRaw(entry);
            if (!map.has(field.id))
                map.set(field.id, field);
        }
        return map;
    });
    const offeredFields = computed(() => props.fields
        .map((field) => toRaw(field))
        .filter((field) => isOfferedQueryField(schema.value.byId.get(field.id))));
    const disabled = computed(() => props.disabled);
    // `disabled` wins over `readonly` (spec §Props and configuration).
    const readonly = computed(() => props.readonly && !props.disabled);
    const maxDepth = computed(() => Number.isFinite(props.maxDepth) ? Math.max(1, Math.floor(props.maxDepth)) : 3);
    /** Increases on restore, reset and clear so every value editor remounts. */
    const generation = shallowRef(0);
    // --- Messages --------------------------------------------------------------
    function message(key) {
        return configMessages.value?.[key] ?? defaultQueryBuilderMessages[key];
    }
    function operatorText(operator, type) {
        return type === undefined
            ? queryOperatorText(operator)
            : message('operator')(operator, type);
    }
    function valueText(value, field) {
        return message('value')(value, field);
    }
    function fieldText(rule) {
        if (rule.field === null)
            return '';
        return fieldsById.value.get(rule.field)?.label ?? rule.field;
    }
    function ruleSummary(rule) {
        const field = rule.field === null ? undefined : fieldsById.value.get(rule.field);
        const parts = [fieldText(rule)];
        if (rule.operator !== null)
            parts.push(operatorText(rule.operator, field?.type));
        if (rule.value !== undefined)
            parts.push(valueText(rule.value, field));
        return parts.filter((part) => part !== '').join(' ');
    }
    function issueText(issue) {
        const node = findQueryNode(builder.draft.value, issue.nodeId)?.node;
        if (!node)
            return issue.message;
        const field = node.kind === 'rule' && node.field !== null
            ? fieldsById.value.get(node.field)
            : undefined;
        return message('issue')(issue, { field, node });
    }
    /** Visible heading of every nested group and the root's name, by group id in document order. */
    const groupNames = computed(() => {
        const names = new Map();
        const visit = (group, path) => {
            names.set(group.id, path === ''
                ? message('rootName')
                : message('groupHeading')(message('groupName')(path), message(group.combinator === 'and' ? 'combinatorAnd' : 'combinatorOr'), group.not));
            group.children.forEach((child, index) => {
                if (child.kind === 'group')
                    visit(child, queryChildPath(path, index));
            });
        };
        visit(builder.draft.value.root, '');
        return names;
    });
    // --- Issues ------------------------------------------------------------------
    /** Shown issues by node and control. A rule carries at most one field/operator issue and one value issue. */
    const shownIssuesByNode = computed(() => {
        const map = new Map();
        for (const issue of builder.shownIssues.value) {
            const entry = map.get(issue.nodeId) ?? {};
            entry[issue.target] ??= issue;
            map.set(issue.nodeId, entry);
        }
        return map;
    });
    const rootIds = computed(() => queryNodeDomIds(baseId.value, builder.draft.value.root.id));
    const rootGroupIssue = computed(() => shownIssuesByNode.value.get(builder.draft.value.root.id)?.group);
    // --- Announcements -----------------------------------------------------------
    /** One polite status region per builder. It starts empty (SSR-safe). */
    const status = shallowRef('');
    let announcementVersion = 0;
    async function announce(text) {
        const version = ++announcementVersion;
        // A repeated message needs a DOM change to be announced a second time.
        if (status.value === text) {
            status.value = '';
            await nextTick();
        }
        if (version === announcementVersion)
            status.value = text;
    }
    function countNodes(issues) {
        return new Set(issues.map((issue) => issue.nodeId)).size;
    }
    // --- Focus -------------------------------------------------------------------
    function elementById(id) {
        const host = root.value;
        if (!host)
            return null;
        const element = host.ownerDocument.getElementById(id);
        return element && host.contains(element) ? element : null;
    }
    /**
     * The element itself, or for a control id on a wrapper (the yes/no radio
     * group) its checked radio, else its first enabled form control.
     */
    function focusable(element) {
        if (element.matches('input, button, select, textarea, [tabindex]'))
            return element;
        return (element.querySelector('input:checked') ??
            element.querySelector('input:not([type="hidden"]):not(:disabled), button:not(:disabled), [tabindex]:not([tabindex="-1"])') ??
            element);
    }
    /** Focuses the first element that exists and accepts focus. */
    function focusFirst(ids) {
        for (const id of ids) {
            const found = elementById(id);
            if (!found)
                continue;
            const element = focusable(found);
            element.focus();
            if (element.ownerDocument.activeElement === element)
                return true;
        }
        return false;
    }
    function focusWithin(element) {
        const active = root.value?.ownerDocument.activeElement;
        return !!element && !!active && element.contains(active);
    }
    /**
     * Whether removing the focused control left focus on nothing. Focus anywhere
     * else is where the app moved it in the meantime, and stays there.
     */
    function focusDropped() {
        const doc = root.value?.ownerDocument;
        return !!doc && (!doc.activeElement || doc.activeElement === doc.body);
    }
    /**
     * A range with its start set and its end missing: the issue belongs to the
     * "To" control (spec §Incomplete date range).
     */
    function missesRangeEnd(nodeId) {
        const node = findQueryNode(builder.draft.value, nodeId)?.node;
        const value = node?.kind === 'rule' ? node.value : undefined;
        if (typeof value !== 'object' || Array.isArray(value))
            return false;
        if ('start' in value)
            return value.start !== null && value.end === null;
        if ('min' in value)
            return value.min !== null && value.max === null;
        return false;
    }
    /**
     * DOM id of the control holding a rule's uncommitted text, reported by the
     * built-in date editor so a failed Apply focuses "To" when that is the one.
     * Only read when focusing, so it is not reactive.
     */
    const pendingControls = new Map();
    /** Control ids that can hold an issue, best target first. */
    function issueTargets(issue) {
        const ids = queryNodeDomIds(baseId.value, issue.nodeId);
        switch (issue.target) {
            case 'field':
                return [ids.field, ids.remove];
            case 'operator':
                return [ids.operator, ids.field, ids.remove];
            case 'value':
                if (issue.code === 'value-incomplete' && missesRangeEnd(issue.nodeId))
                    return [ids.valueEnd, ids.value, ids.operator, ids.remove];
                if (issue.code === 'value-pending') {
                    // A built-in range editor names the input that holds the text.
                    const pendingControl = pendingControls.get(issue.nodeId);
                    if (pendingControl)
                        return [pendingControl, ids.value, ids.operator, ids.remove];
                }
                return [ids.value, ids.operator, ids.remove];
            case 'group':
                // Group issues are referenced by the group's Add condition button.
                return [ids.addRule, ids.remove];
        }
    }
    // --- Tree edits with focus and announcements ---------------------------------
    function firstRule(node) {
        if (node.kind === 'rule')
            return node;
        for (const child of node.children) {
            const found = firstRule(child);
            if (found)
                return found;
        }
        return undefined;
    }
    /** After Add and duplicate: the first Field control of the new item. */
    function focusAdded(nodeId) {
        void nextTick(() => {
            const node = findQueryNode(builder.draft.value, nodeId)?.node;
            const rule = node && firstRule(node);
            focusFirst([
                rule
                    ? queryNodeDomIds(baseId.value, rule.id).field
                    : queryNodeDomIds(baseId.value, nodeId).addRule,
            ]);
        });
    }
    function addRule(groupId) {
        const ruleId = builder.addRule(groupId);
        if (ruleId === null)
            return;
        void announce(message('announceAdded'));
        focusAdded(ruleId);
    }
    function addGroup(groupId) {
        const newGroupId = builder.addGroup(groupId);
        if (newGroupId === null)
            return;
        void announce(message('announceAdded'));
        focusAdded(newGroupId);
    }
    function duplicateNode(kind, nodeId) {
        const copyId = builder.duplicateNode(nodeId);
        if (copyId === null)
            return;
        void announce(message('announceDuplicated')(kind));
        focusAdded(copyId);
    }
    function moveNode(nodeId, groupId, index) {
        const doc = root.value?.ownerDocument;
        const used = doc?.activeElement;
        if (!builder.moveNode(nodeId, groupId, index))
            return;
        const moved = findQueryNode(builder.draft.value, nodeId);
        if (!moved?.parent)
            return;
        void announce(message('announceMoved')(moved.node.kind, moved.parent.children.indexOf(moved.node) + 1, groupNames.value.get(groupId) ?? ''));
        /*
         * Runs after the render, and so after a menu that closed in it gave focus
         * back to its own button.
         *
         * Vue reorders keyed items by moving their elements, which drops the focus
         * inside them in every browser. The button that was used gets it back, so
         * the same press can be repeated. When it is gone or disabled, or was an
         * entry of a menu, the item's own controls take focus.
         */
        void nextTick(() => {
            const ids = queryNodeDomIds(baseId.value, nodeId);
            if (canTakeFocus(used)) {
                if (focusDropped() && elementById(ids.item)?.contains(used))
                    used.focus();
                if (used !== doc?.body && doc?.activeElement === used)
                    return;
            }
            const actions = elementById(ids.actions);
            const first = actions && getTabbableElements(actions)[0];
            first?.focus();
            if (!first || doc?.activeElement !== first)
                focusFirst([ids.remove]);
        });
    }
    /** Dotted 1-based position from the root: `2`, `2.1`. */
    function nodePath(nodeId) {
        const segments = [];
        let current = nodeId;
        for (;;) {
            const found = findQueryNode(builder.draft.value, current);
            if (!found?.parent)
                break;
            segments.unshift(found.parent.children.findIndex((child) => child.id === current) + 1);
            current = found.parent.id;
        }
        return { index: segments.at(-1) ?? 0, path: segments.join('.') };
    }
    function removeNode(nodeId) {
        const before = builder.draft.value;
        const found = findQueryNode(before, nodeId);
        const parent = found?.parent;
        if (!found || !parent) {
            builder.removeNode(nodeId);
            return;
        }
        const { index, path } = nodePath(nodeId);
        const item = elementById(queryNodeDomIds(baseId.value, nodeId).item);
        // Focus moves only when it was inside the removed item, including its
        // remove button (spec §Focus behavior).
        const hadFocus = focusWithin(item);
        builder.removeNode(nodeId);
        if (builder.draft.value === before)
            return;
        void announce(message('announceRemoved')(index, found.node.kind, path));
        if (!hadFocus)
            return;
        void nextTick(() => {
            if (!focusDropped())
                return;
            const nextParent = findQueryNode(builder.draft.value, parent.id)?.node;
            const children = nextParent?.kind === 'group' ? nextParent.children : [];
            // The item now at the same position, else the previous item, else the
            // parent's Add condition button. Never drops focus to <body>.
            const target = children[index - 1] ?? children[index - 2];
            focusFirst(target
                ? [queryNodeDomIds(baseId.value, target.id).remove]
                : [queryNodeDomIds(baseId.value, parent.id).addRule]);
        });
    }
    function captureFocus() {
        const host = root.value;
        const active = host?.ownerDocument.activeElement;
        const inside = !!host && active instanceof HTMLElement && host.contains(active);
        return { inside, id: inside ? active.id : '' };
    }
    /** Remounts value editors and recovers focus after the draft was replaced. */
    function afterReplace(focus) {
        generation.value += 1;
        if (!focus.inside)
            return;
        void nextTick(() => {
            if (!focusDropped())
                return;
            focusFirst([
                ...(focus.id ? [focus.id] : []),
                queryNodeDomIds(baseId.value, builder.draft.value.root.id).addRule,
            ]);
        });
    }
    /*
     * A native reset of the enclosing form makes each primitive propose its own
     * default (GhostRadioGroup its setup-time value, the controlled inputs an
     * empty value), which would rewrite parts of the draft behind the user's
     * back. The draft is the builder's state and only its own `reset()` changes
     * it, so value proposals are ignored until every primitive has finished its
     * reset, and the editors then remount from the unchanged draft. The window
     * starts during the `reset` dispatch, after the primitives scheduled their
     * reconciliation, and ends when those have all run.
     */
    let formResetting = false;
    let cancelFormReset = null;
    function onDocumentReset(event) {
        const form = root.value?.closest('form');
        if (!form || event.target !== form)
            return;
        cancelFormReset?.();
        formResetting = true;
        cancelFormReset = afterNativeFormResetSettled(event, () => {
            cancelFormReset = null;
            formResetting = false;
            if (!event.defaultPrevented)
                afterReplace(captureFocus());
        });
    }
    onMounted(() => {
        document.addEventListener('reset', onDocumentReset);
    });
    onBeforeUnmount(() => {
        document.removeEventListener('reset', onDocumentReset);
        cancelFormReset?.();
    });
    // --- Public methods ------------------------------------------------------------
    function apply(options) {
        const result = builder.apply();
        if (result.ok) {
            void announce(message('announceApplied'));
            return result;
        }
        void announce(message('announceBlocked')(countNodes(result.issues)));
        const first = result.issues[0];
        if (options?.focus !== false && first) {
            // After the render that shows every issue, so the control already
            // carries aria-invalid and its description when it receives focus.
            void nextTick(() => {
                focusFirst(issueTargets(first));
            });
        }
        return result;
    }
    function restore(input, options) {
        const focus = captureFocus();
        // `apply: true` never moves focus: the composable's apply runs here, not
        // the component's. Malformed input changes nothing, so no editor remounts.
        const result = builder.restore(input, options);
        if (!result.ok)
            return result;
        afterReplace(focus);
        if (result.issues.length > 0) {
            void announce(message('announceRestored')(countNodes(result.issues)));
        }
        else if (result.applied) {
            void announce(message('announceApplied'));
        }
        return result;
    }
    function reset() {
        const focus = captureFocus();
        builder.reset();
        afterReplace(focus);
    }
    function clear() {
        const focus = captureFocus();
        builder.clear();
        afterReplace(focus);
    }
    // --- Item actions --------------------------------------------------------------
    function itemActionsProps({ node: { kind, id }, name, summary, }) {
        const parent = findQueryNode(builder.draft.value, id)?.parent;
        const siblings = parent?.children ?? [];
        const place = siblings.findIndex((child) => child.id === id);
        return {
            kind,
            id,
            name,
            summary,
            disabled: disabled.value,
            duplicate: () => {
                duplicateNode(kind, id);
            },
            canMoveUp: place > 0,
            canMoveDown: place < siblings.length - 1,
            move: (by) => {
                // Read again: the app may call this after another edit.
                const group = findQueryNode(builder.draft.value, id)?.parent;
                if (!group)
                    return;
                const from = group.children.findIndex((child) => child.id === id);
                moveNode(id, group.id, from + by);
            },
            groups: [...groupNames.value]
                .filter(([groupId]) => groupId !== parent?.id &&
                canMoveQueryNode(builder.draft.value, id, groupId, maxDepth.value))
                .map(([groupId, groupName]) => ({ id: groupId, name: groupName })),
            moveTo: (groupId) => {
                moveNode(id, groupId);
            },
        };
    }
    const ItemActions = (item) => slots['itemActions']?.(itemActionsProps(item));
    ItemActions.props = ['node', 'name', 'summary'];
    // --- Context -------------------------------------------------------------------
    const context = {
        baseId,
        schema,
        fieldsById,
        offeredFields,
        shownIssuesByNode,
        disabled,
        readonly,
        maxDepth,
        generation,
        message,
        issueText,
        ruleSummary,
        operatorText,
        valueText,
        valueSlot: () => slots['value'],
        emptySlot: () => slots['empty'],
        itemActions: () => slots['itemActions'] && ItemActions,
        groupNames,
        addRule,
        addGroup,
        removeNode,
        setCombinator: (groupId, combinator) => {
            builder.setCombinator(groupId, combinator);
        },
        setNot: (groupId, not) => {
            builder.setNot(groupId, not);
        },
        setField: (ruleId, fieldId) => {
            builder.setField(ruleId, fieldId);
        },
        setOperator: (ruleId, operator) => {
            builder.setOperator(ruleId, operator);
        },
        setValue: (ruleId, value) => {
            if (formResetting)
                return;
            builder.setValue(ruleId, value);
        },
        setPending: (ruleId, pendingMessage) => {
            // A built-in editor clears its pending text when it unmounts, which can
            // happen after its rule was removed; that is not an unknown-id mistake.
            if (pendingMessage === null &&
                !findQueryNode(builder.draft.value, ruleId)) {
                return;
            }
            builder.setPending(ruleId, pendingMessage);
        },
        setPendingControl: (ruleId, controlId) => {
            if (controlId === null)
                pendingControls.delete(ruleId);
            else
                pendingControls.set(ruleId, controlId);
        },
    };
    provide(queryBuilderContextKey, context);
    const rootGroup = computed(() => builder.draft.value.root);
    const actionsProps = computed(() => ({
        apply,
        reset,
        clear,
        applied: builder.applied.value,
        revision: builder.revision.value,
        dirty: builder.dirty.value,
        issues: builder.issues.value,
        appliedIssues: builder.appliedIssues.value,
    }));
    if (process.env.NODE_ENV !== 'production') {
        onMounted(() => {
            if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
                logGhostCode('GHOST043');
            }
        });
    }
    let __VLS_exposed;
    defineExpose({
        apply,
        restore,
        reset,
        clear,
        get draft() {
            return builder.draft.value;
        },
        get applied() {
            return builder.applied.value;
        },
        get revision() {
            return builder.revision.value;
        },
        get dirty() {
            return builder.dirty.value;
        },
        get issues() {
            return builder.issues.value;
        },
        get appliedIssues() {
            return builder.appliedIssues.value;
        },
    });
    const __VLS_defaults = {
        applyDefault: false,
        createId: undefined,
        maxDepth: 3,
        disabled: false,
        readonly: false,
        messages: undefined,
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(disabled, {});
        __VLS_withDotValue(readonly, {});
        __VLS_withDotValue(rootGroupIssue, {});
        __VLS_withDotValue(rootIds, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            role: "group",
            ...{ class: "ghost-query-builder" },
            'data-part': "root",
            'data-disabled': (disabled.value ? '' : undefined),
            'data-readonly': (readonly.value ? '' : undefined),
            'aria-describedby': (rootGroupIssue.value ? rootIds.value.groupIssue : undefined),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-query-builder']} */ ;
        const __VLS_0 = QueryBuilderGroup;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            group: (__VLS_unwrap(rootGroup, {})), depth: (1), path: "",
        }));
        const __VLS_2 = __VLS_1({
            group: (__VLS_unwrap(rootGroup, {})),
            depth: (1),
            path: "",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        const __VLS_6 = __VLS_asFunctionalSlot(__VLS_slots.actions);
        __VLS_6({
            ...(__VLS_unwrap(actionsProps, {})),
        });
        const __VLS_7 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            role: "status", 'aria-live': "polite", dataPart: "status",
        }));
        const __VLS_9 = __VLS_8({
            role: "status",
            'aria-live': "polite",
            dataPart: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (__VLS_unwrap(status, {}));
        // @ts-ignore
        [disabled, readonly, rootGroupIssue, rootIds, rootGroup, actionsProps, status,];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
