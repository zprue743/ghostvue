import '@ghostvue/themes/recipes/query-builder.css';
import { defineComponent, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch, } from 'vue';
import { CalendarDate, GhostBadge, GhostButton, GhostCard, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, GhostInput, GhostNumberInput, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, GhostTable, GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, parseDate, } from '@ghostvue/themes';
import { defineQueryFields, GhostQueryBuilder, } from '@ghostvue/vue';
/*
 * A themed release-blocker report for the Tideline platform team. The
 * builder is the headless GhostQueryBuilder: @ghostvue/themes has no query
 * builder recipe yet. Every value editor is a themed part rendered in the
 * `value` slot, and the toolbar and results are themed parts. Inside
 * `.ghost-themed-scope` the builder's own Field and Operator selects, Add and
 * Remove buttons, radios and NOT checkbox pick up their recipes, so the CSS
 * at the end of this file only lays the builder out.
 */
const fields = defineQueryFields([
    {
        id: 'status',
        label: 'Status',
        type: 'choice',
        operators: ['is', 'isNot'],
        options: [
            { value: 'open', label: 'Open' },
            { value: 'inProgress', label: 'In progress' },
            { value: 'closed', label: 'Closed' },
        ],
    },
    {
        id: 'priority',
        label: 'Priority',
        type: 'choice',
        operators: ['is', 'isNot'],
        options: [
            { value: 'urgent', label: 'Urgent' },
            { value: 'high', label: 'High' },
            { value: 'normal', label: 'Normal' },
            { value: 'low', label: 'Low' },
        ],
    },
    {
        id: 'customerReported',
        label: 'Customer reported',
        type: 'boolean',
        operators: ['is'],
    },
    {
        id: 'title',
        label: 'Title',
        type: 'text',
        operators: ['contains', 'notContains', 'startsWith', 'equals'],
    },
    {
        id: 'estimate',
        label: 'Estimate (points)',
        type: 'number',
        min: 0,
        max: 40,
        operators: [
            'lessThanOrEqual',
            'greaterThanOrEqual',
            'equals',
            'lessThan',
            'greaterThan',
        ],
    },
    {
        id: 'dueDate',
        label: 'Due date',
        type: 'date',
        operators: ['before', 'after', 'on'],
    },
]);
const issues = [
    {
        key: 'TL-201',
        title: 'Rollback skips the last config change',
        status: 'open',
        priority: 'urgent',
        customerReported: true,
        estimate: 5,
        dueDate: '2026-12-03',
    },
    {
        key: 'TL-202',
        title: 'Deploy log viewer crashes on long builds',
        status: 'open',
        priority: 'high',
        customerReported: false,
        estimate: 3,
        dueDate: '2026-12-18',
    },
    {
        key: 'TL-203',
        title: 'Usage alerts never clear after failover',
        status: 'inProgress',
        priority: 'high',
        customerReported: true,
        estimate: 2,
        dueDate: '2026-11-30',
    },
    {
        key: 'TL-204',
        title: 'Status badges lack contrast in dark mode',
        status: 'open',
        priority: 'low',
        customerReported: false,
        estimate: 1,
        dueDate: '2027-01-15',
    },
    {
        key: 'TL-205',
        title: 'Sign-in loops after a password reset',
        status: 'open',
        priority: 'urgent',
        customerReported: false,
        estimate: 8,
        dueDate: '2026-12-09',
    },
    {
        key: 'TL-206',
        title: 'Search ignores accented workspace names',
        status: 'closed',
        priority: 'normal',
        customerReported: false,
        estimate: 2,
        dueDate: '2026-11-20',
    },
];
// Status is not Closed AND Estimate ≤ 5 AND Due before 2026-12-31
// AND (Priority is Urgent OR Customer reported is Yes OR Title contains "crash").
const releaseBlockers = {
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
                operator: 'isNot',
                value: 'closed',
            },
            {
                kind: 'rule',
                id: 'r-estimate',
                field: 'estimate',
                operator: 'lessThanOrEqual',
                value: 5,
            },
            {
                kind: 'rule',
                id: 'r-due',
                field: 'dueDate',
                operator: 'before',
                value: '2026-12-31',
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
                        value: 'urgent',
                    },
                    {
                        kind: 'rule',
                        id: 'r-reported',
                        field: 'customerReported',
                        operator: 'is',
                        value: true,
                    },
                    {
                        kind: 'rule',
                        id: 'r-title',
                        field: 'title',
                        operator: 'contains',
                        value: 'crash',
                    },
                ],
            },
        ],
    },
};
/* ---------------------------------------------------------------------------
 * Example code, not a GhostVue API: a local matcher for this example's
 * operators, following the guide's matching rules. Text compares
 * case-insensitively; ISO dates compare as calendar dates.
 * ------------------------------------------------------------------------- */
