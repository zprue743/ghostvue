import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostInput, GhostTag, GhostTagGroup, } from '@ghostvue/themes';
import { defineQueryFields, GhostQueryBuilder, matchQueryExpression, resolveQueryPeriod, } from '@ghostvue/vue';
// The recipe loads after the themed components, which bring their own styles.
import '@ghostvue/themes/recipes/query-builder.css';
/*
 * The applied filter lives in the address, so a link opens the same list. The
 * link holds ids and the name of a period: people are looked up after it has
 * opened, and "this week" is the reader's week. Anyone can edit a link or cut it
 * off, so it is read like any other input from outside.
 */
const PARAMETER = 'filter';
/** People load after the page. `partialOptions` accepts their ids before that. */
const people = shallowRef([]);
const fields = computed(() => defineQueryFields([
    {
        id: 'status',
        label: 'Status',
        type: 'choice',
        options: [
            { value: 'open', label: 'Open' },
            { value: 'review', label: 'In review' },
            { value: 'done', label: 'Done' },
        ],
        operators: ['is', 'isNot'],
    },
    {
        id: 'assignee',
        label: 'Assignee',
        type: 'choice',
        partialOptions: true,
        options: people.value,
        operators: ['isAnyOf', 'isMissing'],
    },
    {
        id: 'due',
        label: 'Due',
        type: 'date',
        operators: ['during', 'before', 'isMissing'],
        periods: ['today', 'thisWeek', 'nextWeek'],
    },
]));
const tasks = [
    {
        key: 'REL-12',
        title: 'Write the release notes',
        status: 'open',
        assignee: 'u-207',
        due: '2026-12-23',
    },
    {
        key: 'REL-13',
        title: 'Check the upgrade guide',
        status: 'review',
        assignee: 'u-215',
        due: '2026-12-24',
    },
    {
        key: 'REL-14',
        title: 'Record the demo',
        status: 'open',
        assignee: 'u-104',
        due: '2026-12-29',
    },
    {
        key: 'REL-15',
        title: 'Tidy the changelog',
        status: 'done',
        assignee: null,
        due: null,
    },
];
/* ---------------------------------------------------------------------------
 * The app's own request. This stand-in answers from a list after a delay.
 * ------------------------------------------------------------------------- */
async function loadPeople() {
    await new Promise((resolve) => {
        setTimeout(resolve, 600);
    });
    return [
        { value: 'u-104', label: 'Maya Chen' },
        { value: 'u-207', label: 'Priya Raman' },
        { value: 'u-215', label: 'Jonas Weber' },
    ];
}
/* ---------------------------------------------------------------------------
 * The applied filter: results, address and chips
 * ------------------------------------------------------------------------- */
const startFilter = {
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
                value: 'done',
            },
            {
                kind: 'rule',
                id: 'r-people',
                field: 'assignee',
                operator: 'isAnyOf',
                value: ['u-207', 'u-215'],
            },
            {
                kind: 'rule',
                id: 'r-due',
                field: 'due',
                operator: 'during',
                value: 'thisWeek',
            },
        ],
    },
};
const builder = useTemplateRef('builder');
const applied = shallowRef(null);
// A fixed day for this demo. An app takes today's date in the user's time zone.
const resolvePeriod = (period) => resolveQueryPeriod(period, { today: '2026-12-25' });
const matches = computed(() => tasks.filter((task) => matchQueryExpression(applied.value, task, { resolvePeriod })));
const summary = computed(() => {
    const count = matches.value.length;
    return count === 1 ? '1 task matches.' : `${String(count)} tasks match.`;
});
function onApply({ expression }) {
    applied.value = expression;
    message.value = '';
    const url = new URL(location.href);
    url.searchParams.set(PARAMETER, JSON.stringify(expression));
    history.replaceState(history.state, '', url);
}
const operatorText = {
    is: 'is',
    isNot: 'is not',
    isAnyOf: 'is any of',
    isMissing: 'is missing',
    during: 'is within',
    before: 'is before',
};
const periodText = {
    today: 'today',
    thisWeek: 'this week',
    nextWeek: 'next week',
};
function chipText(node) {
    if (node.kind === 'group') {
        const parts = node.children.map(chipText);
        const text = parts.join(node.combinator === 'and' ? ' and ' : ' or ');
        return node.not ? `Not (${text})` : text;
    }
    const field = fields.value.find(({ id }) => id === node.field);
    const value = 'value' in node ? node.value : [];
    const values = (typeof value === 'string' ? [value] : value).map((entry) => (field?.type === 'choice'
        ? field.options.find((option) => option.value === entry)?.label
        : periodText[entry]) ?? entry);
    return [
        field?.label ?? node.field,
        operatorText[node.operator] ?? node.operator,
        values.join(', '),
    ]
        .filter((part) => part !== '')
        .join(' ');
}
const chips = computed(() => applied.value?.root.children.map((node) => ({
    id: node.id,
    text: chipText(node),
})) ?? []);
/** A row of chips reads as "all of these", so it says when it means something else. */
const chipsHeading = computed(() => {
    const root = applied.value?.root;
    if (!root || root.children.length === 0)
        return 'No filter. Every task shows.';
    if (root.combinator === 'and')
        return root.not ? 'Not all of' : 'All of';
    return root.not ? 'None of' : 'Any of';
});
/** Applies the filter without one of its top-level conditions. */
function removeChip(id) {
    const current = applied.value;
    if (!current)
        return;
    const children = current.root.children.filter((child) => child.id !== id);
    // An empty group cannot be negated.
    const not = current.root.not && children.length > 0;
    builder.value?.restore({ ...current, root: { ...current.root, not, children } }, { apply: true });
}
/* ---------------------------------------------------------------------------
 * Opening a link
 * ------------------------------------------------------------------------- */
