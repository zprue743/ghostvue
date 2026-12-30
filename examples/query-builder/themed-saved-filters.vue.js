import '@ghostvue/themes/recipes/query-builder.css';
import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuGroup, GhostDropdownMenuItem, GhostDropdownMenuLabel, GhostDropdownMenuSeparator, GhostDropdownMenuTrigger, GhostInlineAlert, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
import { defineQueryFields, GhostQueryBuilder, matchQueryExpression, resolveQueryPeriod, } from '@ghostvue/vue';
/*
 * Saved filters for the Tideline support queue. Opening one calls
 * `restore(saved, { apply: true })`. A filter saved before Severity was
 * retired opens with that condition marked: Apply is blocked until the user
 * picks another field or removes the condition, and the previous results
 * stay on screen under a themed alert. The builder's own controls and
 * editors (choice, yes/no, number, date) pick up their recipes inside
 * `.ghost-themed-scope`, so the CSS at the end only lays the screen out.
 */
const fields = defineQueryFields([
    {
        id: 'channel',
        label: 'Channel',
        type: 'choice',
        options: [
            { value: 'email', label: 'Email' },
            { value: 'chat', label: 'Chat' },
            { value: 'phone', label: 'Phone' },
        ],
    },
    {
        id: 'plan',
        label: 'Plan',
        type: 'choice',
        options: [
            { value: 'free', label: 'Free' },
            { value: 'team', label: 'Team' },
            { value: 'business', label: 'Business' },
        ],
    },
    { id: 'escalated', label: 'Escalated', type: 'boolean', operators: ['is'] },
    {
        id: 'waitHours',
        label: 'Waiting (hours)',
        type: 'number',
        min: 0,
        operators: ['greaterThanOrEqual', 'lessThan'],
    },
    {
        id: 'replyDue',
        label: 'Reply due',
        type: 'date',
        // `during` exists only on a field that lists it.
        operators: ['during', 'on', 'before', 'after', 'isMissing'],
        periods: ['today', 'tomorrow', 'thisWeek', 'nextWeek'],
    },
    {
        id: 'labels',
        label: 'Labels',
        type: 'choice',
        options: [
            { value: 'access', label: 'Access' },
            { value: 'billing', label: 'Billing' },
            { value: 'bug', label: 'Bug' },
        ],
        // A ticket has a list of labels, so the field takes the list operators
        // and leaves out those that compare a single value.
        operators: ['includesAny', 'includesAll', 'includesNone'],
    },
    // Replaced by Plan. Kept so saved filters that use it stay readable.
    {
        id: 'severity',
        label: 'Severity',
        type: 'choice',
        retired: true,
        options: [],
    },
]);
const tickets = [
    {
        key: 'SUP-410',
        subject: 'Invoice INV-1048 downloads as an empty PDF',
        workspace: 'Northstar Studio',
        channel: 'email',
        plan: 'business',
        escalated: true,
        waitHours: 30,
        replyDue: '2026-12-28',
        labels: ['billing', 'bug'],
    },
    {
        key: 'SUP-411',
        subject: 'Cannot invite a second workspace admin',
        workspace: 'Fieldwork Labs',
        channel: 'chat',
        plan: 'team',
        escalated: false,
        waitHours: 2,
        replyDue: '2026-12-25',
        labels: ['access'],
    },
    {
        key: 'SUP-412',
        subject: 'Usage alerts stopped overnight',
        workspace: 'Canopy Digital',
        channel: 'phone',
        plan: 'business',
        escalated: false,
        waitHours: 26,
        replyDue: '2026-12-27',
        labels: ['bug'],
    },
    {
        key: 'SUP-413',
        subject: 'Password reset link expired',
        workspace: 'Harbor & Co.',
        channel: 'email',
        plan: 'free',
        escalated: false,
        waitHours: 50,
        replyDue: null,
        labels: [],
    },
];
function rule(id, field, operator, value) {
    return value === undefined
        ? { kind: 'rule', id, field, operator }
        : { kind: 'rule', id, field, operator, value };
}
function expression(combinator, children) {
    return {
        version: 1,
        root: { kind: 'group', id: 'g-root', combinator, not: false, children },
    };
}
const savedFilters = ref([
    {
        id: 'business',
        name: 'Business plan, escalated',
        json: JSON.stringify(expression('and', [
            rule('r-plan', 'plan', 'is', 'business'),
            rule('r-escalated', 'escalated', 'is', true),
        ])),
    },
    {
        id: 'waiting',
        name: 'Waiting a day or more',
        json: JSON.stringify(expression('and', [
            rule('r-wait', 'waitHours', 'greaterThanOrEqual', 24),
        ])),
    },
    {
        id: 'due',
        name: 'Reply due this week',
        json: JSON.stringify(expression('and', [rule('r-due', 'replyDue', 'during', 'thisWeek')])),
    },
    {
        id: 'no-bug',
        name: 'Not labelled Bug',
        json: JSON.stringify(expression('and', [rule('r-labels', 'labels', 'includesNone', ['bug'])])),
    },
    {
        // Saved before Severity was retired in favour of Plan.
        id: 'legacy',
        name: 'Q3 critical queue',
        json: JSON.stringify(expression('and', [
            rule('r-channel', 'channel', 'isNot', 'chat'),
            rule('r-severity', 'severity', 'is', 'critical'),
        ])),
    },
]);
/*
 * "Reply due this week" is saved as the period, not as dates, so it stays
 * right next week. The app says what today is. This demo uses a fixed day; an
 * app takes the current date in the user's time zone.
 */
