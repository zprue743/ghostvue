import '@ghostvue/themes/recipes/query-builder.css';
import { computed, onMounted, reactive, shallowRef, useTemplateRef } from 'vue';
import { GhostAvatar, GhostBadge, GhostButton, GhostCard, GhostCombobox, GhostComboboxContent, GhostComboboxEmpty, GhostComboboxInput, GhostComboboxOption, } from '@ghostvue/themes';
import { defineQueryFields, GhostQueryBuilder, } from '@ghostvue/vue';
/*
 * A themed person lookup in the `value` slot. The Assignee and Reviewer
 * fields (`editor: 'person'`) render a themed GhostCombobox that searches
 * the Tideline team directory; Title keeps the built-in editor, which
 * picks up the input recipe through `.ghost-themed-scope`.
 */
const fields = defineQueryFields([
    { id: 'title', label: 'Title', type: 'text', operators: ['contains'] },
    {
        id: 'assignee',
        label: 'Assignee',
        type: 'text',
        editor: 'person',
        operators: ['equals', 'notEquals', 'isMissing', 'isPresent'],
    },
    {
        id: 'reviewer',
        label: 'Reviewer',
        type: 'text',
        editor: 'person',
        operators: ['equals', 'notEquals', 'isMissing', 'isPresent'],
    },
]);
const people = [
    { id: 'maya', name: 'Maya Chen', team: 'Deploys' },
    { id: 'marcus', name: 'Marcus Reed', team: 'Deploys' },
    { id: 'priya', name: 'Priya Raman', team: 'Billing' },
    { id: 'jonas', name: 'Jonas Weber', team: 'Billing' },
    { id: 'amara', name: 'Amara Osei', team: 'Edge' },
];
const issues = [
    {
        key: 'TL-301',
        title: 'Rollback dialog cuts off long project names',
        assignee: 'priya',
        reviewer: 'maya',
    },
    {
        key: 'TL-302',
        title: 'Usage chart shows yesterday after midnight',
        assignee: 'marcus',
        reviewer: null,
    },
    {
        key: 'TL-303',
        title: 'Invoice webhook retries forever on a revoked token',
        assignee: 'priya',
        reviewer: 'amara',
    },
    {
        key: 'TL-304',
        title: 'Onboarding skips the billing contact step',
        assignee: null,
        reviewer: null,
    },
];
const myQueue = {
    version: 1,
    root: {
        kind: 'group',
        id: 'g-root',
        combinator: 'and',
        not: false,
        children: [
            {
                kind: 'rule',
                id: 'r-assignee',
                field: 'assignee',
                operator: 'equals',
                value: 'priya',
            },
            {
                kind: 'rule',
                id: 'r-reviewer',
                field: 'reviewer',
                operator: 'isPresent',
            },
        ],
    },
};
/* Example code, not a GhostVue API: a matcher for this example's operators. */
function matchGroup(group, issue) {
    const results = group.children.map((child) => child.kind === 'group' ? matchGroup(child, issue) : matchRule(child, issue));
    const matched = results.length === 0 ||
        (group.combinator === 'and'
            ? results.every(Boolean)
            : results.some(Boolean));
    return group.not ? !matched : matched;
}
function matchRule(rule, issue) {
    const actual = issue[rule.field];
    if (rule.operator === 'isMissing')
        return actual === null;
    if (rule.operator === 'isPresent')
        return actual !== null;
    // A missing value never matches a comparison, including "does not equal".
    if (actual === null)
        return false;
    switch (rule.operator) {
        case 'contains':
            return actual.toLowerCase().includes(rule.value.toLowerCase());
        case 'equals':
            return actual === rule.value;
        case 'notEquals':
            return actual !== rule.value;
        default:
            return false;
    }
}
/*
 * Remove buttons and announcements describe a condition by its value. The
 * expression stores person ids, so show names there too. This example's
 * fields only hold text values.
 */
