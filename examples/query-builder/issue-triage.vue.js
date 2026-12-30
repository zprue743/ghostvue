import { onMounted, reactive, ref, shallowRef, useTemplateRef } from 'vue';
import { defineQueryFields, GhostQueryBuilder, GhostVisuallyHidden, matchQueryExpression, useGhostDataTableServerRequest, } from '@ghostvue/vue';
const { defineProps, } = {};
const fields = defineQueryFields([
    {
        id: 'status',
        label: 'Status',
        type: 'choice',
        options: [
            { value: 'open', label: 'Open' },
            { value: 'closed', label: 'Closed' },
        ],
    },
    {
        id: 'priority',
        label: 'Priority',
        type: 'choice',
        options: [
            { value: 'high', label: 'High' },
            { value: 'normal', label: 'Normal' },
            { value: 'low', label: 'Low' },
        ],
    },
    { id: 'overdue', label: 'Overdue', type: 'boolean' },
    { id: 'archived', label: 'Archived', type: 'boolean' },
    {
        id: 'assignee',
        label: 'Assignee',
        type: 'text',
        // The `value` slot below renders a person picker for this key.
        editor: 'person',
        operators: [
            'equals',
            'notEquals',
            'isEmpty',
            'isNotEmpty',
            'isMissing',
            'isPresent',
        ],
    },
    { id: 'estimate', label: 'Estimate (days)', type: 'number', min: 0 },
    { id: 'dueDate', label: 'Due date', type: 'date' },
    // Replaced by Priority. Kept so saved filters that use it can be repaired.
    {
        id: 'severity',
        label: 'Severity',
        type: 'choice',
        retired: true,
        options: [],
    },
]);
// The default NOT label says "records"; this builder filters issues.
const messages = {
    notLabel: 'NOT: exclude issues that match this group',
};
const props = defineProps();
const issues = [
    {
        id: 'GV-101',
        title: 'Export drops the last invoice row',
        status: 'open',
        priority: 'high',
        overdue: false,
        archived: false,
        assignee: 'ana',
        estimate: 0,
        dueDate: '2026-12-20',
    },
    {
        id: 'GV-102',
        title: 'Date picker loses focus after Escape',
        status: 'open',
        priority: 'normal',
        overdue: true,
        assignee: '',
        estimate: 3,
        dueDate: '2026-11-28',
    },
    {
        id: 'GV-103',
        title: 'Crash when a saved filter is empty',
        status: 'closed',
        priority: 'high',
        overdue: true,
        archived: true,
        assignee: 'ben',
        estimate: null,
        dueDate: '2026-11-30',
    },
    {
        id: 'GV-104',
        title: 'Dark theme border contrast on tables',
        status: 'open',
        priority: 'low',
        overdue: false,
        archived: false,
        assignee: null,
        estimate: 5,
    },
    {
        id: 'GV-105',
        title: 'Pagination announces the wrong page count',
        status: 'open',
        overdue: false,
        archived: false,
        assignee: 'cy',
        estimate: 2,
        dueDate: '2026-12-10',
    },
];
function countRules(group) {
    let count = 0;
    for (const child of group.children) {
        count += child.kind === 'group' ? countRules(child) : 1;
    }
    return count;
}
/*
 * Demo search. It answers slower for longer filters, the way a real search
 * can, so applying a long filter and then a shorter one quickly resolves the
 * two requests out of order. `matchQueryExpression` runs the documented
 * reference semantics in memory, comparing text case-insensitively, so the
 * results agree with a server translation of the same expression.
 */
const BASE_LATENCY_MS = 200;
const LATENCY_PER_CONDITION_MS = 300;
function searchDemoIssues(expression) {
    const ids = issues
        .filter((issue) => matchQueryExpression(expression, issue))
        .map((issue) => issue.id);
    const latency = BASE_LATENCY_MS + LATENCY_PER_CONDITION_MS * countRules(expression.root);
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve(ids);
        }, latency);
    });
}
/* ---------------------------------------------------------------------------
 * Results. Each successful Apply (including opening a saved filter) starts a
 * search tagged with its revision. Only the newest revision may write the
 * results, so a slow, older search can never replace newer rows.
 * ------------------------------------------------------------------------- */
