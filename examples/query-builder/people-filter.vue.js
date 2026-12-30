import { computed, reactive, ref, shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostCheckbox, GhostCombobox, GhostComboboxContent, GhostComboboxEmpty, GhostComboboxInput, GhostComboboxOption, } from '@ghostvue/themes';
import { defineQueryFields, GhostQueryBuilder, matchQueryExpression, } from '@ghostvue/vue';
// The recipe loads after the themed components, which bring their own styles.
import '@ghostvue/themes/recipes/query-builder.css';
/*
 * The company has too many people to load at once. `partialOptions` lets the
 * Assignee field start with none: ids are valid before their names are known,
 * and "is any of" works as it does on any choice field.
 */
/** The people whose names the page knows so far. */
const known = shallowRef([]);
const fields = computed(() => defineQueryFields([
    {
        id: 'status',
        label: 'Status',
        type: 'choice',
        options: [
            { value: 'open', label: 'Open' },
            { value: 'closed', label: 'Closed' },
        ],
        operators: ['is', 'isNot'],
    },
    {
        id: 'assignee',
        label: 'Assignee',
        type: 'choice',
        partialOptions: true,
        options: known.value,
        operators: ['isAnyOf', 'isNoneOf', 'isMissing'],
    },
]));
/** Adds names. The draft and the applied filter hold ids, so both stay as they are. */
function remember(people) {
    const added = people.filter(({ value }) => !known.value.some((person) => person.value === value));
    if (added.length > 0)
        known.value = [...known.value, ...added];
}
function nameOf(id) {
    return known.value.find((person) => person.value === id)?.label ?? id;
}
/* ---------------------------------------------------------------------------
 * The app's own requests. This stand-in answers from a list after a delay.
 * ------------------------------------------------------------------------- */
const directory = [
    { value: 'u-104', label: 'Maya Chen' },
    { value: 'u-118', label: 'Marcus Reed' },
    { value: 'u-131', label: 'Marta Silva' },
    { value: 'u-207', label: 'Priya Raman' },
    { value: 'u-215', label: 'Jonas Weber' },
    { value: 'u-233', label: 'Amara Osei' },
];
const failNext = ref(false);
const wait = (ms) => new Promise((resolve) => {
    setTimeout(resolve, ms);
});
/** One letter matches more people and answers later than a longer search. */
async function searchPeople(query) {
    const fails = failNext.value;
    failNext.value = false;
    await wait(query.length === 1 ? 900 : 300);
    if (fails)
        throw new Error('The people service did not answer.');
    return directory.filter(({ label }) => label.toLowerCase().includes(query));
}
async function loadPeople(ids) {
    await wait(900);
    return directory.filter(({ value }) => ids.includes(value));
}
const searches = reactive(new Map());
// Counts for all editors: a new editor of the same rule must not reuse a number.
let lastRequest = 0;
const resultsOf = (slot) => searches.get(slot.rule.id)?.results ?? [];
function emptyText(slot) {
    switch (searches.get(slot.rule.id)?.state) {
        case 'done':
            return 'No one matches that name.';
        case 'failed':
            return 'People could not be loaded. Change the search to try again.';
        default:
            return 'Type a name to search.';
    }
}
async function onSearch(slot, { query }) {
    const request = ++lastRequest;
    const typed = query.trim().toLowerCase();
    const id = slot.rule.id;
    const previous = searches.get(id)?.results ?? [];
    // Apply must not use the people chosen before while a name is half typed.
    slot.setPending(typed === '' ? null : 'Choose people from the list or clear the search.');
    if (typed === '') {
        searches.set(id, { request, state: 'idle', results: [] });
        return;
    }
    searches.set(id, { request, state: 'loading', results: previous });
    // An answer counts only while its request is the latest one.
    const finish = (state, results) => {
        if (searches.get(id)?.request !== request)
            return;
        searches.set(id, { request, state, results });
    };
    try {
        finish('done', await searchPeople(typed));
    }
    catch {
        finish('failed', []);
    }
}
function chosen(slot) {
    return Array.isArray(slot.value)
        ? slot.value.filter((id) => typeof id === 'string')
        : [];
}
function onPick(slot, value) {
    const ids = Array.isArray(value) ? value : [];
    remember(resultsOf(slot).filter((person) => ids.includes(person.value)));
    slot.setPending(null);
    slot.setValue(ids);
}
function drop(slot, id) {
    slot.setValue(chosen(slot).filter((other) => other !== id));
    // The button goes away with its person.
    document.getElementById(slot.controlProps.id)?.focus();
}
/* ---------------------------------------------------------------------------
 * The filter
 * ------------------------------------------------------------------------- */