function matchGroup(group, issue) {
    const results = group.children.map((child) => child.kind === 'group' ? matchGroup(child, issue) : matchRule(child, issue));
    // An empty root matches every issue, whatever its combinator.
    const matched = results.length === 0 ||
        (group.combinator === 'and'
            ? results.every(Boolean)
            : results.some(Boolean));
    return group.not ? !matched : matched;
}
function matchRule(rule, issue) {
    const actual = issue[rule.field];
    const text = (value) => typeof value === 'string' ? value.toLowerCase() : '';
    switch (rule.operator) {
        case 'is':
        case 'on':
            return actual === rule.value;
        case 'isNot':
            return actual !== rule.value;
        case 'contains':
            return text(actual).includes(text(rule.value));
        case 'notContains':
            return !text(actual).includes(text(rule.value));
        case 'startsWith':
            return text(actual).startsWith(text(rule.value));
        case 'equals':
            return typeof rule.value === 'string'
                ? text(actual) === text(rule.value)
                : actual === rule.value;
        case 'before':
            return typeof actual === 'string' && actual < rule.value;
        case 'after':
            return typeof actual === 'string' && actual > rule.value;
        case 'lessThan':
            return typeof actual === 'number' && actual < rule.value;
        case 'lessThanOrEqual':
            return typeof actual === 'number' && actual <= rule.value;
        case 'greaterThan':
            return typeof actual === 'number' && actual > rule.value;
        case 'greaterThanOrEqual':
            return typeof actual === 'number' && actual >= rule.value;
        default:
            // Operators this schema does not offer never match.
            return false;
    }
}
/* ---------------------------------------------------------------------------
 * Applied results. Only a successful Apply replaces them, so the table keeps
 * showing the last applied filter while the draft changes.
 * ------------------------------------------------------------------------- */
const builder = useTemplateRef('builder');
const results = shallowRef(null);
const savedMessage = ref('');
let savedCount = 0;
function showResults(expression, revision) {
    results.value = {
        revision,
        rows: issues.filter((issue) => matchGroup(expression.root, issue)),
    };
}
function onApply({ expression, revision }) {
    showResults(expression, revision);
}
// `apply-default` applies the saved filter at revision 1 without an event.
onMounted(() => {
    const current = builder.value;
    if (current?.applied)
        showResults(current.applied, current.revision);
});
/* Save stores the applied filter, never the draft. An app would persist it. */
function save(applied) {
    if (!applied)
        return;
    savedCount += 1;
    savedMessage.value = `Saved the applied filter as “Report filter ${String(savedCount)}”.`;
}
const statusLabels = {
    open: 'Open',
    inProgress: 'In progress',
    closed: 'Closed',
};
const statusTones = {
    open: 'accent',
    inProgress: 'warning',
    closed: 'neutral',
};
const priorityLabels = {
    urgent: 'Urgent',
    high: 'High',
    normal: 'Normal',
    low: 'Low',
};
const priorityTones = {
    urgent: 'danger',
    high: 'warning',
    normal: 'neutral',
    low: 'neutral',
};
function resultSummary() {
    if (!results.value)
        return '';
    const count = results.value.rows.length;
    const matches = count === 1 ? '1 issue matches' : `${String(count)} issues match`;
    return `Revision ${String(results.value.revision)}: ${matches}.`;
}
/* ---------------------------------------------------------------------------
 * Themed value editors. Each binds the slot's control props: the `id` a
 * failed Apply focuses, the visible "Value" label and, while an issue is
 * shown, `aria-invalid` and the issue's description. A cleared control
 * removes the value instead of storing "" or 0.
 * ------------------------------------------------------------------------- */
function onChoice(slot, picked) {
    // Look the option up so only this field's own values are proposed. The two
    // fields have different values, so each branch has its own type.
    if (slot.fieldId === 'status') {
        slot.setValue(slot.field.options.find((o) => o.value === picked)?.value);
    }
    else {
        slot.setValue(slot.field.options.find((o) => o.value === picked)?.value);
    }
}
function yesNo(value) {
    if (value === true)
        return 'yes';
    if (value === false)
        return 'no';
    return undefined;
}
function toPickerDate(value) {
    if (typeof value !== 'string')
        return null;
    try {
        return parseDate(value);
    }
    catch {
        // A restored value that is not a date shows as empty until replaced.
        return null;
    }
}
function fromPickerDate(value) {
    return value instanceof CalendarDate ? value.toString() : undefined;
}
/** The picker's own error explains uncommitted text; '' uses the builder's message. */
function pendingMessage(pending, errors) {
    if (!pending)
        return null;
    return (errors.find((error) => error.code !== 'external-invalid')?.message ?? '');
}
/*
 * Date picker slot state is only readable while rendering, and a render must
 * not call setPending. This renderless child watches the picker's pending
 * text and reports it, so Apply is blocked while a half-typed date is not in
 * the draft. It sends `null` on unmount only after it sent a message.
 */
