import { ref } from 'vue';
import { GhostBadge, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
const labelOptions = [
    { value: 'bug', label: 'Bug' },
    { value: 'docs', label: 'Documentation' },
    { value: 'a11y', label: 'Accessibility' },
    { value: 'perf', label: 'Performance' },
    { value: 'triage', label: 'Needs triage' },
];
const labelNames = Object.fromEntries(labelOptions.map((option) => [option.value, option.label]));
const issueLabels = ref(['bug', 'a11y']);
const summaryLabels = ref(['docs', 'perf', 'triage']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(summaryLabels, {});
    __VLS_withDotValue(labelNames, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "multi-labels" },
    });
    /** @type {__VLS_StyleScopedClasses['multi-labels']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    {
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            modelValue: (__VLS_unwrap(issueLabels, {})), multiple: true, placeholder: "Add labels",
        }));
        const __VLS_26 = __VLS_25({
            modelValue: (__VLS_unwrap(issueLabels, {})),
            multiple: true,
            placeholder: "Add labels",
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_32 = __VLS_31({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        var __VLS_33;
        const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        }));
        const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
        // @ts-ignore
        [issueLabels,];
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_43 = __VLS_42({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        var __VLS_44;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
        const __VLS_47 = __VLS_tryAsConstant((__VLS_unwrap(labelOptions, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_47))) {
            let __VLS_48;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_50 = __VLS_49({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_49));
            var __VLS_51;
            const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
            (option.label);
            // @ts-ignore
            [labelOptions,];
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
    // @ts-ignore
    [];
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
    // @ts-ignore
    }));
    const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    let __VLS_60;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
    // @ts-ignore
    }));
    const __VLS_62 = __VLS_61({}, ...__VLS_functionalComponentArgsRest(__VLS_61));
    var __VLS_63;
    const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
    // @ts-ignore
    [];
    let __VLS_66;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
    // @ts-ignore
    }));
    const __VLS_68 = __VLS_67({}, ...__VLS_functionalComponentArgsRest(__VLS_67));
    var __VLS_69;
    const { default: __VLS_71 } = __VLS_nonNull(__VLS_69.slots);
    // @ts-ignore
    [];
    let __VLS_72;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
    // @ts-ignore
    }));
    const __VLS_74 = __VLS_73({}, ...__VLS_functionalComponentArgsRest(__VLS_73));
    var __VLS_75;
    {
        const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_77));
        let __VLS_78;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
            // @ts-ignore
            modelValue: (summaryLabels.value), multiple: true, placeholder: "Pick categories",
        }));
        const __VLS_80 = __VLS_79({
            modelValue: (summaryLabels.value),
            multiple: true,
            placeholder: "Pick categories",
        }, ...__VLS_functionalComponentArgsRest(__VLS_79));
        var __VLS_81;
        const { default: __VLS_83 } = __VLS_nonNull(__VLS_81.slots);
        let __VLS_84;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_85 = __VLS_asFunctionalComponent1(__VLS_84, new __VLS_84({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_86 = __VLS_85({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_85));
        var __VLS_87;
        const { default: __VLS_89 } = __VLS_nonNull(__VLS_87.slots);
        let __VLS_90;
        /** @ts-ignore @type { | typeof GhostSelectValue | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
        // @ts-ignore
        }));
        const __VLS_92 = __VLS_91({}, ...__VLS_functionalComponentArgsRest(__VLS_91));
        var __VLS_93;
        const { default: __VLS_95 } = __VLS_nonNull(__VLS_93.slots);
        {
            const { default: __VLS_96 } = __VLS_nonNull(__VLS_93.slots);
            const [{ values, labels }] = __VLS_vSlot(__VLS_nonNull(__VLS_96));
            (values.length === 1
                ? labels[0]
                : `${String(values.length)} labels selected`);
            // @ts-ignore
            [summaryLabels,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_97;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_98 = __VLS_asFunctionalComponent1(__VLS_97, new __VLS_97({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_99 = __VLS_98({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_98));
        var __VLS_100;
        const { default: __VLS_102 } = __VLS_nonNull(__VLS_100.slots);
        const __VLS_103 = __VLS_tryAsConstant((__VLS_unwrap(labelOptions, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_103))) {
            let __VLS_104;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_106 = __VLS_105({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_105));
            var __VLS_107;
            const { default: __VLS_109 } = __VLS_nonNull(__VLS_107.slots);
            (option.label);
            // @ts-ignore
            [labelOptions,];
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
    // @ts-ignore
    [];
    if (summaryLabels.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "multi-labels__selected" },
            'aria-label': "Selected categories",
        });
        /** @type {__VLS_StyleScopedClasses['multi-labels__selected']} */ ;
        const __VLS_110 = __VLS_tryAsConstant((summaryLabels.value));
        for (const [value] of __VLS_vFor(__VLS_nonNull(__VLS_110))) {
            let __VLS_111;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_112 = __VLS_asFunctionalComponent1(__VLS_111, new __VLS_111({
                // @ts-ignore
                key: (value), tone: "neutral",
            }));
            const __VLS_113 = __VLS_112({
                key: (value),
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_112));
            var __VLS_114;
            const { default: __VLS_116 } = __VLS_nonNull(__VLS_114.slots);
            (labelNames.value[value] ?? value);
            // @ts-ignore
            [summaryLabels, summaryLabels, labelNames,];
            // @ts-ignore
            [];
        }
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