const savedFilter = {
    version: 1,
    root: {
        kind: 'group',
        id: 'g-saved',
        combinator: 'and',
        not: false,
        children: [
            {
                kind: 'rule',
                id: 'r-people',
                field: 'assignee',
                operator: 'isAnyOf',
                value: ['u-207', 'u-215'],
            },
        ],
    },
};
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
                operator: 'is',
                value: 'open',
            },
        ],
    },
};
const issues = [
    { key: 'WEB-41', title: 'Menu covers the logo', assignee: 'u-207' },
    { key: 'WEB-42', title: 'Search ignores accents', assignee: 'u-118' },
    { key: 'WEB-43', title: 'Invoice opens twice', assignee: 'u-215' },
    { key: 'WEB-44', title: 'Broken link in the footer', assignee: null },
].map((issue) => ({ ...issue, status: 'open' }));
const builder = useTemplateRef('builder');
const matches = shallowRef(issues);
function onApply({ expression }) {
    matches.value = issues.filter((issue) => matchQueryExpression(expression, issue));
}
const summary = computed(() => {
    const count = matches.value.length;
    return count === 1 ? '1 issue matches.' : `${String(count)} issues match.`;
});
/** The saved ids apply at once. Their names follow when they have loaded. */
async function openSaved() {
    builder.value?.restore(savedFilter, { apply: true });
    remember(await loadPeople(['u-207', 'u-215']));
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(builder, {});
    __VLS_withDotValue(searches, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-loaded ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-loaded']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "qb-loaded-heading",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "qb-loaded-heading",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "qb-loaded-heading",
            ...{ class: "qb-loaded__title" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-loaded__title']} */ ;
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
        ...{ 'onApply': {} }, ref: "builder", 'aria-labelledby': "qb-loaded-heading", fields: (__VLS_unwrap(fields, {})), defaultExpression: (__VLS_unwrap(startFilter, {})), applyDefault: true,
    }));
    const __VLS_9 = __VLS_8({
        ...{ 'onApply': {} },
        ref: "builder",
        'aria-labelledby': "qb-loaded-heading",
        fields: (__VLS_unwrap(fields, {})),
        defaultExpression: (__VLS_unwrap(startFilter, {})),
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
        if (slot.fieldId === 'assignee') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "qb-loaded__people" },
            });
            /** @type {__VLS_StyleScopedClasses['qb-loaded__people']} */ ;
            let __VLS_16;
            /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
            GhostCombobox;
            // @ts-ignore
            const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                ...{ 'onSearch': {} }, ...{ 'onUpdate:modelValue': {} }, multiple: true, modelValue: (chosen(slot)), loading: (searches.value.get(slot.rule.id)?.state === 'loading'), disabled: (slot.controlProps.disabled), invalid: (slot.controlProps['aria-invalid'] === 'true'), messages: ({ empty: emptyText(slot) }),
            }));
            const __VLS_18 = __VLS_17({
                ...{ 'onSearch': {} },
                ...{ 'onUpdate:modelValue': {} },
                multiple: true,
                modelValue: (chosen(slot)),
                loading: (searches.value.get(slot.rule.id)?.state === 'loading'),
                disabled: (slot.controlProps.disabled),
                invalid: (slot.controlProps['aria-invalid'] === 'true'),
                messages: ({ empty: emptyText(slot) }),
            }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            let __VLS_21;
            const __VLS_22 = {
                /** @type {typeof __VLS_21.search} */
                onSearch: (...[$event]) => {
                    void $event;
                    if (!(slot.fieldId === 'assignee'))
                        throw 0;
                    return (onSearch(slot, $event));
                    // @ts-ignore
                    [fields, startFilter, searches,];
                },
            };
            void __VLS_22;
            const __VLS_23 = {
                /** @type {typeof __VLS_21.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!(slot.fieldId === 'assignee'))
                        throw 0;
                    return (onPick(slot, $event));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_23;
            var __VLS_19;
            var __VLS_20;
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_19.slots);
            let __VLS_25;
            /** @ts-ignore @type { | typeof GhostComboboxInput} */
            GhostComboboxInput;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                ...{ 'onVue:unmounted': {} }, id: (slot.controlProps.id), 'aria-labelledby': (slot.controlProps['aria-labelledby']), 'aria-describedby': (slot.controlProps['aria-describedby']), placeholder: "Search people", spellcheck: "false",
            }));
            const __VLS_27 = __VLS_26({
                ...{ 'onVue:unmounted': {} },
                id: (slot.controlProps.id),
                'aria-labelledby': (slot.controlProps['aria-labelledby']),
                'aria-describedby': (slot.controlProps['aria-describedby']),
                placeholder: "Search people",
                spellcheck: "false",
            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
            let __VLS_30;
            const __VLS_31 = {
                /** @type {typeof __VLS_30.vnodeUnmounted} */
                onVnodeUnmounted: (...[$event]) => {
                    void $event;
                    if (!(slot.fieldId === 'assignee'))
                        throw 0;
                    return (searches.value.delete(slot.rule.id));
                    // @ts-ignore
                    [searches,];
                },
            };
            void __VLS_31;
            var __VLS_28;
            var __VLS_29;
            let __VLS_32;
            /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
            GhostComboboxContent;
            // @ts-ignore
            const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
                // @ts-ignore
                offset: (6),
            }));
            const __VLS_34 = __VLS_33({
                offset: (6),
            }, ...__VLS_functionalComponentArgsRest(__VLS_33));
            var __VLS_35;
            const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
            const __VLS_38 = __VLS_tryAsConstant((__VLS_unwrap(resultsOf, {})(slot)));
            for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_38))) {
                let __VLS_39;
                /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
                GhostComboboxOption;
                // @ts-ignore
                const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                    // @ts-ignore
                    key: (person.value), value: (person.value), textValue: (person.label),
                }));
                const __VLS_41 = __VLS_40({
                    key: (person.value),
                    value: (person.value),
                    textValue: (person.label),
                }, ...__VLS_functionalComponentArgsRest(__VLS_40));
                var __VLS_42;
                const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
                (person.label);
                // @ts-ignore
                [resultsOf,];
                // @ts-ignore
                [];
            }
            let __VLS_45;
            /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
            GhostComboboxEmpty;
            // @ts-ignore
            const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            }));
            const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
            var __VLS_48;
            const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
            (emptyText(slot));
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            if (chosen(slot).length > 0) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                    ...{ class: "qb-loaded__chosen" },
                    'aria-label': "Chosen people",
                });
                /** @type {__VLS_StyleScopedClasses['qb-loaded__chosen']} */ ;
                const __VLS_51 = __VLS_tryAsConstant((chosen(slot)));
                for (const [id] of __VLS_vFor(__VLS_nonNull(__VLS_51))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                        key: (id),
                    });
                    let __VLS_52;
                    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                    GhostButton;
                    // @ts-ignore
                    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
                        // @ts-ignore
                        ...{ 'onClick': {} }, size: "sm", variant: "soft", tone: "neutral", disabled: (slot.controlProps.disabled), 'aria-label': (`Remove ${nameOf(id)}`),
                    }));
                    const __VLS_54 = __VLS_53({
                        ...{ 'onClick': {} },
                        size: "sm",
                        variant: "soft",
                        tone: "neutral",
                        disabled: (slot.controlProps.disabled),
                        'aria-label': (`Remove ${nameOf(id)}`),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
                    let __VLS_57;
                    const __VLS_58 = {
                        /** @type {typeof __VLS_57.click} */
                        onClick: (...[$event]) => {
                            void $event;
                            if (!(slot.fieldId === 'assignee'))
                                throw 0;
                            if (!(chosen(slot).length > 0))
                                throw 0;
                            return (drop(slot, id));
                            // @ts-ignore
                            [];
                        },
                    };
                    void __VLS_58;
                    var __VLS_55;
                    var __VLS_56;
                    const { default: __VLS_59 } = __VLS_nonNull(__VLS_55.slots);
                    (nameOf(id));
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        'aria-hidden': "true",
                    });
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                }
            }
        }
        else {
            const __VLS_60 = (slot.DefaultEditor);
            // @ts-ignore
            const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
            // @ts-ignore
            }));
            const __VLS_62 = __VLS_61({}, ...__VLS_functionalComponentArgsRest(__VLS_61));
        }
        // @ts-ignore
        [];
    }
    {
        const { actions: __VLS_65 } = __VLS_nonNull(__VLS_10.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-loaded__toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-loaded__toolbar']} */ ;
        let __VLS_66;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_68 = __VLS_67({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_67));
        var __VLS_69;
        const { default: __VLS_71 } = __VLS_nonNull(__VLS_69.slots);
        // @ts-ignore
        [];
        let __VLS_72;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral",
        }));
        const __VLS_74 = __VLS_73({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_73));
        let __VLS_77;
        const __VLS_78 = {
            /** @type {typeof __VLS_77.click} */
            onClick: (openSaved),
        };
        void __VLS_78;
        var __VLS_75;
        var __VLS_76;
        const { default: __VLS_79 } = __VLS_nonNull(__VLS_75.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "qb-loaded__fail" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-loaded__fail']} */ ;
        let __VLS_80;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
            // @ts-ignore
            modelValue: (__VLS_unwrap(failNext, {})), size: "sm",
        }));
        const __VLS_82 = __VLS_81({
            modelValue: (__VLS_unwrap(failNext, {})),
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_81));
        // @ts-ignore
        [failNext,];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_85 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-loaded__results" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-loaded__results']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "qb-loaded__summary" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['qb-loaded__summary']} */ ;
        (__VLS_unwrap(summary, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "qb-loaded__list" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-loaded__list']} */ ;
        const __VLS_86 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
        for (const [issue] of __VLS_vFor(__VLS_nonNull(__VLS_86))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (issue.key),
            });
            let __VLS_87;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
                // @ts-ignore
                tone: "neutral", variant: "outline",
            }));
            const __VLS_89 = __VLS_88({
                tone: "neutral",
                variant: "outline",
            }, ...__VLS_functionalComponentArgsRest(__VLS_88));
            var __VLS_90;
            const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
            (issue.key);
            // @ts-ignore
            [summary, matches,];
            (issue.title);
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
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