const messages = {
    value: (value, field) => {
        if (typeof value !== 'string')
            return JSON.stringify(value);
        return field?.editor === 'person' ? personName(value, value) : value;
    },
};
const builder = useTemplateRef('builder');
const applied = shallowRef(null);
function onApply({ expression, revision }) {
    applied.value = {
        revision,
        rows: issues.filter((issue) => matchGroup(expression.root, issue)),
    };
}
// `apply-default` applies the queue at revision 1 without an `apply` event.
onMounted(() => {
    const current = builder.value;
    if (current?.applied) {
        onApply({ expression: current.applied, revision: current.revision });
    }
});
const summary = computed(() => {
    if (!applied.value)
        return '';
    const count = applied.value.rows.length;
    const matches = count === 1 ? '1 issue matches' : `${String(count)} issues match`;
    return `Revision ${String(applied.value.revision)}: ${matches}.`;
});
function personName(id, fallback) {
    return people.find((person) => person.id === id)?.name ?? fallback;
}
/* ---------------------------------------------------------------------------
 * Person lookup. The combobox value is a person id, which is what the
 * expression stores, so renaming someone never breaks a saved filter.
 * ------------------------------------------------------------------------- */
/*
 * Query per rule id. The combobox owns its input text; this copy filters the
 * options and decides whether the input holds a name nobody picked yet. The
 * entry lives as long as the editor: the builder remounts editors on a field
 * change, restore, reset and clear.
 */
const queries = reactive(new Map());
/*
 * Name of the person picked last per rule. The combobox reports the picked
 * name as its new query, sometimes before the slot re-renders with the new
 * value, so the pending check compares against this rather than `slot.value`.
 */
const picked = new Map();
function selectedPerson(slot) {
    return people.find((person) => person.id === slot.value);
}
function matchingPeople(slot) {
    const query = (queries.get(slot.rule.id) ?? '').trim().toLowerCase();
    // The input shows the chosen name after a pick; list everyone then.
    if (query === '' || query === selectedPerson(slot)?.name.toLowerCase()) {
        return people;
    }
    return people.filter((person) => `${person.name} ${person.team}`.toLowerCase().includes(query));
}
function forget(ruleId) {
    queries.delete(ruleId);
    picked.delete(ruleId);
}
function onPick(slot, value) {
    const person = people.find((candidate) => candidate.id === value);
    if (person)
        picked.set(slot.rule.id, person.name);
    else
        picked.delete(slot.rule.id);
    slot.setPending(null);
    slot.setValue(person?.id);
}
/*
 * Typed text that is not the chosen name blocks Apply as pending, so Enter
 * in the form cannot apply the previous person by accident. Leaving the
 * input restores the chosen name, which clears the pending state.
 */
function onSearch(slot, query) {
    queries.set(slot.rule.id, query);
    const typed = query.trim();
    const chosen = picked.get(slot.rule.id) ?? selectedPerson(slot)?.name ?? '';
    slot.setPending(typed === '' || typed === chosen ? null : 'Choose a person from the list.');
}
/*
 * Clearing the input removes the chosen person from the draft, so an empty
 * lookup never applies the previous person: Apply then reports the missing
 * value. This listens to `search`, which fires on every edit of the input;
 * `update:search` stays quiet when the cleared text equals the starting
 * query, which is empty while the input shows a restored name.
 */
