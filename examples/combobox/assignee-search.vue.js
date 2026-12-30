import { computed, ref, useTemplateRef } from 'vue';
import { GhostAvatar, GhostButton, GhostCard, GhostCombobox, GhostComboboxContent, GhostComboboxEmpty, GhostComboboxGroup, GhostComboboxInput, GhostComboboxLabel, GhostComboboxOption, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostSpinner, GhostSwitch, useGhostComboboxAsyncSearch, } from '@ghostvue/themes';
// Deterministic local directory: no network, clocks, or random ids.
const directory = [
    { id: 'maya-chen', name: 'Maya Chen', role: 'Design lead', team: 'Payments' },
    {
        id: 'marcus-reed',
        name: 'Marcus Reed',
        role: 'Backend engineer',
        team: 'Payments',
    },
    {
        id: 'priya-natarajan',
        name: 'Priya Natarajan',
        role: 'Product manager',
        team: 'Checkout',
    },
    {
        id: 'jonas-weber',
        name: 'Jonas Weber',
        role: 'Frontend engineer',
        team: 'Checkout',
    },
    {
        id: 'amara-okafor',
        name: 'Amara Okafor',
        role: 'QA engineer',
        team: 'Platform',
    },
    { id: 'li-wei', name: 'Li Wei', role: 'Site reliability', team: 'Platform' },
    {
        id: 'sofia-alvarez',
        name: 'Sofia Alvarez',
        role: 'Support lead',
        team: 'Customer care',
    },
    {
        id: 'daniel-kim',
        name: 'Daniel Kim',
        role: 'Data analyst',
        team: 'Growth',
    },
    {
        id: 'hannah-moore',
        name: 'Hannah Moore',
        role: 'Engineering manager',
        team: 'Payments',
    },
    {
        id: 'tomas-novak',
        name: 'Tomas Novak',
        role: 'Security engineer',
        team: 'Platform',
    },
];
// Shown before anyone types: the team that owns the issue.
const suggested = directory.filter((person) => person.team === 'Payments');
/*
 * Stand-in for a people API. Shorter queries match more people and answer
 * more slowly, so typing quickly makes an earlier request resolve after a
 * later one. The latency depends only on the query, so the out-of-order
 * case is reproducible in tests.
 */