const builder = useTemplateRef('builder');
const request = useGhostDataTableServerRequest();
const results = shallowRef(null);
const loadingRevision = ref(null);
const failed = ref(false);
// The last opened saved filter needs repair, so it is not applied yet.
const needsRepair = ref(false);
async function search(expression, revision) {
    // Synchronously, before any await, so the newest Apply always wins.
    request.begin(revision);
    loadingRevision.value = revision;
    try {
        const ids = await (props.searchIssues ?? searchDemoIssues)(expression);
        if (!request.isLatest(revision))
            return; // a newer Apply superseded it
        results.value = { revision, ids };
        failed.value = false;
    }
    catch {
        if (request.isLatest(revision))
            failed.value = true;
    }
    finally {
        if (request.isLatest(revision))
            loadingRevision.value = null;
    }
}
function onApply({ expression, revision }) {
    needsRepair.value = false;
    void search(expression, revision);
}
/** Reset returns the draft to the applied filter, so nothing needs repair. */
function resetDraft(reset) {
    reset();
    needsRepair.value = false;
}
/*
 * `apply-default` makes the default filter the applied expression at
 * revision 1 without an `apply` event, so the first search starts here.
 */
onMounted(() => {
    const current = builder.value;
    if (current?.applied)
        void search(current.applied, current.revision);
});
function rows() {
    if (!results.value)
        return [];
    const ids = new Set(results.value.ids);
    return issues.filter((issue) => ids.has(issue.id));
}
function resultsSummary() {
    if (loadingRevision.value !== null) {
        return `Loading results for revision ${String(loadingRevision.value)}…`;
    }
    if (failed.value)
        return 'Results could not be loaded. Apply to try again.';
    if (!results.value)
        return '';
    const count = results.value.ids.length;
    const matches = count === 1 ? '1 issue matches' : `${String(count)} issues match`;
    const summary = `Revision ${String(results.value.revision)}: ${matches}.`;
    // A saved filter that needs repair was not applied: say whose rows these are.
    return needsRepair.value
        ? `${summary} These are the previous filter's results until the opened one is repaired and applied.`
        : summary;
}
const urgent = {
    version: 1,
    root: {
        kind: 'group',
        id: 'g-root',
        combinator: 'and',
        not: false,
        children: [
            {
                kind: 'rule',
                id: 'r-status',
                field: 'status',
                operator: 'is',
                value: 'open',
            },
            {
                kind: 'group',
                id: 'g-urgent',
                combinator: 'or',
                not: false,
                children: [
                    {
                        kind: 'rule',
                        id: 'r-priority',
                        field: 'priority',
                        operator: 'is',
                        value: 'high',
                    },
                    {
                        kind: 'rule',
                        id: 'r-overdue',
                        field: 'overdue',
                        operator: 'is',
                        value: true,
                    },
                ],
            },
        ],
    },
};
// Open AND NOT (Archived is Yes OR Assignee is empty text).
const tidy = {
    version: 1,
    root: {
        kind: 'group',
        id: 'g-root',
        combinator: 'and',
        not: false,
        children: [
            {
                kind: 'rule',
                id: 'r-status',
                field: 'status',
                operator: 'is',
                value: 'open',
            },
            {
                kind: 'group',
                id: 'g-hide',
                combinator: 'or',
                not: true,
                children: [
                    {
                        kind: 'rule',
                        id: 'r-archived',
                        field: 'archived',
                        operator: 'is',
                        value: true,
                    },
                    {
                        kind: 'rule',
                        id: 'r-unassigned',
                        field: 'assignee',
                        operator: 'isEmpty',
                    },
                ],
            },
        ],
    },
};
// Saved last quarter, before Severity was retired in favour of Priority.
const lastQuarter = {
    version: 1,
    root: {
        kind: 'group',
        id: 'g-root',
        combinator: 'and',
        not: false,
        children: [
            {
                kind: 'rule',
                id: 'r-status',
                field: 'status',
                operator: 'is',
                value: 'open',
            },
            {
                kind: 'group',
                id: 'g-urgent',
                combinator: 'or',
                not: false,
                children: [
                    {
                        kind: 'rule',
                        id: 'r-priority',
                        field: 'priority',
                        operator: 'is',
                        value: 'high',
                    },
                    {
                        kind: 'rule',
                        id: 'r-sev',
                        field: 'severity',
                        operator: 'is',
                        value: 'critical',
                    },
                    {
                        kind: 'rule',
                        id: 'r-overdue',
                        field: 'overdue',
                        operator: 'is',
                        value: true,
                    },
                ],
            },
        ],
    },
};
const savedFilters = reactive([
    { id: 1, name: 'Urgent open issues', json: JSON.stringify(urgent) },
    {
        id: 2,
        name: 'Open, hide archived and unassigned',
        json: JSON.stringify(tidy),
    },
    { id: 3, name: 'Last quarter triage', json: JSON.stringify(lastQuarter) },
]);
const message = ref('');
function save(applied) {
    if (!applied)
        return;
    const id = savedFilters.length + 1;
    const name = `My filter ${String(id)}`;
    savedFilters.push({ id, name, json: JSON.stringify(applied) });
    message.value = `Saved the applied filter as “${name}”.`;
}
function open(filter) {
    const current = builder.value;
    if (!current)
        return;
    // restore() discards unapplied edits, so ask first.
    if (current.dirty &&
        !window.confirm(`Discard your unapplied edits and open “${filter.name}”?`)) {
        return;
    }
    // Saved JSON is untrusted input. Truncated or corrupted text fails here,
    // before restore() could report it, so both end in the same message.
    let input;
    try {
        input = JSON.parse(filter.json);
    }
    catch {
        message.value = `“${filter.name}” cannot be opened.`;
        return;
    }
    // restore() validates the parsed value and changes nothing if it is malformed.
    const result = current.restore(input, { apply: true });
    if (!result.ok) {
        message.value = `“${filter.name}” cannot be opened.`;
    }
    else if (result.applied) {
        message.value = `Opened “${filter.name}”.`;
    }
    else {
        // Nothing was applied: the previous results stay on screen.
        needsRepair.value = true;
        message.value = `“${filter.name}” needs repair. Fix or remove the marked conditions, then apply it.`;
    }
}
/* ---------------------------------------------------------------------------
 * Custom value editor. The Assignee field (`editor: 'person'`) uses a person
 * picker. It commits only a known person and reports other text with
 * setPending, so Apply cannot silently use the previous value.
 * ------------------------------------------------------------------------- */