function onTyped(slot, query) {
    if (query.trim() !== '' || slot.value === undefined)
        return;
    picked.delete(slot.rule.id);
    slot.setValue(undefined);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(builder, {});
    __VLS_withDotValue(applied, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-people ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-people']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "qb-people-heading",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "qb-people-heading",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "qb-people-heading",
            ...{ class: "qb-people__title" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-people__title']} */ ;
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
        ...{ 'onApply': {} }, ref: "builder", 'aria-labelledby': "qb-people-heading", fields: (__VLS_unwrap(fields, {})), defaultExpression: (__VLS_unwrap(myQueue, {})), messages: (__VLS_unwrap(messages, {})), applyDefault: true,
    }));
    const __VLS_9 = __VLS_8({
        ...{ 'onApply': {} },
        ref: "builder",
        'aria-labelledby': "qb-people-heading",
        fields: (__VLS_unwrap(fields, {})),
        defaultExpression: (__VLS_unwrap(myQueue, {})),
        messages: (__VLS_unwrap(messages, {})),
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
        if (slot.fieldId === 'assignee' || slot.fieldId === 'reviewer') {
            let __VLS_16;
            /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
            GhostCombobox;
            // @ts-ignore
            const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ...{ 'onUpdate:search': {} }, ...{ 'onSearch': {} }, modelValue: (selectedPerson(slot)?.id), disabled: (slot.controlProps.disabled), invalid: (slot.controlProps['aria-invalid'] === 'true'),
            }));
            const __VLS_18 = __VLS_17({
                ...{ 'onUpdate:modelValue': {} },
                ...{ 'onUpdate:search': {} },
                ...{ 'onSearch': {} },
                modelValue: (selectedPerson(slot)?.id),
                disabled: (slot.controlProps.disabled),
                invalid: (slot.controlProps['aria-invalid'] === 'true'),
            }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            let __VLS_21;
            const __VLS_22 = {
                /** @type {typeof __VLS_21.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!(slot.fieldId === 'assignee' || slot.fieldId === 'reviewer'))
                        throw 0;
                    return (onPick(slot, $event));
                    // @ts-ignore
                    [fields, myQueue, messages,];
                },
            };
            void __VLS_22;
            const __VLS_23 = {
                /** @type {typeof __VLS_21.'update:search'} */
                'onUpdate:search': (...[$event]) => {
                    void $event;
                    if (!(slot.fieldId === 'assignee' || slot.fieldId === 'reviewer'))
                        throw 0;
                    return (onSearch(slot, $event));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_23;
            const __VLS_24 = {
                /** @type {typeof __VLS_21.search} */
                onSearch: (...[$event]) => {
                    void $event;
                    if (!(slot.fieldId === 'assignee' || slot.fieldId === 'reviewer'))
                        throw 0;
                    return (onTyped(slot, $event.query));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_24;
            var __VLS_19;
            var __VLS_20;
            const { default: __VLS_25 } = __VLS_nonNull(__VLS_19.slots);
            let __VLS_26;
            /** @ts-ignore @type { | typeof GhostComboboxInput} */
            GhostComboboxInput;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
                // @ts-ignore
                ...{ 'onVue:unmounted': {} }, id: (slot.controlProps.id), 'aria-labelledby': (slot.controlProps['aria-labelledby']), 'aria-describedby': (slot.controlProps['aria-describedby']), placeholder: "Search people", spellcheck: "false",
            }));
            const __VLS_28 = __VLS_27({
                ...{ 'onVue:unmounted': {} },
                id: (slot.controlProps.id),
                'aria-labelledby': (slot.controlProps['aria-labelledby']),
                'aria-describedby': (slot.controlProps['aria-describedby']),
                placeholder: "Search people",
                spellcheck: "false",
            }, ...__VLS_functionalComponentArgsRest(__VLS_27));
            let __VLS_31;
            const __VLS_32 = {
                /** @type {typeof __VLS_31.vnodeUnmounted} */
                onVnodeUnmounted: (...[$event]) => {
                    void $event;
                    if (!(slot.fieldId === 'assignee' || slot.fieldId === 'reviewer'))
                        throw 0;
                    return (forget(slot.rule.id));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_32;
            var __VLS_29;
            var __VLS_30;
            let __VLS_33;
            /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
            GhostComboboxContent;
            // @ts-ignore
            const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
                // @ts-ignore
                offset: (6),
            }));
            const __VLS_35 = __VLS_34({
                offset: (6),
            }, ...__VLS_functionalComponentArgsRest(__VLS_34));
            var __VLS_36;
            const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
            const __VLS_39 = __VLS_tryAsConstant((matchingPeople(slot)));
            for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_39))) {
                let __VLS_40;
                /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
                GhostComboboxOption;
                // @ts-ignore
                const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
                    // @ts-ignore
                    key: (person.id), value: (person.id), textValue: (person.name), ...{ class: "qb-people__option" },
                }));
                const __VLS_42 = __VLS_41({
                    key: (person.id),
                    value: (person.id),
                    textValue: (person.name),
                    ...{ class: "qb-people__option" },
                }, ...__VLS_functionalComponentArgsRest(__VLS_41));
                /** @type {__VLS_StyleScopedClasses['qb-people__option']} */ ;
                var __VLS_43;
                const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'aria-hidden': "true",
                });
                let __VLS_46;
                /** @ts-ignore @type { | typeof GhostAvatar} */
                GhostAvatar;
                // @ts-ignore
                const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
                    // @ts-ignore
                    size: "sm", name: (person.name),
                }));
                const __VLS_48 = __VLS_47({
                    size: "sm",
                    name: (person.name),
                }, ...__VLS_functionalComponentArgsRest(__VLS_47));
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (person.name);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "qb-people__team" },
                });
                /** @type {__VLS_StyleScopedClasses['qb-people__team']} */ ;
                (person.team);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            let __VLS_51;
            /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
            GhostComboboxEmpty;
            // @ts-ignore
            const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
            // @ts-ignore
            }));
            const __VLS_53 = __VLS_52({}, ...__VLS_functionalComponentArgsRest(__VLS_52));
            var __VLS_54;
            const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        else {
            const __VLS_57 = (slot.DefaultEditor);
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
            // @ts-ignore
            }));
            const __VLS_59 = __VLS_58({}, ...__VLS_functionalComponentArgsRest(__VLS_58));
        }
        // @ts-ignore
        [];
    }
    {
        const { actions: __VLS_62 } = __VLS_nonNull(__VLS_10.slots);
        const [{ reset, dirty }] = __VLS_vSlot(__VLS_nonNull(__VLS_62));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-people__toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-people__toolbar']} */ ;
        let __VLS_63;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_65 = __VLS_64({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_64));
        var __VLS_66;
        const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
        // @ts-ignore
        [];
        let __VLS_69;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", 'aria-disabled': (dirty ? undefined : 'true'),
        }));
        const __VLS_71 = __VLS_70({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
            'aria-disabled': (dirty ? undefined : 'true'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_70));
        let __VLS_74;
        const __VLS_75 = {
            /** @type {typeof __VLS_74.click} */
            onClick: (...[$event]) => {
                void $event;
                return (dirty && reset());
                // @ts-ignore
                [];
            },
        };
        void __VLS_75;
        var __VLS_72;
        var __VLS_73;
        const { default: __VLS_76 } = __VLS_nonNull(__VLS_72.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_77 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-people__results" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-people__results']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "qb-people__summary" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['qb-people__summary']} */ ;
        (__VLS_unwrap(summary, {}));
        if (applied.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "qb-people__list" },
            });
            /** @type {__VLS_StyleScopedClasses['qb-people__list']} */ ;
            const __VLS_78 = __VLS_tryAsConstant((applied.value.rows));
            for (const [issue] of __VLS_vFor(__VLS_nonNull(__VLS_78))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (issue.key),
                });
                let __VLS_79;
                /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
                GhostBadge;
                // @ts-ignore
                const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
                    // @ts-ignore
                    tone: "neutral", variant: "outline",
                }));
                const __VLS_81 = __VLS_80({
                    tone: "neutral",
                    variant: "outline",
                }, ...__VLS_functionalComponentArgsRest(__VLS_80));
                var __VLS_82;
                const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
                (issue.key);
                // @ts-ignore
                [summary, applied, applied,];
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "qb-people__issue" },
                });
                /** @type {__VLS_StyleScopedClasses['qb-people__issue']} */ ;
                (issue.title);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "qb-people__team" },
                });
                /** @type {__VLS_StyleScopedClasses['qb-people__team']} */ ;
                (personName(issue.assignee, 'Unassigned'));
                (personName(issue.reviewer, 'No reviewer'));
                // @ts-ignore
                [];
            }
        }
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