const today = '2026-12-25';
const resolvePeriod = (period) => resolveQueryPeriod(period, { today });
// The builder's default wording talks about issues; this queue holds tickets.
const messages = {
    notLabel: 'NOT: exclude tickets that match this group',
    emptyRoot: 'No conditions. All tickets match.',
};
const builder = useTemplateRef('builder');
const results = shallowRef({ revision: 0, name: 'All tickets', rows: tickets });
const selectedId = ref('waiting');
// The filter that is open in the builder, applied or not.
const openedName = ref('Business plan, escalated');
// The queue opens on the first saved filter, applied at revision 1.
const initialFilter = JSON.parse(savedFilters.value[0]?.json ?? '{}');
const message = ref('');
// Name of an opened filter that needs repair; its results are not shown yet.
const needsRepair = ref(null);
function onApply({ expression, revision }) {
    needsRepair.value = null;
    showResults(expression, revision);
}
function showResults(expression, revision) {
    results.value = {
        revision,
        name: openedName.value,
        rows: tickets.filter((ticket) => matchQueryExpression(expression, ticket, { resolvePeriod })),
    };
}
// `apply-default` applies the first filter without an `apply` event.
onMounted(() => {
    const current = builder.value;
    if (current?.applied)
        showResults(current.applied, current.revision);
});
function openSelected() {
    const current = builder.value;
    const filter = savedFilters.value.find((candidate) => candidate.id === selectedId.value);
    if (!current || !filter)
        return;
    // restore() discards unapplied edits, so ask first.
    if (current.dirty &&
        !window.confirm(`Discard your unapplied edits and open “${filter.name}”?`)) {
        return;
    }
    // Saved JSON is untrusted input: parse failures and malformed filters end
    // in the same message, and nothing changes.
    let input;
    try {
        input = JSON.parse(filter.json);
    }
    catch {
        message.value = `“${filter.name}” cannot be opened.`;
        return;
    }
    openedName.value = filter.name;
    const result = current.restore(input, { apply: true });
    if (!result.ok) {
        message.value = `“${filter.name}” cannot be opened.`;
    }
    else if (result.applied) {
        message.value = `Opened “${filter.name}”.`;
    }
    else {
        needsRepair.value = filter.name;
        message.value = '';
    }
}
/*
 * Reset returns the draft to the applied filter, so the open filter is the
 * applied one again: take back its name and drop a pending repair, or the
 * next Apply and Save a copy would use the name of a filter that never
 * applied.
 */
