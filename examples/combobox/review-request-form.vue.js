import { computed, nextTick, ref } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostCombobox, GhostComboboxContent, GhostComboboxEmpty, GhostComboboxInput, GhostComboboxOption, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, } from '@ghostvue/themes';
// Deterministic local data: option values are what the form submits.
const reviewers = [
    { value: 'maya-chen', label: 'Maya Chen' },
    { value: 'marcus-reed', label: 'Marcus Reed' },
    { value: 'priya-natarajan', label: 'Priya Natarajan' },
    { value: 'jonas-weber', label: 'Jonas Weber' },
    { value: 'amara-okafor', label: 'Amara Okafor' },
];
const labelChoices = [
    { value: 'bug', label: 'Bug' },
    { value: 'docs', label: 'Documentation' },
    { value: 'performance', label: 'Performance' },
    { value: 'accessibility', label: 'Accessibility' },
    { value: 'security', label: 'Security' },
];
// Reset seed for the multi-value field; native reset restores it.
const defaultLabels = ['bug'];
const reviewer = ref(undefined);
const reviewerQuery = ref('');
const labels = ref([...defaultLabels]);
const labelQuery = ref('');
const reviewerMissing = ref(false);
function labelFor(choices, value) {
    return choices.find((choice) => choice.value === value)?.label ?? value;
}
/*
 * Filtering is consumer-owned. In single mode the input shows the chosen
 * label after a selection, so that text lists every reviewer again instead
 * of filtering down to one.
 */
function matching(choices, query, shown = '') {
    const needle = query.trim().toLowerCase();
    if (needle === '' || query === shown)
        return choices;
    return choices.filter((choice) => choice.label.toLowerCase().includes(needle));
}
const reviewerOptions = computed(() => matching(reviewers, reviewerQuery.value, reviewer.value ? labelFor(reviewers, reviewer.value) : ''));
const labelOptions = computed(() => matching(labelChoices, labelQuery.value));
const submitted = ref([]);
const status = ref('');
/*
 * `novalidate` turns off the browser's bubbles, but `checkValidity()` still
 * runs native constraint validation: the required combobox's hidden input
 * fails, fires `invalid`, and the input gets `aria-invalid` on its own.
 */