function latencyFor(query) {
    return Math.max(120, 600 - 160 * query.length);
}
function searchPeople(query, offline) {
    const needle = query.toLowerCase();
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (offline) {
                reject(new Error('Directory unavailable'));
                return;
            }
            resolve(directory.filter((person) => `${person.name} ${person.role} ${person.team}`
                .toLowerCase()
                .includes(needle)));
        }, latencyFor(query));
    });
}
const combobox = useTemplateRef('combobox');
const assigneeId = ref(undefined);
const query = ref('');
const results = ref(suggested);
// The query the rendered results (or the error) belong to.
const resultQuery = ref('');
const loading = ref(false);
const failed = ref(false);
const offline = ref(false);
const status = ref('');
const assignee = computed(() => directory.find((person) => person.id === assigneeId.value));
const groupLabel = computed(() => resultQuery.value === '' ? 'Suggested' : 'Matching people');
// Live-region wording for the combobox's own polite announcer.
const messages = computed(() => ({
    loading: 'Searching people',
    empty: failed.value ? 'Could not load people' : 'No people found',
    results: (count) => count === 1 ? '1 person found' : `${String(count)} people found`,
}));
const { begin, isLatest } = useGhostComboboxAsyncSearch();
async function onSearch(payload) {
    const { requestId } = payload;
    const trimmed = payload.query.trim();
    // Every query, even an empty one, becomes the latest request, so a slower
    // response that is still in flight can never overwrite these results.
    begin(requestId);
    failed.value = false;
    if (trimmed === '') {
        loading.value = false;
        results.value = suggested;
        resultQuery.value = '';
        return;
    }
    loading.value = true;
    let people = [];
    let error = false;
    try {
        people = await searchPeople(trimmed, offline.value);
    }
    catch {
        error = true;
    }
    // A newer query owns the list and the loading state.
    if (!isLatest(requestId))
        return;
    loading.value = false;
    results.value = people;
    resultQuery.value = trimmed;
    failed.value = error;
}
function onAssign(value) {
    if (value === undefined)
        return;
    assigneeId.value = value;
    const person = directory.find((entry) => entry.id === value);
    if (person)
        status.value = `Assigned to ${person.name}.`;
}
function unassign() {
    assigneeId.value = undefined;
    query.value = '';
    results.value = suggested;
    resultQuery.value = '';
    loading.value = false;
    failed.value = false;
    status.value = 'Issue is unassigned.';
    // The Unassign button leaves with the assignee, so focus moves back to
    // the search instead of falling to the page.
    combobox.value?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(loading, {});
    __VLS_withDotValue(results, {});
    __VLS_withDotValue(assigneeId, {});
    __VLS_withDotValue(failed, {});
    __VLS_withDotValue(assignee, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['assign__body']} */ ;
    /** @type {__VLS_StyleScopedClasses['assign__unassigned']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "assign" },
    });
    /** @type {__VLS_StyleScopedClasses['assign']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-label': "Assign issue PAY-412",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-label': "Assign issue PAY-412",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "assign__header" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "assign__key" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__key']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "assign__title" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__title']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "assign__body" },
    });
    /** @type {__VLS_StyleScopedClasses['assign__body']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
    // @ts-ignore
    }));
    const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    {
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_30));
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
        GhostCombobox;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...{ 'onSearch': {} }, ref: "combobox", search: (__VLS_unwrap(query, {})), modelValue: (assigneeId.value), loading: (loading.value), messages: (__VLS_unwrap(messages, {})),
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onUpdate:modelValue': {} },
            ...{ 'onSearch': {} },
            ref: "combobox",
            search: (__VLS_unwrap(query, {})),
            modelValue: (assigneeId.value),
            loading: (loading.value),
            messages: (__VLS_unwrap(messages, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.'update:modelValue'} */
            'onUpdate:modelValue': (onAssign),
        };
        void __VLS_37;
        const __VLS_38 = {
            /** @type {typeof __VLS_36.search} */
            onSearch: (onSearch),
        };
        void __VLS_38;
        var __VLS_34;
        var __VLS_35;
        const { default: __VLS_39 } = __VLS_nonNull(__VLS_34.slots);
        let __VLS_40;
        /** @ts-ignore @type { | typeof GhostComboboxInput} */
        GhostComboboxInput;
        // @ts-ignore
        const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
            // @ts-ignore
            ...(field), placeholder: "Search people", spellcheck: "false",
        }));
        const __VLS_42 = __VLS_41({
            ...(field),
            placeholder: "Search people",
            spellcheck: "false",
        }, ...__VLS_functionalComponentArgsRest(__VLS_41));
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
        GhostComboboxContent;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            ...{ class: "assignee-results" }, placement: "bottom-start", offset: (6),
        }));
        const __VLS_47 = __VLS_46({
            ...{ class: "assignee-results" },
            placement: "bottom-start",
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_46));
        /** @type {__VLS_StyleScopedClasses['assignee-results']} */ ;
        var __VLS_48;
        const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
        if (loading.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "assignee-results__loading" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['assignee-results__loading']} */ ;
            let __VLS_51;
            /** @ts-ignore @type { | typeof GhostSpinner} */
            GhostSpinner;
            // @ts-ignore
            const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                // @ts-ignore
                size: "sm", tone: "neutral",
            }));
            const __VLS_53 = __VLS_52({
                size: "sm",
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_52));
        }
        else if (results.value.length > 0) {
            let __VLS_56;
            /** @ts-ignore @type { | typeof GhostComboboxGroup | typeof GhostComboboxGroup} */
            GhostComboboxGroup;
            // @ts-ignore
            const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
            // @ts-ignore
            }));
            const __VLS_58 = __VLS_57({}, ...__VLS_functionalComponentArgsRest(__VLS_57));
            var __VLS_59;
            const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
            let __VLS_62;
            /** @ts-ignore @type { | typeof GhostComboboxLabel | typeof GhostComboboxLabel} */
            GhostComboboxLabel;
            // @ts-ignore
            const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
                // @ts-ignore
                ...{ class: "assignee-results__label" },
            }));
            const __VLS_64 = __VLS_63({
                ...{ class: "assignee-results__label" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_63));
            /** @type {__VLS_StyleScopedClasses['assignee-results__label']} */ ;
            var __VLS_65;
            const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
            (__VLS_unwrap(groupLabel, {}));
            // @ts-ignore
            [query, assigneeId, loading, loading, messages, results, groupLabel,];
            const __VLS_68 = __VLS_tryAsConstant((results.value));
            for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_68))) {
                let __VLS_69;
                /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
                GhostComboboxOption;
                // @ts-ignore
                const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
                    // @ts-ignore
                    key: (person.id), value: (person.id), textValue: (person.name), ...{ class: "assignee-option" },
                }));
                const __VLS_71 = __VLS_70({
                    key: (person.id),
                    value: (person.id),
                    textValue: (person.name),
                    ...{ class: "assignee-option" },
                }, ...__VLS_functionalComponentArgsRest(__VLS_70));
                /** @type {__VLS_StyleScopedClasses['assignee-option']} */ ;
                var __VLS_72;
                const { default: __VLS_74 } = __VLS_nonNull(__VLS_72.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "assignee-option__avatar" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['assignee-option__avatar']} */ ;
                let __VLS_75;
                /** @ts-ignore @type { | typeof GhostAvatar} */
                GhostAvatar;
                // @ts-ignore
                const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
                    // @ts-ignore
                    size: "sm", name: (person.name),
                }));
                const __VLS_77 = __VLS_76({
                    size: "sm",
                    name: (person.name),
                }, ...__VLS_functionalComponentArgsRest(__VLS_76));
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "assignee-option__text" },
                });
                /** @type {__VLS_StyleScopedClasses['assignee-option__text']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "assignee-option__name" },
                });
                /** @type {__VLS_StyleScopedClasses['assignee-option__name']} */ ;
                (person.name);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "assignee-option__meta" },
                });
                /** @type {__VLS_StyleScopedClasses['assignee-option__meta']} */ ;
                (person.role);
                (person.team);
                if (person.id === assigneeId.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                        ...{ class: "assignee-option__check" },
                        'aria-hidden': "true",
                        viewBox: "0 0 16 16",
                    });
                    /** @type {__VLS_StyleScopedClasses['assignee-option__check']} */ ;
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        d: "M3.5 8.5l3 3 6-7",
                    });
                }
                // @ts-ignore
                [assigneeId, results,];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        let __VLS_80;
        /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
        GhostComboboxEmpty;
        // @ts-ignore
        const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
            // @ts-ignore
            ...{ class: "assignee-results__empty" },
        }));
        const __VLS_82 = __VLS_81({
            ...{ class: "assignee-results__empty" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_81));
        /** @type {__VLS_StyleScopedClasses['assignee-results__empty']} */ ;
        var __VLS_83;
        const { default: __VLS_85 } = __VLS_nonNull(__VLS_83.slots);
        if (failed.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({
                ...{ class: "assignee-results__empty-title" },
            });
            /** @type {__VLS_StyleScopedClasses['assignee-results__empty-title']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({
                ...{ class: "assignee-results__empty-title" },
            });
            /** @type {__VLS_StyleScopedClasses['assignee-results__empty-title']} */ ;
            (__VLS_unwrap(resultQuery, {}));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        }
        // @ts-ignore
        [failed, resultQuery,];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "assign__current" },
    });
    /** @type {__VLS_StyleScopedClasses['assign__current']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "assign__current-label" },
    });
    /** @type {__VLS_StyleScopedClasses['assign__current-label']} */ ;
    if (assignee.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "assign__person" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__person']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "assign__avatar" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['assign__avatar']} */ ;
        let __VLS_86;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
            // @ts-ignore
            name: (assignee.value.name),
        }));
        const __VLS_88 = __VLS_87({
            name: (assignee.value.name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_87));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "assign__person-text" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__person-text']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "assign__person-name" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__person-name']} */ ;
        (assignee.value.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "assign__person-meta" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__person-meta']} */ ;
        (assignee.value.role);
        (assignee.value.team);
        let __VLS_91;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm", 'aria-label': (`Unassign ${assignee.value.name}`),
        }));
        const __VLS_93 = __VLS_92({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
            size: "sm",
            'aria-label': (`Unassign ${assignee.value.name}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_92));
        let __VLS_96;
        const __VLS_97 = {
            /** @type {typeof __VLS_96.click} */
            onClick: (unassign),
        };
        void __VLS_97;
        var __VLS_94;
        var __VLS_95;
        const { default: __VLS_98 } = __VLS_nonNull(__VLS_94.slots);
        // @ts-ignore
        [assignee, assignee, assignee, assignee, assignee, assignee,];
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "assign__unassigned" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__unassigned']} */ ;
    }
    {
        const { footer: __VLS_99 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "assign__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "assign__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['assign__status']} */ ;
        (__VLS_unwrap(status, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "assign__offline" },
        });
        /** @type {__VLS_StyleScopedClasses['assign__offline']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "assign__offline-label" },
            for: "assignee-offline",
        });
        /** @type {__VLS_StyleScopedClasses['assign__offline-label']} */ ;
        let __VLS_100;
        /** @ts-ignore @type { | typeof GhostSwitch} */
        GhostSwitch;
        // @ts-ignore
        const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
            // @ts-ignore
            id: "assignee-offline", modelValue: (__VLS_unwrap(offline, {})),
        }));
        const __VLS_102 = __VLS_101({
            id: "assignee-offline",
            modelValue: (__VLS_unwrap(offline, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_101));
        // @ts-ignore
        [status, offline,];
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