function resetDraft(reset) {
    openedName.value = results.value.name;
    needsRepair.value = null;
    message.value = '';
    reset();
}
/* Save stores the applied filter under the name it was opened with, plus "copy". */
function saveCopy(applied) {
    if (!applied)
        return;
    const name = `${results.value.name} (copy)`;
    savedFilters.value.push({
        id: `copy-${String(savedFilters.value.length + 1)}`,
        name,
        json: JSON.stringify(applied),
    });
    message.value = `Saved the applied filter as “${name}”.`;
}
const resultSummary = computed(() => {
    const count = results.value.rows.length;
    const tickets = count === 1 ? '1 ticket' : `${String(count)} tickets`;
    return `${results.value.name}: ${tickets}.`;
});
const planLabels = { free: 'Free', team: 'Team', business: 'Business' };
const channelLabels = { email: 'Email', chat: 'Chat', phone: 'Phone' };
const labelNames = { access: 'Access', billing: 'Billing', bug: 'Bug' };
function describeTicket({ workspace, labels }) {
    const names = labels.map((label) => labelNames[label]);
    return names.length === 0 ? workspace : `${workspace}. ${names.join(', ')}`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selectedId, {});
    __VLS_withDotValue(builder, {});
    __VLS_withDotValue(needsRepair, {});
    __VLS_withDotValue(results, {});
    __VLS_withDotValue(channelLabels, {});
    __VLS_withDotValue(planLabels, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-saved ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-saved']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "qb-saved-heading",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "qb-saved-heading",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-saved__header" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "qb-saved-heading",
            ...{ class: "qb-saved__title" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-saved__picker" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__picker']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: "qb-saved-picker-label",
            ...{ class: "qb-saved__label" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__label']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            modelValue: (selectedId.value), placeholder: "Choose a filter",
        }));
        const __VLS_9 = __VLS_8({
            modelValue: (selectedId.value),
            placeholder: "Choose a filter",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            'aria-labelledby': "qb-saved-picker-label",
        }));
        const __VLS_15 = __VLS_14({
            'aria-labelledby': "qb-saved-picker-label",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        }));
        const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
        // @ts-ignore
        [selectedId,];
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_26 = __VLS_25({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        const __VLS_30 = __VLS_tryAsConstant((__VLS_unwrap(savedFilters, {})));
        for (const [filter] of __VLS_vFor(__VLS_nonNull(__VLS_30))) {
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                // @ts-ignore
                key: (filter.id), value: (filter.id),
            }));
            const __VLS_33 = __VLS_32({
                key: (filter.id),
                value: (filter.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_32));
            var __VLS_34;
            const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
            (filter.name);
            // @ts-ignore
            [savedFilters,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_37;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "outline", tone: "neutral", disabled: (selectedId.value === undefined),
        }));
        const __VLS_39 = __VLS_38({
            ...{ 'onClick': {} },
            variant: "outline",
            tone: "neutral",
            disabled: (selectedId.value === undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_38));
        let __VLS_42;
        const __VLS_43 = {
            /** @type {typeof __VLS_42.click} */
            onClick: (openSelected),
        };
        void __VLS_43;
        var __VLS_40;
        var __VLS_41;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_40.slots);
        // @ts-ignore
        [selectedId,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "qb-saved__note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__note']} */ ;
        (__VLS_unwrap(message, {}));
        // @ts-ignore
        [message,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (builder.value?.apply());
                // @ts-ignore
                [builder,];
            } },
    });
    let __VLS_45;
    /** @ts-ignore @type { | typeof GhostQueryBuilder | typeof GhostQueryBuilder} */
    GhostQueryBuilder;
    // @ts-ignore
    const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
        // @ts-ignore
        ...{ 'onApply': {} }, ref: "builder", 'aria-labelledby': "qb-saved-heading", fields: (__VLS_unwrap(fields, {})), messages: (__VLS_unwrap(messages, {})), defaultExpression: (__VLS_unwrap(initialFilter, {})), applyDefault: true,
    }));
    const __VLS_47 = __VLS_46({
        ...{ 'onApply': {} },
        ref: "builder",
        'aria-labelledby': "qb-saved-heading",
        fields: (__VLS_unwrap(fields, {})),
        messages: (__VLS_unwrap(messages, {})),
        defaultExpression: (__VLS_unwrap(initialFilter, {})),
        applyDefault: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_46));
    let __VLS_50;
    const __VLS_51 = {
        /** @type {typeof __VLS_50.apply} */
        onApply: (onApply),
    };
    void __VLS_51;
    var __VLS_48;
    var __VLS_49;
    const { default: __VLS_52 } = __VLS_nonNull(__VLS_48.slots);
    {
        const { itemActions: __VLS_53 } = __VLS_nonNull(__VLS_48.slots);
        const [item] = __VLS_vSlot(__VLS_nonNull(__VLS_53));
        let __VLS_54;
        /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
        GhostDropdownMenu;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        }));
        const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
        var __VLS_57;
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
        GhostDropdownMenuTrigger;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", disabled: (item.disabled), 'aria-label': (`Actions for ${item.name}${item.summary && `: ${item.summary}`}`),
        }));
        const __VLS_62 = __VLS_61({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            tone: "neutral",
            disabled: (item.disabled),
            'aria-label': (`Actions for ${item.name}${item.summary && `: ${item.summary}`}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
        // @ts-ignore
        [fields, messages, initialFilter, GhostButton,];
        let __VLS_66;
        /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
        GhostDropdownMenuContent;
        // @ts-ignore
        const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
            // @ts-ignore
            placement: "bottom-end", offset: (4),
        }));
        const __VLS_68 = __VLS_67({
            placement: "bottom-end",
            offset: (4),
        }, ...__VLS_functionalComponentArgsRest(__VLS_67));
        var __VLS_69;
        const { default: __VLS_71 } = __VLS_nonNull(__VLS_69.slots);
        let __VLS_72;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_74 = __VLS_73({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_73));
        let __VLS_77;
        const __VLS_78 = {
            /** @type {typeof __VLS_77.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (item.duplicate());
                // @ts-ignore
                [];
            },
        };
        void __VLS_78;
        var __VLS_75;
        var __VLS_76;
        const { default: __VLS_79 } = __VLS_nonNull(__VLS_75.slots);
        // @ts-ignore
        [];
        let __VLS_80;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
            // @ts-ignore
            ...{ 'onSelect': {} }, disabled: (!item.canMoveUp),
        }));
        const __VLS_82 = __VLS_81({
            ...{ 'onSelect': {} },
            disabled: (!item.canMoveUp),
        }, ...__VLS_functionalComponentArgsRest(__VLS_81));
        let __VLS_85;
        const __VLS_86 = {
            /** @type {typeof __VLS_85.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (item.move(-1));
                // @ts-ignore
                [];
            },
        };
        void __VLS_86;
        var __VLS_83;
        var __VLS_84;
        const { default: __VLS_87 } = __VLS_nonNull(__VLS_83.slots);
        // @ts-ignore
        [];
        let __VLS_88;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
            // @ts-ignore
            ...{ 'onSelect': {} }, disabled: (!item.canMoveDown),
        }));
        const __VLS_90 = __VLS_89({
            ...{ 'onSelect': {} },
            disabled: (!item.canMoveDown),
        }, ...__VLS_functionalComponentArgsRest(__VLS_89));
        let __VLS_93;
        const __VLS_94 = {
            /** @type {typeof __VLS_93.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (item.move(1));
                // @ts-ignore
                [];
            },
        };
        void __VLS_94;
        var __VLS_91;
        var __VLS_92;
        const { default: __VLS_95 } = __VLS_nonNull(__VLS_91.slots);
        // @ts-ignore
        [];
        if (item.groups.length > 0) {
            let __VLS_96;
            /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
            GhostDropdownMenuSeparator;
            // @ts-ignore
            const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
            // @ts-ignore
            }));
            const __VLS_98 = __VLS_97({}, ...__VLS_functionalComponentArgsRest(__VLS_97));
            let __VLS_101;
            /** @ts-ignore @type { | typeof GhostDropdownMenuGroup | typeof GhostDropdownMenuGroup} */
            GhostDropdownMenuGroup;
            // @ts-ignore
            const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
                // @ts-ignore
                'aria-labelledby': (`qb-saved-move-${item.id}`),
            }));
            const __VLS_103 = __VLS_102({
                'aria-labelledby': (`qb-saved-move-${item.id}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_102));
            var __VLS_104;
            const { default: __VLS_106 } = __VLS_nonNull(__VLS_104.slots);
            let __VLS_107;
            /** @ts-ignore @type { | typeof GhostDropdownMenuLabel | typeof GhostDropdownMenuLabel} */
            GhostDropdownMenuLabel;
            // @ts-ignore
            const __VLS_108 = __VLS_asFunctionalComponent1(__VLS_107, new __VLS_107({
                // @ts-ignore
                id: (`qb-saved-move-${item.id}`),
            }));
            const __VLS_109 = __VLS_108({
                id: (`qb-saved-move-${item.id}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_108));
            var __VLS_110;
            const { default: __VLS_112 } = __VLS_nonNull(__VLS_110.slots);
            // @ts-ignore
            [];
            const __VLS_113 = __VLS_tryAsConstant((item.groups));
            for (const [group] of __VLS_vFor(__VLS_nonNull(__VLS_113))) {
                let __VLS_114;
                /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
                GhostDropdownMenuItem;
                // @ts-ignore
                const __VLS_115 = __VLS_asFunctionalComponent1(__VLS_114, new __VLS_114({
                    // @ts-ignore
                    ...{ 'onSelect': {} }, key: (group.id),
                }));
                const __VLS_116 = __VLS_115({
                    ...{ 'onSelect': {} },
                    key: (group.id),
                }, ...__VLS_functionalComponentArgsRest(__VLS_115));
                let __VLS_119;
                const __VLS_120 = {
                    /** @type {typeof __VLS_119.select} */
                    onSelect: (...[$event]) => {
                        void $event;
                        if (!(item.groups.length > 0))
                            throw 0;
                        return (item.moveTo(group.id));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_120;
                var __VLS_117;
                var __VLS_118;
                const { default: __VLS_121 } = __VLS_nonNull(__VLS_117.slots);
                (group.name);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { actions: __VLS_122 } = __VLS_nonNull(__VLS_48.slots);
        const [{ reset, dirty, applied, appliedIssues, issues }] = __VLS_vSlot(__VLS_nonNull(__VLS_122));
        if (needsRepair.value && issues.length > 0) {
            let __VLS_123;
            /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
            GhostInlineAlert;
            // @ts-ignore
            const __VLS_124 = __VLS_asFunctionalComponent1(__VLS_123, new __VLS_123({
                // @ts-ignore
                headingLevel: (3), tone: "danger", variant: "soft",
            }));
            const __VLS_125 = __VLS_124({
                headingLevel: (3),
                tone: "danger",
                variant: "soft",
            }, ...__VLS_functionalComponentArgsRest(__VLS_124));
            var __VLS_126;
            const { default: __VLS_128 } = __VLS_nonNull(__VLS_126.slots);
            {
                const { title: __VLS_129 } = __VLS_nonNull(__VLS_126.slots);
                (needsRepair.value);
                // @ts-ignore
                [needsRepair, needsRepair,];
            }
            {
                const { message: __VLS_130 } = __VLS_nonNull(__VLS_126.slots);
                (results.value.name);
                // @ts-ignore
                [results,];
            }
            // @ts-ignore
            [];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-saved__toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__toolbar']} */ ;
        let __VLS_131;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_132 = __VLS_asFunctionalComponent1(__VLS_131, new __VLS_131({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_133 = __VLS_132({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_132));
        var __VLS_134;
        const { default: __VLS_136 } = __VLS_nonNull(__VLS_134.slots);
        // @ts-ignore
        [];
        let __VLS_137;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_138 = __VLS_asFunctionalComponent1(__VLS_137, new __VLS_137({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "outline", tone: "neutral", disabled: (applied === null || appliedIssues.length > 0),
        }));
        const __VLS_139 = __VLS_138({
            ...{ 'onClick': {} },
            variant: "outline",
            tone: "neutral",
            disabled: (applied === null || appliedIssues.length > 0),
        }, ...__VLS_functionalComponentArgsRest(__VLS_138));
        let __VLS_142;
        const __VLS_143 = {
            /** @type {typeof __VLS_142.click} */
            onClick: (...[$event]) => {
                void $event;
                return (saveCopy(applied));
                // @ts-ignore
                [];
            },
        };
        void __VLS_143;
        var __VLS_140;
        var __VLS_141;
        const { default: __VLS_144 } = __VLS_nonNull(__VLS_140.slots);
        (dirty ? 'Save applied filter' : 'Save a copy');
        // @ts-ignore
        [];
        let __VLS_145;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_146 = __VLS_asFunctionalComponent1(__VLS_145, new __VLS_145({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", 'aria-disabled': (dirty ? undefined : 'true'),
        }));
        const __VLS_147 = __VLS_146({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
            'aria-disabled': (dirty ? undefined : 'true'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_146));
        let __VLS_150;
        const __VLS_151 = {
            /** @type {typeof __VLS_150.click} */
            onClick: (...[$event]) => {
                void $event;
                return (dirty && resetDraft(reset));
                // @ts-ignore
                [];
            },
        };
        void __VLS_151;
        var __VLS_148;
        var __VLS_149;
        const { default: __VLS_152 } = __VLS_nonNull(__VLS_148.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_153;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_154 = __VLS_asFunctionalComponent1(__VLS_153, new __VLS_153({
        // @ts-ignore
        as: "section", 'aria-labelledby': "qb-saved-results-heading",
    }));
    const __VLS_155 = __VLS_154({
        as: "section",
        'aria-labelledby': "qb-saved-results-heading",
    }, ...__VLS_functionalComponentArgsRest(__VLS_154));
    var __VLS_156;
    const { default: __VLS_158 } = __VLS_nonNull(__VLS_156.slots);
    {
        const { header: __VLS_159 } = __VLS_nonNull(__VLS_156.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-saved__header" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: "qb-saved-results-heading",
            ...{ class: "qb-saved__title" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "qb-saved__note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__note']} */ ;
        (__VLS_unwrap(resultSummary, {}));
        // @ts-ignore
        [resultSummary,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "qb-saved__tickets" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-saved__tickets']} */ ;
    const __VLS_160 = __VLS_tryAsConstant((results.value.rows));
    for (const [ticket] of __VLS_vFor(__VLS_nonNull(__VLS_160))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (ticket.key),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "qb-saved__ticket-key" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__ticket-key']} */ ;
        (ticket.key);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "qb-saved__ticket-subject" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__ticket-subject']} */ ;
        (ticket.subject);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "qb-saved__wait" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__wait']} */ ;
        (describeTicket(ticket));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "qb-saved__ticket-meta" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__ticket-meta']} */ ;
        let __VLS_161;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_162 = __VLS_asFunctionalComponent1(__VLS_161, new __VLS_161({
            // @ts-ignore
            tone: "neutral", variant: "soft",
        }));
        const __VLS_163 = __VLS_162({
            tone: "neutral",
            variant: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_162));
        var __VLS_164;
        const { default: __VLS_166 } = __VLS_nonNull(__VLS_164.slots);
        (channelLabels.value[ticket.channel]);
        // @ts-ignore
        [results, channelLabels,];
        let __VLS_167;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_168 = __VLS_asFunctionalComponent1(__VLS_167, new __VLS_167({
            // @ts-ignore
            tone: "accent", variant: "soft",
        }));
        const __VLS_169 = __VLS_168({
            tone: "accent",
            variant: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_168));
        var __VLS_170;
        const { default: __VLS_172 } = __VLS_nonNull(__VLS_170.slots);
        (planLabels.value[ticket.plan]);
        // @ts-ignore
        [planLabels,];
        if (ticket.escalated) {
            let __VLS_173;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_174 = __VLS_asFunctionalComponent1(__VLS_173, new __VLS_173({
                // @ts-ignore
                tone: "danger", variant: "soft",
            }));
            const __VLS_175 = __VLS_174({
                tone: "danger",
                variant: "soft",
            }, ...__VLS_functionalComponentArgsRest(__VLS_174));
            var __VLS_176;
            const { default: __VLS_178 } = __VLS_nonNull(__VLS_176.slots);
            // @ts-ignore
            [];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "qb-saved__wait" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-saved__wait']} */ ;
        (ticket.waitHours);
        if (ticket.replyDue) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "qb-saved__wait" },
            });
            /** @type {__VLS_StyleScopedClasses['qb-saved__wait']} */ ;
            (ticket.replyDue);
        }
        // @ts-ignore
        [];
    }
    if (results.value.rows.length === 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
    }
    // @ts-ignore
    [results,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