async function send(event) {
    // Read before awaiting: currentTarget is cleared once dispatch ends.
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    if (!form.checkValidity()) {
        reviewerMissing.value = true;
        submitted.value = [];
        status.value = '';
        await nextTick();
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
    }
    // A multiple combobox submits one entry per selected value.
    const data = new FormData(form);
    submitted.value = ['reviewer', 'labels'].map((name) => ({
        name,
        values: data
            .getAll(name)
            .map((value) => (typeof value === 'string' ? value : value.name)),
    }));
    const person = reviewer.value ? labelFor(reviewers, reviewer.value) : '';
    status.value = `Review requested from ${person}.`;
}
// Native reset restores each combobox's `default-value` and clears queries.
function onReset() {
    reviewerMissing.value = false;
    submitted.value = [];
    status.value = 'Form reset.';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(reviewerMissing, {});
    __VLS_withDotValue(labels, {});
    __VLS_withDotValue(submitted, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['review__submitted-title']} */ ;
    /** @type {__VLS_StyleScopedClasses['review__chips']} */ ;
    /** @type {__VLS_StyleScopedClasses['review__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['review__entry']} */ ;
    /** @type {__VLS_StyleScopedClasses['review__entry']} */ ;
    /** @type {__VLS_StyleScopedClasses['review__entry']} */ ;
    /** @type {__VLS_StyleScopedClasses['review__entry']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (send) },
        ...{ onReset: (onReset) },
        ...{ class: "review" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['review']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "review-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "review-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "review__header" },
        });
        /** @type {__VLS_StyleScopedClasses['review__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "review-title",
            ...{ class: "review__title" },
        });
        /** @type {__VLS_StyleScopedClasses['review__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "review__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['review__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "review__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['review__fields']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        required: true, invalid: (reviewerMissing.value),
    }));
    const __VLS_9 = __VLS_8({
        required: true,
        invalid: (reviewerMissing.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        required: true,
    }));
    const __VLS_15 = __VLS_14({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    // @ts-ignore
    [reviewerMissing,];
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
    // @ts-ignore
    [];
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
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(reviewer, {})), search: (__VLS_unwrap(reviewerQuery, {})), name: "reviewer", required: true,
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(reviewer, {})),
            search: (__VLS_unwrap(reviewerQuery, {})),
            name: "reviewer",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                return (reviewerMissing.value = false);
                // @ts-ignore
                [reviewerMissing, reviewer, reviewerQuery,];
            },
        };
        void __VLS_37;
        var __VLS_34;
        var __VLS_35;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostComboboxInput} */
        GhostComboboxInput;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            ...(field), placeholder: "Search people", spellcheck: "false",
        }));
        const __VLS_41 = __VLS_40({
            ...(field),
            placeholder: "Search people",
            spellcheck: "false",
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
        GhostComboboxContent;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_46 = __VLS_45({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_45));
        var __VLS_47;
        const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
        const __VLS_50 = __VLS_tryAsConstant((__VLS_unwrap(reviewerOptions, {})));
        for (const [choice] of __VLS_vFor(__VLS_nonNull(__VLS_50))) {
            let __VLS_51;
            /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
            GhostComboboxOption;
            // @ts-ignore
            const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                // @ts-ignore
                key: (choice.value), value: (choice.value), textValue: (choice.label),
            }));
            const __VLS_53 = __VLS_52({
                key: (choice.value),
                value: (choice.value),
                textValue: (choice.label),
            }, ...__VLS_functionalComponentArgsRest(__VLS_52));
            var __VLS_54;
            const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
            (choice.label);
            // @ts-ignore
            [reviewerOptions,];
            // @ts-ignore
            [];
        }
        let __VLS_57;
        /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
        GhostComboboxEmpty;
        // @ts-ignore
        const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
        // @ts-ignore
        }));
        const __VLS_59 = __VLS_58({}, ...__VLS_functionalComponentArgsRest(__VLS_58));
        var __VLS_60;
        const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    if (reviewerMissing.value) {
        let __VLS_63;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
        // @ts-ignore
        }));
        const __VLS_65 = __VLS_64({}, ...__VLS_functionalComponentArgsRest(__VLS_64));
        var __VLS_66;
        const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
        // @ts-ignore
        [reviewerMissing,];
    }
    // @ts-ignore
    [];
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
    // @ts-ignore
    }));
    const __VLS_71 = __VLS_70({}, ...__VLS_functionalComponentArgsRest(__VLS_70));
    var __VLS_72;
    const { default: __VLS_74 } = __VLS_nonNull(__VLS_72.slots);
    let __VLS_75;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
    // @ts-ignore
    }));
    const __VLS_77 = __VLS_76({}, ...__VLS_functionalComponentArgsRest(__VLS_76));
    var __VLS_78;
    const { default: __VLS_80 } = __VLS_nonNull(__VLS_78.slots);
    // @ts-ignore
    [];
    let __VLS_81;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
    // @ts-ignore
    }));
    const __VLS_83 = __VLS_82({}, ...__VLS_functionalComponentArgsRest(__VLS_82));
    var __VLS_84;
    const { default: __VLS_86 } = __VLS_nonNull(__VLS_84.slots);
    // @ts-ignore
    [];
    let __VLS_87;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
    // @ts-ignore
    }));
    const __VLS_89 = __VLS_88({}, ...__VLS_functionalComponentArgsRest(__VLS_88));
    var __VLS_90;
    {
        const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_92));
        let __VLS_93;
        /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
        GhostCombobox;
        // @ts-ignore
        const __VLS_94 = __VLS_asFunctionalComponent1(__VLS_93, new __VLS_93({
            // @ts-ignore
            modelValue: (labels.value), search: (__VLS_unwrap(labelQuery, {})), defaultValue: (__VLS_unwrap(defaultLabels, {})), name: "labels", multiple: true,
        }));
        const __VLS_95 = __VLS_94({
            modelValue: (labels.value),
            search: (__VLS_unwrap(labelQuery, {})),
            defaultValue: (__VLS_unwrap(defaultLabels, {})),
            name: "labels",
            multiple: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_94));
        var __VLS_96;
        const { default: __VLS_98 } = __VLS_nonNull(__VLS_96.slots);
        let __VLS_99;
        /** @ts-ignore @type { | typeof GhostComboboxInput} */
        GhostComboboxInput;
        // @ts-ignore
        const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
            // @ts-ignore
            ...(field), placeholder: "Filter labels", spellcheck: "false",
        }));
        const __VLS_101 = __VLS_100({
            ...(field),
            placeholder: "Filter labels",
            spellcheck: "false",
        }, ...__VLS_functionalComponentArgsRest(__VLS_100));
        let __VLS_104;
        /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
        GhostComboboxContent;
        // @ts-ignore
        const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_106 = __VLS_105({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_105));
        var __VLS_107;
        const { default: __VLS_109 } = __VLS_nonNull(__VLS_107.slots);
        const __VLS_110 = __VLS_tryAsConstant((__VLS_unwrap(labelOptions, {})));
        for (const [choice] of __VLS_vFor(__VLS_nonNull(__VLS_110))) {
            let __VLS_111;
            /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
            GhostComboboxOption;
            // @ts-ignore
            const __VLS_112 = __VLS_asFunctionalComponent1(__VLS_111, new __VLS_111({
                // @ts-ignore
                key: (choice.value), value: (choice.value), textValue: (choice.label),
            }));
            const __VLS_113 = __VLS_112({
                key: (choice.value),
                value: (choice.value),
                textValue: (choice.label),
            }, ...__VLS_functionalComponentArgsRest(__VLS_112));
            var __VLS_114;
            const { default: __VLS_116 } = __VLS_nonNull(__VLS_114.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "review-list__option" },
            });
            /** @type {__VLS_StyleScopedClasses['review-list__option']} */ ;
            (choice.label);
            if (labels.value.includes(choice.value)) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                    ...{ class: "review-list__check" },
                    'aria-hidden': "true",
                    viewBox: "0 0 16 16",
                });
                /** @type {__VLS_StyleScopedClasses['review-list__check']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                    d: "M3.5 8.5l3 3 6-7",
                });
            }
            // @ts-ignore
            [labels, labels, labelQuery, defaultLabels, labelOptions,];
            // @ts-ignore
            [];
        }
        let __VLS_117;
        /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
        GhostComboboxEmpty;
        // @ts-ignore
        const __VLS_118 = __VLS_asFunctionalComponent1(__VLS_117, new __VLS_117({
        // @ts-ignore
        }));
        const __VLS_119 = __VLS_118({}, ...__VLS_functionalComponentArgsRest(__VLS_118));
        var __VLS_120;
        const { default: __VLS_122 } = __VLS_nonNull(__VLS_120.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    if (labels.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "review__chips" },
            'aria-label': "Selected labels",
        });
        /** @type {__VLS_StyleScopedClasses['review__chips']} */ ;
        const __VLS_123 = __VLS_tryAsConstant((labels.value));
        for (const [value] of __VLS_vFor(__VLS_nonNull(__VLS_123))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (value),
            });
            let __VLS_124;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_125 = __VLS_asFunctionalComponent1(__VLS_124, new __VLS_124({
            // @ts-ignore
            }));
            const __VLS_126 = __VLS_125({}, ...__VLS_functionalComponentArgsRest(__VLS_125));
            var __VLS_127;
            const { default: __VLS_129 } = __VLS_nonNull(__VLS_127.slots);
            (labelFor(__VLS_unwrap(labelChoices, {}), value));
            // @ts-ignore
            [labels, labels, labelChoices,];
            // @ts-ignore
            [];
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "review__none" },
        });
        /** @type {__VLS_StyleScopedClasses['review__none']} */ ;
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_130 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "review__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['review__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "review__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['review__status']} */ ;
        (__VLS_unwrap(status, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "review__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['review__actions']} */ ;
        let __VLS_131;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_132 = __VLS_asFunctionalComponent1(__VLS_131, new __VLS_131({
            // @ts-ignore
            type: "reset", variant: "ghost", tone: "neutral",
        }));
        const __VLS_133 = __VLS_132({
            type: "reset",
            variant: "ghost",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_132));
        var __VLS_134;
        const { default: __VLS_136 } = __VLS_nonNull(__VLS_134.slots);
        // @ts-ignore
        [status,];
        let __VLS_137;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_138 = __VLS_asFunctionalComponent1(__VLS_137, new __VLS_137({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_139 = __VLS_138({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_138));
        var __VLS_140;
        const { default: __VLS_142 } = __VLS_nonNull(__VLS_140.slots);
        // @ts-ignore
        [];
        if (submitted.value.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                ...{ class: "review__submitted" },
                'aria-labelledby': "review-submitted-title",
            });
            /** @type {__VLS_StyleScopedClasses['review__submitted']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
                id: "review-submitted-title",
                ...{ class: "review__submitted-title" },
            });
            /** @type {__VLS_StyleScopedClasses['review__submitted-title']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
                ...{ class: "review__entries" },
            });
            /** @type {__VLS_StyleScopedClasses['review__entries']} */ ;
            const __VLS_143 = __VLS_tryAsConstant((submitted.value));
            for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_143))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    key: (entry.name),
                    ...{ class: "review__entry" },
                });
                /** @type {__VLS_StyleScopedClasses['review__entry']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
                (entry.name);
                __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
                (entry.values.filter(Boolean).join(', ') || '(empty)');
                // @ts-ignore
                [submitted, submitted,];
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