const pasted = ref('');
const message = ref('');
const peopleFailed = ref(false);
/** `restore` checks the text's content. Damaged text changes nothing. */
function openFilter(text) {
    let input;
    try {
        input = JSON.parse(text);
    }
    catch {
        input = undefined;
    }
    const result = builder.value?.restore(input, { apply: true });
    if (!result)
        return;
    if (!result.ok) {
        message.value =
            'This link is damaged, so the filter did not change. Ask for a new link.';
    }
    else if (result.applied) {
        message.value = 'Opened the filter from the link.';
    }
    else {
        // A field or choice was removed since the link was made.
        message.value =
            'Part of this link is out of date. Repair the marked condition and apply. The tasks still belong to the filter you had.';
    }
}
function resetDraft(reset) {
    reset();
    // It was about the edits, or about the link that is gone now.
    message.value = '';
}
function openLink() {
    // Opening a filter drops edits that were not applied.
    if (builder.value?.dirty) {
        message.value = 'Apply or reset your changes before you open a link.';
        return;
    }
    let text = null;
    try {
        text = new URL(pasted.value, location.href).searchParams.get(PARAMETER);
    }
    catch {
        // Not a link at all. The message below covers it.
    }
    if (text === null)
        message.value = 'This link holds no filter.';
    else
        openFilter(text);
}
// Read after mounting: a server or a prerendered page does not know the address.
onMounted(async () => {
    applied.value = builder.value?.applied ?? null;
    const text = new URL(location.href).searchParams.get(PARAMETER);
    if (text !== null)
        openFilter(text);
    try {
        people.value = await loadPeople();
    }
    catch {
        peopleFailed.value = true;
    }
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(builder, {});
    __VLS_withDotValue(peopleFailed, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-link ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-link']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "qb-link-heading",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "qb-link-heading",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-link__stack" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-link__stack']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "qb-link-heading",
            ...{ class: "qb-link__title" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-link__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-link__row" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-link__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "qb-link__note" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-link__note']} */ ;
        (__VLS_unwrap(chipsHeading, {}));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostTagGroup | typeof GhostTagGroup} */
        GhostTagGroup;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            'aria-label': "Applied conditions",
        }));
        const __VLS_9 = __VLS_8({
            'aria-label': "Applied conditions",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        const __VLS_13 = __VLS_tryAsConstant((__VLS_unwrap(chips, {})));
        for (const [chip] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
            let __VLS_14;
            /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
            GhostTag;
            // @ts-ignore
            const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
                // @ts-ignore
                ...{ 'onRemove': {} }, key: (chip.id), removable: true, disabled: (builder.value?.dirty === true),
            }));
            const __VLS_16 = __VLS_15({
                ...{ 'onRemove': {} },
                key: (chip.id),
                removable: true,
                disabled: (builder.value?.dirty === true),
            }, ...__VLS_functionalComponentArgsRest(__VLS_15));
            let __VLS_19;
            const __VLS_20 = {
                /** @type {typeof __VLS_19.remove} */
                onRemove: (...[$event]) => {
                    void $event;
                    return (removeChip(chip.id));
                    // @ts-ignore
                    [chipsHeading, chips, builder,];
                },
            };
            void __VLS_20;
            var __VLS_17;
            var __VLS_18;
            const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
            (chip.text);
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (builder.value?.apply());
                // @ts-ignore
                [builder,];
            } },
    });
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostQueryBuilder | typeof GhostQueryBuilder} */
    GhostQueryBuilder;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        ...{ 'onApply': {} }, ref: "builder", 'aria-labelledby': "qb-link-heading", fields: (__VLS_unwrap(fields, {})), defaultExpression: (__VLS_unwrap(startFilter, {})), messages: ({ emptyRoot: 'No conditions. All tasks match.' }), applyDefault: true,
    }));
    const __VLS_24 = __VLS_23({
        ...{ 'onApply': {} },
        ref: "builder",
        'aria-labelledby': "qb-link-heading",
        fields: (__VLS_unwrap(fields, {})),
        defaultExpression: (__VLS_unwrap(startFilter, {})),
        messages: ({ emptyRoot: 'No conditions. All tasks match.' }),
        applyDefault: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    let __VLS_27;
    const __VLS_28 = {
        /** @type {typeof __VLS_27.apply} */
        onApply: (onApply),
    };
    void __VLS_28;
    var __VLS_25;
    var __VLS_26;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_25.slots);
    {
        const { actions: __VLS_30 } = __VLS_nonNull(__VLS_25.slots);
        const [{ reset, dirty }] = __VLS_vSlot(__VLS_nonNull(__VLS_30));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-link__row" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-link__row']} */ ;
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_33 = __VLS_32({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        // @ts-ignore
        [fields, startFilter,];
        let __VLS_37;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", 'aria-disabled': (dirty ? undefined : 'true'),
        }));
        const __VLS_39 = __VLS_38({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
            'aria-disabled': (dirty ? undefined : 'true'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_38));
        let __VLS_42;
        const __VLS_43 = {
            /** @type {typeof __VLS_42.click} */
            onClick: (...[$event]) => {
                void $event;
                return (dirty && resetDraft(reset));
                // @ts-ignore
                [];
            },
        };
        void __VLS_43;
        var __VLS_40;
        var __VLS_41;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_40.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_45 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-link__stack" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-link__stack']} */ ;
        if (peopleFailed.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "qb-link__message" },
                role: "alert",
            });
            /** @type {__VLS_StyleScopedClasses['qb-link__message']} */ ;
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "qb-link__note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['qb-link__note']} */ ;
        (__VLS_unwrap(summary, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "qb-link__list" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-link__list']} */ ;
        const __VLS_46 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
        for (const [task] of __VLS_vFor(__VLS_nonNull(__VLS_46))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (task.key),
            });
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
                // @ts-ignore
                tone: "neutral", variant: "outline",
            }));
            const __VLS_49 = __VLS_48({
                tone: "neutral",
                variant: "outline",
            }, ...__VLS_functionalComponentArgsRest(__VLS_48));
            var __VLS_50;
            const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
            (task.key);
            // @ts-ignore
            [peopleFailed, summary, matches,];
            (task.title);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (openLink) },
        ...{ class: "qb-link__stack" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-link__stack']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "qb-link-paste",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-link__row" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-link__row']} */ ;
    let __VLS_53;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
        // @ts-ignore
        id: "qb-link-paste", modelValue: (__VLS_unwrap(pasted, {})), ...{ class: "qb-link__input" }, 'aria-describedby': "qb-link-hint", spellcheck: "false",
    }));
    const __VLS_55 = __VLS_54({
        id: "qb-link-paste",
        modelValue: (__VLS_unwrap(pasted, {})),
        ...{ class: "qb-link__input" },
        'aria-describedby': "qb-link-hint",
        spellcheck: "false",
    }, ...__VLS_functionalComponentArgsRest(__VLS_54));
    /** @type {__VLS_StyleScopedClasses['qb-link__input']} */ ;
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        type: "submit", variant: "outline", tone: "neutral",
    }));
    const __VLS_60 = __VLS_59({
        type: "submit",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_59));
    var __VLS_61;
    const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
    // @ts-ignore
    [pasted,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "qb-link-hint",
        ...{ class: "qb-link__note" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-link__note']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "qb-link__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['qb-link__message']} */ ;
    (__VLS_unwrap(message, {}));
    // @ts-ignore
    [message,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