const ReportPending = defineComponent({
    props: {
        message: { type: String, default: null },
        report: {
            type: Function,
            required: true,
        },
    },
    setup(props) {
        let sent = false;
        watch(() => props.message, (message) => {
            if (message === null && !sent)
                return;
            sent = message !== null;
            props.report(message);
        }, { immediate: true });
        onBeforeUnmount(() => {
            if (sent)
                props.report(null);
        });
        return () => null;
    },
});
// A fixed "today" keeps the calendar the same on every visit.
const today = new CalendarDate(2026, 12, 6);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(builder, {});
    __VLS_withDotValue(results, {});
    __VLS_withDotValue(statusTones, {});
    __VLS_withDotValue(statusLabels, {});
    __VLS_withDotValue(priorityTones, {});
    __VLS_withDotValue(priorityLabels, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-report ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-report']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "qb-report-heading",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "qb-report-heading",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-report__header" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-report__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "qb-report-heading",
            ...{ class: "qb-report__title" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-report__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "qb-report__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-report__meta']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (builder.value?.apply());
                // @ts-ignore
                [builder,];
            } },
    });
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostQueryBuilder | typeof GhostQueryBuilder} */
    GhostQueryBuilder;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        ...{ 'onApply': {} }, ref: "builder", 'aria-labelledby': "qb-report-heading", fields: (__VLS_unwrap(fields, {})), defaultExpression: (__VLS_unwrap(releaseBlockers, {})), applyDefault: true,
    }));
    const __VLS_9 = __VLS_8({
        ...{ 'onApply': {} },
        ref: "builder",
        'aria-labelledby': "qb-report-heading",
        fields: (__VLS_unwrap(fields, {})),
        defaultExpression: (__VLS_unwrap(releaseBlockers, {})),
        applyDefault: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    let __VLS_12;
    const __VLS_13 = {
        /** @type {typeof __VLS_12.apply} */
        onApply: (onApply),
    };
    void __VLS_13;
    var __VLS_10;
    var __VLS_11;
    const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
    {
        const { value: __VLS_15 } = __VLS_nonNull(__VLS_10.slots);
        const [slot] = __VLS_vSlot(__VLS_nonNull(__VLS_15));
        if (slot.fieldId === 'status' || slot.fieldId === 'priority') {
            let __VLS_16;
            /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
            GhostSelect;
            // @ts-ignore
            const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, modelValue: (typeof slot.value === 'string' ? slot.value : undefined), disabled: (slot.controlProps.disabled), invalid: (slot.controlProps['aria-invalid'] === 'true'), placeholder: "Choose a value",
            }));
            const __VLS_18 = __VLS_17({
                ...{ 'onUpdate:modelValue': {} },
                modelValue: (typeof slot.value === 'string' ? slot.value : undefined),
                disabled: (slot.controlProps.disabled),
                invalid: (slot.controlProps['aria-invalid'] === 'true'),
                placeholder: "Choose a value",
            }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            let __VLS_21;
            const __VLS_22 = {
                /** @type {typeof __VLS_21.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!(slot.fieldId === 'status' || slot.fieldId === 'priority'))
                        throw 0;
                    return (onChoice(slot, $event));
                    // @ts-ignore
                    [fields, releaseBlockers,];
                },
            };
            void __VLS_22;
            var __VLS_19;
            var __VLS_20;
            const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
            let __VLS_24;
            /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
            GhostSelectTrigger;
            // @ts-ignore
            const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
                // @ts-ignore
                id: (slot.controlProps.id), 'aria-labelledby': (slot.controlProps['aria-labelledby']), 'aria-describedby': (slot.controlProps['aria-describedby']), block: true,
            }));
            const __VLS_26 = __VLS_25({
                id: (slot.controlProps.id),
                'aria-labelledby': (slot.controlProps['aria-labelledby']),
                'aria-describedby': (slot.controlProps['aria-describedby']),
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_25));
            var __VLS_27;
            const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
            let __VLS_30;
            /** @ts-ignore @type { | typeof GhostSelectValue} */
            GhostSelectValue;
            // @ts-ignore
            const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            }));
            const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
            // @ts-ignore
            [];
            let __VLS_35;
            /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
            GhostSelectContent;
            // @ts-ignore
            const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
                // @ts-ignore
                offset: (6),
            }));
            const __VLS_37 = __VLS_36({
                offset: (6),
            }, ...__VLS_functionalComponentArgsRest(__VLS_36));
            var __VLS_38;
            const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
            const __VLS_41 = __VLS_tryAsConstant((slot.field.options));
            for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_41))) {
                let __VLS_42;
                /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
                GhostSelectOption;
                // @ts-ignore
                const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
                    // @ts-ignore
                    key: (option.value), value: (option.value),
                }));
                const __VLS_44 = __VLS_43({
                    key: (option.value),
                    value: (option.value),
                }, ...__VLS_functionalComponentArgsRest(__VLS_43));
                var __VLS_45;
                const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
                (option.label);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        else if (slot.fieldId === 'customerReported') {
            let __VLS_48;
            /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
            GhostSelect;
            // @ts-ignore
            const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, modelValue: (yesNo(slot.value)), disabled: (slot.controlProps.disabled), invalid: (slot.controlProps['aria-invalid'] === 'true'), placeholder: "Yes or no",
            }));
            const __VLS_50 = __VLS_49({
                ...{ 'onUpdate:modelValue': {} },
                modelValue: (yesNo(slot.value)),
                disabled: (slot.controlProps.disabled),
                invalid: (slot.controlProps['aria-invalid'] === 'true'),
                placeholder: "Yes or no",
            }, ...__VLS_functionalComponentArgsRest(__VLS_49));
            let __VLS_53;
            const __VLS_54 = {
                /** @type {typeof __VLS_53.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!!(slot.fieldId === 'status' || slot.fieldId === 'priority'))
                        throw 0;
                    if (!(slot.fieldId === 'customerReported'))
                        throw 0;
                    return (slot.setValue($event === 'yes' ? true : $event === 'no' ? false : undefined));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_54;
            var __VLS_51;
            var __VLS_52;
            const { default: __VLS_55 } = __VLS_nonNull(__VLS_51.slots);
            let __VLS_56;
            /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
            GhostSelectTrigger;
            // @ts-ignore
            const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
                // @ts-ignore
                id: (slot.controlProps.id), 'aria-labelledby': (slot.controlProps['aria-labelledby']), 'aria-describedby': (slot.controlProps['aria-describedby']), block: true,
            }));
            const __VLS_58 = __VLS_57({
                id: (slot.controlProps.id),
                'aria-labelledby': (slot.controlProps['aria-labelledby']),
                'aria-describedby': (slot.controlProps['aria-describedby']),
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_57));
            var __VLS_59;
            const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
            let __VLS_62;
            /** @ts-ignore @type { | typeof GhostSelectValue} */
            GhostSelectValue;
            // @ts-ignore
            const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
            // @ts-ignore
            }));
            const __VLS_64 = __VLS_63({}, ...__VLS_functionalComponentArgsRest(__VLS_63));
            // @ts-ignore
            [];
            let __VLS_67;
            /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
            GhostSelectContent;
            // @ts-ignore
            const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
                // @ts-ignore
                offset: (6),
            }));
            const __VLS_69 = __VLS_68({
                offset: (6),
            }, ...__VLS_functionalComponentArgsRest(__VLS_68));
            var __VLS_70;
            const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
            let __VLS_73;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
                // @ts-ignore
                value: "yes",
            }));
            const __VLS_75 = __VLS_74({
                value: "yes",
            }, ...__VLS_functionalComponentArgsRest(__VLS_74));
            var __VLS_76;
            const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
            // @ts-ignore
            [];
            let __VLS_79;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
                // @ts-ignore
                value: "no",
            }));
            const __VLS_81 = __VLS_80({
                value: "no",
            }, ...__VLS_functionalComponentArgsRest(__VLS_80));
            var __VLS_82;
            const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        else if (slot.fieldId === 'title') {
            let __VLS_85;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ...(slot.controlProps), modelValue: (typeof slot.value === 'string' ? slot.value : ''), invalid: (slot.controlProps['aria-invalid'] === 'true'), block: true,
            }));
            const __VLS_87 = __VLS_86({
                ...{ 'onUpdate:modelValue': {} },
                ...(slot.controlProps),
                modelValue: (typeof slot.value === 'string' ? slot.value : ''),
                invalid: (slot.controlProps['aria-invalid'] === 'true'),
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_86));
            let __VLS_90;
            const __VLS_91 = {
                /** @type {typeof __VLS_90.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!!(slot.fieldId === 'status' || slot.fieldId === 'priority'))
                        throw 0;
                    if (!!(slot.fieldId === 'customerReported'))
                        throw 0;
                    if (!(slot.fieldId === 'title'))
                        throw 0;
                    return (slot.setValue($event || undefined));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_91;
            var __VLS_88;
            var __VLS_89;
        }
        else if (slot.fieldId === 'estimate') {
            let __VLS_92;
            /** @ts-ignore @type { | typeof GhostNumberInput} */
            GhostNumberInput;
            // @ts-ignore
            const __VLS_93 = __VLS_asFunctionalComponent1(__VLS_92, new __VLS_92({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ...(slot.controlProps), modelValue: (typeof slot.value === 'number' ? slot.value : null), min: (slot.field.min), max: (slot.field.max), invalid: (slot.controlProps['aria-invalid'] === 'true'), block: true, decrementLabel: "Decrease estimate", incrementLabel: "Increase estimate",
            }));
            const __VLS_94 = __VLS_93({
                ...{ 'onUpdate:modelValue': {} },
                ...(slot.controlProps),
                modelValue: (typeof slot.value === 'number' ? slot.value : null),
                min: (slot.field.min),
                max: (slot.field.max),
                invalid: (slot.controlProps['aria-invalid'] === 'true'),
                block: true,
                decrementLabel: "Decrease estimate",
                incrementLabel: "Increase estimate",
            }, ...__VLS_functionalComponentArgsRest(__VLS_93));
            let __VLS_97;
            const __VLS_98 = {
                /** @type {typeof __VLS_97.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!!(slot.fieldId === 'status' || slot.fieldId === 'priority'))
                        throw 0;
                    if (!!(slot.fieldId === 'customerReported'))
                        throw 0;
                    if (!!(slot.fieldId === 'title'))
                        throw 0;
                    if (!(slot.fieldId === 'estimate'))
                        throw 0;
                    return (slot.setValue($event ?? undefined));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_98;
            var __VLS_95;
            var __VLS_96;
        }
        else if (slot.fieldId === 'dueDate') {
            let __VLS_99;
            /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
            GhostDatePicker;
            // @ts-ignore
            const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, modelValue: (toPickerDate(slot.value)), disabled: (slot.controlProps.disabled), invalid: (slot.controlProps['aria-invalid'] === 'true'), today: (__VLS_unwrap(today, {})),
            }));
            const __VLS_101 = __VLS_100({
                ...{ 'onUpdate:modelValue': {} },
                modelValue: (toPickerDate(slot.value)),
                disabled: (slot.controlProps.disabled),
                invalid: (slot.controlProps['aria-invalid'] === 'true'),
                today: (__VLS_unwrap(today, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_100));
            let __VLS_104;
            const __VLS_105 = {
                /** @type {typeof __VLS_104.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!!(slot.fieldId === 'status' || slot.fieldId === 'priority'))
                        throw 0;
                    if (!!(slot.fieldId === 'customerReported'))
                        throw 0;
                    if (!!(slot.fieldId === 'title'))
                        throw 0;
                    if (!!(slot.fieldId === 'estimate'))
                        throw 0;
                    if (!(slot.fieldId === 'dueDate'))
                        throw 0;
                    return (slot.setValue(fromPickerDate($event)));
                    // @ts-ignore
                    [today,];
                },
            };
            void __VLS_105;
            var __VLS_102;
            var __VLS_103;
            {
                const { default: __VLS_106 } = __VLS_nonNull(__VLS_102.slots);
                const [{ pending, errors }] = __VLS_vSlot(__VLS_nonNull(__VLS_106));
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "qb-report__date" },
                });
                /** @type {__VLS_StyleScopedClasses['qb-report__date']} */ ;
                let __VLS_107;
                /** @ts-ignore @type { | typeof GhostDatePickerInput} */
                GhostDatePickerInput;
                // @ts-ignore
                const __VLS_108 = __VLS_asFunctionalComponent1(__VLS_107, new __VLS_107({
                    // @ts-ignore
                    id: (slot.controlProps.id), 'aria-labelledby': (slot.controlProps['aria-labelledby']), 'aria-describedby': (slot.controlProps['aria-describedby']),
                }));
                const __VLS_109 = __VLS_108({
                    id: (slot.controlProps.id),
                    'aria-labelledby': (slot.controlProps['aria-labelledby']),
                    'aria-describedby': (slot.controlProps['aria-describedby']),
                }, ...__VLS_functionalComponentArgsRest(__VLS_108));
                let __VLS_112;
                /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
                GhostDatePickerTrigger;
                // @ts-ignore
                const __VLS_113 = __VLS_asFunctionalComponent1(__VLS_112, new __VLS_112({
                // @ts-ignore
                }));
                const __VLS_114 = __VLS_113({}, ...__VLS_functionalComponentArgsRest(__VLS_113));
                let __VLS_117;
                /** @ts-ignore @type { | typeof GhostDatePickerContent} */
                GhostDatePickerContent;
                // @ts-ignore
                const __VLS_118 = __VLS_asFunctionalComponent1(__VLS_117, new __VLS_117({
                // @ts-ignore
                }));
                const __VLS_119 = __VLS_118({}, ...__VLS_functionalComponentArgsRest(__VLS_118));
                let __VLS_122;
                /** @ts-ignore @type { | typeof ReportPending} */
                ReportPending;
                // @ts-ignore
                const __VLS_123 = __VLS_asFunctionalComponent1(__VLS_122, new __VLS_122({
                    // @ts-ignore
                    message: (pendingMessage(pending, errors)), report: (slot.setPending),
                }));
                const __VLS_124 = __VLS_123({
                    message: (pendingMessage(pending, errors)),
                    report: (slot.setPending),
                }, ...__VLS_functionalComponentArgsRest(__VLS_123));
                // @ts-ignore
                [];
            }
        }
        // @ts-ignore
        [];
    }
    {
        const { actions: __VLS_127 } = __VLS_nonNull(__VLS_10.slots);
        const [{ reset, dirty, applied, appliedIssues }] = __VLS_vSlot(__VLS_nonNull(__VLS_127));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-report__toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-report__toolbar']} */ ;
        let __VLS_128;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_129 = __VLS_asFunctionalComponent1(__VLS_128, new __VLS_128({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_130 = __VLS_129({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_129));
        var __VLS_131;
        const { default: __VLS_133 } = __VLS_nonNull(__VLS_131.slots);
        // @ts-ignore
        [];
        let __VLS_134;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_135 = __VLS_asFunctionalComponent1(__VLS_134, new __VLS_134({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "outline", tone: "neutral", disabled: (applied === null || appliedIssues.length > 0),
        }));
        const __VLS_136 = __VLS_135({
            ...{ 'onClick': {} },
            variant: "outline",
            tone: "neutral",
            disabled: (applied === null || appliedIssues.length > 0),
        }, ...__VLS_functionalComponentArgsRest(__VLS_135));
        let __VLS_139;
        const __VLS_140 = {
            /** @type {typeof __VLS_139.click} */
            onClick: (...[$event]) => {
                void $event;
                return (save(applied));
                // @ts-ignore
                [];
            },
        };
        void __VLS_140;
        var __VLS_137;
        var __VLS_138;
        const { default: __VLS_141 } = __VLS_nonNull(__VLS_137.slots);
        (dirty ? 'Save applied filter' : 'Save filter');
        // @ts-ignore
        [];
        let __VLS_142;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_143 = __VLS_asFunctionalComponent1(__VLS_142, new __VLS_142({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", 'aria-disabled': (dirty ? undefined : 'true'),
        }));
        const __VLS_144 = __VLS_143({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
            'aria-disabled': (dirty ? undefined : 'true'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_143));
        let __VLS_147;
        const __VLS_148 = {
            /** @type {typeof __VLS_147.click} */
            onClick: (...[$event]) => {
                void $event;
                return (dirty && reset());
                // @ts-ignore
                [];
            },
        };
        void __VLS_148;
        var __VLS_145;
        var __VLS_146;
        const { default: __VLS_149 } = __VLS_nonNull(__VLS_145.slots);
        // @ts-ignore
        [];
        if (dirty) {
            let __VLS_150;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_151 = __VLS_asFunctionalComponent1(__VLS_150, new __VLS_150({
                // @ts-ignore
                tone: "warning", variant: "soft",
            }));
            const __VLS_152 = __VLS_151({
                tone: "warning",
                variant: "soft",
            }, ...__VLS_functionalComponentArgsRest(__VLS_151));
            var __VLS_153;
            const { default: __VLS_155 } = __VLS_nonNull(__VLS_153.slots);
            // @ts-ignore
            [];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "qb-report__note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['qb-report__note']} */ ;
        (__VLS_unwrap(savedMessage, {}));
        // @ts-ignore
        [savedMessage,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_156;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_157 = __VLS_asFunctionalComponent1(__VLS_156, new __VLS_156({
        // @ts-ignore
        as: "section", 'aria-labelledby': "qb-report-results-heading",
    }));
    const __VLS_158 = __VLS_157({
        as: "section",
        'aria-labelledby': "qb-report-results-heading",
    }, ...__VLS_functionalComponentArgsRest(__VLS_157));
    var __VLS_159;
    const { default: __VLS_161 } = __VLS_nonNull(__VLS_159.slots);
    {
        const { header: __VLS_162 } = __VLS_nonNull(__VLS_159.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-report__header" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-report__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: "qb-report-results-heading",
            ...{ class: "qb-report__title" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-report__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "qb-report__note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['qb-report__note']} */ ;
        (resultSummary());
        // @ts-ignore
        [];
    }
    if (results.value) {
        let __VLS_163;
        /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
        GhostTable;
        // @ts-ignore
        const __VLS_164 = __VLS_asFunctionalComponent1(__VLS_163, new __VLS_163({
            // @ts-ignore
            containHorizontal: true, scrollLabel: "Matching issues table",
        }));
        const __VLS_165 = __VLS_164({
            containHorizontal: true,
            scrollLabel: "Matching issues table",
        }, ...__VLS_functionalComponentArgsRest(__VLS_164));
        var __VLS_166;
        const { default: __VLS_168 } = __VLS_nonNull(__VLS_166.slots);
        let __VLS_169;
        /** @ts-ignore @type { | typeof GhostTableHead | typeof GhostTableHead} */
        GhostTableHead;
        // @ts-ignore
        const __VLS_170 = __VLS_asFunctionalComponent1(__VLS_169, new __VLS_169({
        // @ts-ignore
        }));
        const __VLS_171 = __VLS_170({}, ...__VLS_functionalComponentArgsRest(__VLS_170));
        var __VLS_172;
        const { default: __VLS_174 } = __VLS_nonNull(__VLS_172.slots);
        let __VLS_175;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_176 = __VLS_asFunctionalComponent1(__VLS_175, new __VLS_175({
        // @ts-ignore
        }));
        const __VLS_177 = __VLS_176({}, ...__VLS_functionalComponentArgsRest(__VLS_176));
        var __VLS_178;
        const { default: __VLS_180 } = __VLS_nonNull(__VLS_178.slots);
        let __VLS_181;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_182 = __VLS_asFunctionalComponent1(__VLS_181, new __VLS_181({
            // @ts-ignore
            scope: "col",
        }));
        const __VLS_183 = __VLS_182({
            scope: "col",
        }, ...__VLS_functionalComponentArgsRest(__VLS_182));
        var __VLS_184;
        const { default: __VLS_186 } = __VLS_nonNull(__VLS_184.slots);
        // @ts-ignore
        [results,];
        let __VLS_187;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_188 = __VLS_asFunctionalComponent1(__VLS_187, new __VLS_187({
            // @ts-ignore
            scope: "col",
        }));
        const __VLS_189 = __VLS_188({
            scope: "col",
        }, ...__VLS_functionalComponentArgsRest(__VLS_188));
        var __VLS_190;
        const { default: __VLS_192 } = __VLS_nonNull(__VLS_190.slots);
        // @ts-ignore
        [];
        let __VLS_193;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_194 = __VLS_asFunctionalComponent1(__VLS_193, new __VLS_193({
            // @ts-ignore
            scope: "col",
        }));
        const __VLS_195 = __VLS_194({
            scope: "col",
        }, ...__VLS_functionalComponentArgsRest(__VLS_194));
        var __VLS_196;
        const { default: __VLS_198 } = __VLS_nonNull(__VLS_196.slots);
        // @ts-ignore
        [];
        let __VLS_199;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_200 = __VLS_asFunctionalComponent1(__VLS_199, new __VLS_199({
            // @ts-ignore
            scope: "col",
        }));
        const __VLS_201 = __VLS_200({
            scope: "col",
        }, ...__VLS_functionalComponentArgsRest(__VLS_200));
        var __VLS_202;
        const { default: __VLS_204 } = __VLS_nonNull(__VLS_202.slots);
        // @ts-ignore
        [];
        let __VLS_205;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_206 = __VLS_asFunctionalComponent1(__VLS_205, new __VLS_205({
            // @ts-ignore
            scope: "col",
        }));
        const __VLS_207 = __VLS_206({
            scope: "col",
        }, ...__VLS_functionalComponentArgsRest(__VLS_206));
        var __VLS_208;
        const { default: __VLS_210 } = __VLS_nonNull(__VLS_208.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_211;
        /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
        GhostTableBody;
        // @ts-ignore
        const __VLS_212 = __VLS_asFunctionalComponent1(__VLS_211, new __VLS_211({
        // @ts-ignore
        }));
        const __VLS_213 = __VLS_212({}, ...__VLS_functionalComponentArgsRest(__VLS_212));
        var __VLS_214;
        const { default: __VLS_216 } = __VLS_nonNull(__VLS_214.slots);
        const __VLS_217 = __VLS_tryAsConstant((results.value.rows));
        for (const [issue] of __VLS_vFor(__VLS_nonNull(__VLS_217))) {
            let __VLS_218;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_219 = __VLS_asFunctionalComponent1(__VLS_218, new __VLS_218({
                // @ts-ignore
                key: (issue.key),
            }));
            const __VLS_220 = __VLS_219({
                key: (issue.key),
            }, ...__VLS_functionalComponentArgsRest(__VLS_219));
            var __VLS_221;
            const { default: __VLS_223 } = __VLS_nonNull(__VLS_221.slots);
            let __VLS_224;
            /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
            GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_225 = __VLS_asFunctionalComponent1(__VLS_224, new __VLS_224({
                // @ts-ignore
                scope: "row", ...{ class: "qb-report__key" },
            }));
            const __VLS_226 = __VLS_225({
                scope: "row",
                ...{ class: "qb-report__key" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_225));
            /** @type {__VLS_StyleScopedClasses['qb-report__key']} */ ;
            var __VLS_227;
            const { default: __VLS_229 } = __VLS_nonNull(__VLS_227.slots);
            (issue.key);
            // @ts-ignore
            [results,];
            let __VLS_230;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_231 = __VLS_asFunctionalComponent1(__VLS_230, new __VLS_230({
            // @ts-ignore
            }));
            const __VLS_232 = __VLS_231({}, ...__VLS_functionalComponentArgsRest(__VLS_231));
            var __VLS_233;
            const { default: __VLS_235 } = __VLS_nonNull(__VLS_233.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "qb-report__issue" },
            });
            /** @type {__VLS_StyleScopedClasses['qb-report__issue']} */ ;
            (issue.title);
            if (issue.customerReported) {
                let __VLS_236;
                /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
                GhostBadge;
                // @ts-ignore
                const __VLS_237 = __VLS_asFunctionalComponent1(__VLS_236, new __VLS_236({
                    // @ts-ignore
                    tone: "accent", variant: "outline",
                }));
                const __VLS_238 = __VLS_237({
                    tone: "accent",
                    variant: "outline",
                }, ...__VLS_functionalComponentArgsRest(__VLS_237));
                var __VLS_239;
                const { default: __VLS_241 } = __VLS_nonNull(__VLS_239.slots);
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            let __VLS_242;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_243 = __VLS_asFunctionalComponent1(__VLS_242, new __VLS_242({
            // @ts-ignore
            }));
            const __VLS_244 = __VLS_243({}, ...__VLS_functionalComponentArgsRest(__VLS_243));
            var __VLS_245;
            const { default: __VLS_247 } = __VLS_nonNull(__VLS_245.slots);
            let __VLS_248;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_249 = __VLS_asFunctionalComponent1(__VLS_248, new __VLS_248({
                // @ts-ignore
                tone: (statusTones.value[issue.status]), variant: "soft",
            }));
            const __VLS_250 = __VLS_249({
                tone: (statusTones.value[issue.status]),
                variant: "soft",
            }, ...__VLS_functionalComponentArgsRest(__VLS_249));
            var __VLS_251;
            const { default: __VLS_253 } = __VLS_nonNull(__VLS_251.slots);
            (statusLabels.value[issue.status]);
            // @ts-ignore
            [statusTones, statusLabels,];
            // @ts-ignore
            [];
            let __VLS_254;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_255 = __VLS_asFunctionalComponent1(__VLS_254, new __VLS_254({
            // @ts-ignore
            }));
            const __VLS_256 = __VLS_255({}, ...__VLS_functionalComponentArgsRest(__VLS_255));
            var __VLS_257;
            const { default: __VLS_259 } = __VLS_nonNull(__VLS_257.slots);
            let __VLS_260;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_261 = __VLS_asFunctionalComponent1(__VLS_260, new __VLS_260({
                // @ts-ignore
                tone: (priorityTones.value[issue.priority]), variant: "soft",
            }));
            const __VLS_262 = __VLS_261({
                tone: (priorityTones.value[issue.priority]),
                variant: "soft",
            }, ...__VLS_functionalComponentArgsRest(__VLS_261));
            var __VLS_263;
            const { default: __VLS_265 } = __VLS_nonNull(__VLS_263.slots);
            (priorityLabels.value[issue.priority]);
            // @ts-ignore
            [priorityTones, priorityLabels,];
            // @ts-ignore
            [];
            let __VLS_266;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_267 = __VLS_asFunctionalComponent1(__VLS_266, new __VLS_266({
            // @ts-ignore
            }));
            const __VLS_268 = __VLS_267({}, ...__VLS_functionalComponentArgsRest(__VLS_267));
            var __VLS_269;
            const { default: __VLS_271 } = __VLS_nonNull(__VLS_269.slots);
            (issue.dueDate);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        if (results.value.rows.length === 0) {
            let __VLS_272;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_273 = __VLS_asFunctionalComponent1(__VLS_272, new __VLS_272({
            // @ts-ignore
            }));
            const __VLS_274 = __VLS_273({}, ...__VLS_functionalComponentArgsRest(__VLS_273));
            var __VLS_275;
            const { default: __VLS_277 } = __VLS_nonNull(__VLS_275.slots);
            let __VLS_278;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_279 = __VLS_asFunctionalComponent1(__VLS_278, new __VLS_278({
                // @ts-ignore
                colspan: "5",
            }));
            const __VLS_280 = __VLS_279({
                colspan: "5",
            }, ...__VLS_functionalComponentArgsRest(__VLS_279));
            var __VLS_281;
            const { default: __VLS_283 } = __VLS_nonNull(__VLS_281.slots);
            // @ts-ignore
            [results,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