const people = ['ana', 'ben', 'cy'];
/*
 * Uncommitted text per rule id. The input shows it rather than the draft
 * value, so a re-render never replaces what the user is still typing. The
 * entry lives only as long as the input: the builder remounts editors on a
 * field change, restore, reset and clear.
 */
const typed = reactive(new Map());
function personText(slot) {
    return (typed.get(slot.rule.id) ??
        (typeof slot.value === 'string' ? slot.value : ''));
}
function onPersonInput(slot, event) {
    if (!(event.target instanceof HTMLInputElement))
        return;
    const raw = event.target.value;
    const text = raw.trim().toLowerCase();
    if (text === '') {
        typed.delete(slot.rule.id);
        slot.setPending(null);
        slot.setValue(undefined);
    }
    else if (people.includes(text)) {
        typed.delete(slot.rule.id);
        slot.setPending(null);
        slot.setValue(text);
    }
    else {
        typed.set(slot.rule.id, raw);
        slot.setPending(`Pick one of: ${people.join(', ')}.`);
    }
}
/** The field's option label, so the table and the builder use the same words. */
function optionLabel(fieldId, value) {
    const field = fields.find((candidate) => candidate.id === fieldId);
    const option = field?.type === 'choice'
        ? field.options.find((candidate) => candidate.value === value)
        : undefined;
    return option?.label ?? display(value);
}
function display(value) {
    if (value === undefined || value === null)
        return '—';
    if (value === '')
        return 'Unassigned';
    if (typeof value === 'boolean')
        return value ? 'Yes' : 'No';
    return String(value);
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(builder, {});
    __VLS_withDotValue(typed, {});
    __VLS_withDotValue(results, {});
    __VLS_withDotValue(loadingRevision, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-triage" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-triage']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (builder.value?.apply());
                // @ts-ignore
                [builder,];
            } },
        ...{ class: "qb-triage__filter" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-triage__filter']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "qb-triage-heading",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostQueryBuilder | typeof GhostQueryBuilder} */
    GhostQueryBuilder;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onApply': {} }, ref: "builder", 'aria-labelledby': "qb-triage-heading", fields: (__VLS_unwrap(fields, {})), messages: (__VLS_unwrap(messages, {})), defaultExpression: (__VLS_unwrap(urgent, {})), applyDefault: true,
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onApply': {} },
        ref: "builder",
        'aria-labelledby': "qb-triage-heading",
        fields: (__VLS_unwrap(fields, {})),
        messages: (__VLS_unwrap(messages, {})),
        defaultExpression: (__VLS_unwrap(urgent, {})),
        applyDefault: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.apply} */
        onApply: (onApply),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { value: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [slot] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        if (slot.fieldId === 'assignee') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...{ onInput: (...[$event]) => {
                        void $event;
                        if (!(slot.fieldId === 'assignee'))
                            throw 0;
                        return (onPersonInput(slot, $event));
                        // @ts-ignore
                        [fields, messages, urgent,];
                    } },
                ...{ 'onVue:unmounted': (...[$event]) => {
                        void $event;
                        if (!(slot.fieldId === 'assignee'))
                            throw 0;
                        return (typed.value.delete(slot.rule.id));
                        // @ts-ignore
                        [typed,];
                    } },
                ...(slot.controlProps),
                ...{ class: "qb-triage__person" },
                list: "qb-triage-people",
                autocomplete: "off",
                value: (personText(slot)),
            });
            /** @type {__VLS_StyleScopedClasses['qb-triage__person']} */ ;
        }
        else {
            const __VLS_9 = (slot.DefaultEditor);
            // @ts-ignore
            const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            }));
            const __VLS_11 = __VLS_10({}, ...__VLS_functionalComponentArgsRest(__VLS_10));
        }
        // @ts-ignore
        [];
    }
    {
        const { actions: __VLS_14 } = __VLS_nonNull(__VLS_3.slots);
        const [{ reset, dirty, applied, appliedIssues }] = __VLS_vSlot(__VLS_nonNull(__VLS_14));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-triage__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-triage__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            type: "submit",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (dirty && resetDraft(reset));
                    // @ts-ignore
                    [];
                } },
            type: "button",
            'aria-disabled': (dirty ? undefined : 'true'),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (save(applied));
                    // @ts-ignore
                    [];
                } },
            type: "button",
            disabled: (applied === null || appliedIssues.length > 0),
        });
        (dirty ? 'Save applied filter' : 'Save filter');
        if (appliedIssues.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "qb-triage__note" },
            });
            /** @type {__VLS_StyleScopedClasses['qb-triage__note']} */ ;
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.datalist, __VLS_intrinsics.datalist)({
        id: "qb-triage-people",
    });
    const __VLS_15 = __VLS_tryAsConstant((__VLS_unwrap(people, {})));
    for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.option)({
            key: (person),
            value: (person),
        });
        // @ts-ignore
        [people,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        'aria-labelledby': "qb-triage-saved-heading",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: "qb-triage-saved-heading",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "qb-triage__saved" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-triage__saved']} */ ;
    const __VLS_16 = __VLS_tryAsConstant((__VLS_unwrap(savedFilters, {})));
    for (const [filter] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (filter.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (filter.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (open(filter));
                    // @ts-ignore
                    [savedFilters,];
                } },
            type: "button",
        });
        let __VLS_17;
        /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
        GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        }));
        const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
        var __VLS_20;
        const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
        (filter.name);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "qb-triage__note" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['qb-triage__note']} */ ;
    (__VLS_unwrap(message, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-triage__results" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-triage__results']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: "qb-triage-results-heading",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "qb-triage__note" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['qb-triage__note']} */ ;
    (resultsSummary());
    if (results.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-triage__scroll" },
            role: "region",
            'aria-labelledby': "qb-triage-results-heading",
            'aria-busy': (loadingRevision.value !== null),
            tabindex: "0",
        });
        /** @type {__VLS_StyleScopedClasses['qb-triage__scroll']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
            ...{ class: "qb-triage__table" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-triage__table']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "col",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "col",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "col",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "col",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "col",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "col",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
        const __VLS_23 = __VLS_tryAsConstant((rows()));
        for (const [issue] of __VLS_vFor(__VLS_nonNull(__VLS_23))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                key: (issue.id),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                scope: "row",
            });
            (issue.id);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (issue.title);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (optionLabel('status', issue.status));
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (optionLabel('priority', issue.priority));
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (display(issue.overdue));
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (display(issue.assignee));
            // @ts-ignore
            [message, results, loadingRevision,];
        }
        if (rows().length === 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                colspan: "6",
            });
        }
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
