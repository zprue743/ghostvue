import { GhostCombobox, GhostComboboxContent, GhostComboboxInput, GhostComboboxOption, GhostComboboxTrigger, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostIcon, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, GhostTreeSelect, GhostTreeSelectContent, GhostTreeSelectTrigger, GhostTreeSelectValue, } from '@ghostvue/themes';
import { controlStates } from './control-states';
const regions = ['us-east', 'eu-west', 'ap-south'];
const projects = [
    {
        value: 'services',
        label: 'Services',
        children: [
            { value: 'checkout-api', label: 'checkout-api' },
            { value: 'edge-gateway', label: 'edge-gateway' },
        ],
    },
    { value: 'website', label: 'Website' },
];
const chevron = 'm6 9 6 6 6-6';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "pickers" },
    });
    /** @type {__VLS_StyleScopedClasses['pickers']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(controlStates, {})));
    for (const [{ label, invalid, disabled }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (label),
        });
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            invalid: (invalid), disabled: (disabled),
        }));
        const __VLS_3 = __VLS_2({
            invalid: (invalid),
            disabled: (disabled),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        }));
        const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (label);
        // @ts-ignore
        [controlStates,];
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        }));
        const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        {
            const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_18));
            let __VLS_19;
            /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
            GhostSelect;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                defaultValue: "us-east", invalid: (invalid), disabled: (disabled),
            }));
            const __VLS_21 = __VLS_20({
                defaultValue: "us-east",
                invalid: (invalid),
                disabled: (disabled),
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            var __VLS_22;
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            let __VLS_25;
            /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
            GhostSelectTrigger;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                ...(field),
            }));
            const __VLS_27 = __VLS_26({
                ...(field),
            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
            var __VLS_28;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostSelectValue} */
            GhostSelectValue;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            }));
            const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
            // @ts-ignore
            [];
            let __VLS_36;
            /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
            GhostSelectContent;
            // @ts-ignore
            const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
                // @ts-ignore
                offset: (6),
            }));
            const __VLS_38 = __VLS_37({
                offset: (6),
            }, ...__VLS_functionalComponentArgsRest(__VLS_37));
            var __VLS_39;
            const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
            const __VLS_42 = __VLS_tryAsConstant((__VLS_unwrap(regions, {})));
            for (const [region] of __VLS_vFor(__VLS_nonNull(__VLS_42))) {
                let __VLS_43;
                /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
                GhostSelectOption;
                // @ts-ignore
                const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
                    // @ts-ignore
                    key: (region), value: (region),
                }));
                const __VLS_45 = __VLS_44({
                    key: (region),
                    value: (region),
                }, ...__VLS_functionalComponentArgsRest(__VLS_44));
                var __VLS_46;
                const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
                (region);
                // @ts-ignore
                [regions,];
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
        if (invalid) {
            let __VLS_49;
            /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
            GhostFieldError;
            // @ts-ignore
            const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
            // @ts-ignore
            }));
            const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
            var __VLS_52;
            const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        let __VLS_55;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
            // @ts-ignore
            invalid: (invalid), disabled: (disabled),
        }));
        const __VLS_57 = __VLS_56({
            invalid: (invalid),
            disabled: (disabled),
        }, ...__VLS_functionalComponentArgsRest(__VLS_56));
        var __VLS_58;
        const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
        // @ts-ignore
        }));
        const __VLS_63 = __VLS_62({}, ...__VLS_functionalComponentArgsRest(__VLS_62));
        var __VLS_64;
        const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
        (label);
        // @ts-ignore
        [];
        let __VLS_67;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
        // @ts-ignore
        }));
        const __VLS_69 = __VLS_68({}, ...__VLS_functionalComponentArgsRest(__VLS_68));
        var __VLS_70;
        {
            const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_72));
            let __VLS_73;
            /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
            GhostCombobox;
            // @ts-ignore
            const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
                // @ts-ignore
                defaultValue: "eu-west", invalid: (invalid), disabled: (disabled),
            }));
            const __VLS_75 = __VLS_74({
                defaultValue: "eu-west",
                invalid: (invalid),
                disabled: (disabled),
            }, ...__VLS_functionalComponentArgsRest(__VLS_74));
            var __VLS_76;
            const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "pickers__combobox" },
            });
            /** @type {__VLS_StyleScopedClasses['pickers__combobox']} */ ;
            let __VLS_79;
            /** @ts-ignore @type { | typeof GhostComboboxInput} */
            GhostComboboxInput;
            // @ts-ignore
            const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
                // @ts-ignore
                ...(field),
            }));
            const __VLS_81 = __VLS_80({
                ...(field),
            }, ...__VLS_functionalComponentArgsRest(__VLS_80));
            let __VLS_84;
            /** @ts-ignore @type { | typeof GhostComboboxTrigger | typeof GhostComboboxTrigger} */
            GhostComboboxTrigger;
            // @ts-ignore
            const __VLS_85 = __VLS_asFunctionalComponent1(__VLS_84, new __VLS_84({
                // @ts-ignore
                'aria-label': (`Show ${label} regions`),
            }));
            const __VLS_86 = __VLS_85({
                'aria-label': (`Show ${label} regions`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_85));
            var __VLS_87;
            const { default: __VLS_89 } = __VLS_nonNull(__VLS_87.slots);
            let __VLS_90;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
                // @ts-ignore
                path: (__VLS_unwrap(chevron, {})),
            }));
            const __VLS_92 = __VLS_91({
                path: (__VLS_unwrap(chevron, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_91));
            // @ts-ignore
            [chevron,];
            let __VLS_95;
            /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
            GhostComboboxContent;
            // @ts-ignore
            const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
                // @ts-ignore
                offset: (6),
            }));
            const __VLS_97 = __VLS_96({
                offset: (6),
            }, ...__VLS_functionalComponentArgsRest(__VLS_96));
            var __VLS_98;
            const { default: __VLS_100 } = __VLS_nonNull(__VLS_98.slots);
            const __VLS_101 = __VLS_tryAsConstant((__VLS_unwrap(regions, {})));
            for (const [region] of __VLS_vFor(__VLS_nonNull(__VLS_101))) {
                let __VLS_102;
                /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
                GhostComboboxOption;
                // @ts-ignore
                const __VLS_103 = __VLS_asFunctionalComponent1(__VLS_102, new __VLS_102({
                    // @ts-ignore
                    key: (region), value: (region),
                }));
                const __VLS_104 = __VLS_103({
                    key: (region),
                    value: (region),
                }, ...__VLS_functionalComponentArgsRest(__VLS_103));
                var __VLS_105;
                const { default: __VLS_107 } = __VLS_nonNull(__VLS_105.slots);
                (region);
                // @ts-ignore
                [regions,];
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
        let __VLS_108;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_109 = __VLS_asFunctionalComponent1(__VLS_108, new __VLS_108({
            // @ts-ignore
            invalid: (invalid), disabled: (disabled),
        }));
        const __VLS_110 = __VLS_109({
            invalid: (invalid),
            disabled: (disabled),
        }, ...__VLS_functionalComponentArgsRest(__VLS_109));
        var __VLS_111;
        const { default: __VLS_113 } = __VLS_nonNull(__VLS_111.slots);
        let __VLS_114;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_115 = __VLS_asFunctionalComponent1(__VLS_114, new __VLS_114({
        // @ts-ignore
        }));
        const __VLS_116 = __VLS_115({}, ...__VLS_functionalComponentArgsRest(__VLS_115));
        var __VLS_117;
        const { default: __VLS_119 } = __VLS_nonNull(__VLS_117.slots);
        (label);
        // @ts-ignore
        [];
        let __VLS_120;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_121 = __VLS_asFunctionalComponent1(__VLS_120, new __VLS_120({
        // @ts-ignore
        }));
        const __VLS_122 = __VLS_121({}, ...__VLS_functionalComponentArgsRest(__VLS_121));
        var __VLS_123;
        {
            const { default: __VLS_125 } = __VLS_nonNull(__VLS_123.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_125));
            let __VLS_126;
            /** @ts-ignore @type { | typeof GhostTreeSelect | typeof GhostTreeSelect} */
            GhostTreeSelect;
            // @ts-ignore
            const __VLS_127 = __VLS_asFunctionalComponent1(__VLS_126, new __VLS_126({
                // @ts-ignore
                defaultValue: "website", items: (__VLS_unwrap(projects, {})), invalid: (invalid), disabled: (disabled),
            }));
            const __VLS_128 = __VLS_127({
                defaultValue: "website",
                items: (__VLS_unwrap(projects, {})),
                invalid: (invalid),
                disabled: (disabled),
            }, ...__VLS_functionalComponentArgsRest(__VLS_127));
            var __VLS_129;
            const { default: __VLS_131 } = __VLS_nonNull(__VLS_129.slots);
            let __VLS_132;
            /** @ts-ignore @type { | typeof GhostTreeSelectTrigger | typeof GhostTreeSelectTrigger} */
            GhostTreeSelectTrigger;
            // @ts-ignore
            const __VLS_133 = __VLS_asFunctionalComponent1(__VLS_132, new __VLS_132({
                // @ts-ignore
                ...(field),
            }));
            const __VLS_134 = __VLS_133({
                ...(field),
            }, ...__VLS_functionalComponentArgsRest(__VLS_133));
            var __VLS_135;
            const { default: __VLS_137 } = __VLS_nonNull(__VLS_135.slots);
            let __VLS_138;
            /** @ts-ignore @type { | typeof GhostTreeSelectValue} */
            GhostTreeSelectValue;
            // @ts-ignore
            const __VLS_139 = __VLS_asFunctionalComponent1(__VLS_138, new __VLS_138({
            // @ts-ignore
            }));
            const __VLS_140 = __VLS_139({}, ...__VLS_functionalComponentArgsRest(__VLS_139));
            // @ts-ignore
            [projects,];
            let __VLS_143;
            /** @ts-ignore @type { | typeof GhostTreeSelectContent} */
            GhostTreeSelectContent;
            // @ts-ignore
            const __VLS_144 = __VLS_asFunctionalComponent1(__VLS_143, new __VLS_143({
            // @ts-ignore
            }));
            const __VLS_145 = __VLS_144({}, ...__VLS_functionalComponentArgsRest(__VLS_144));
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
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
