import { GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostInput, GhostInputGroup, GhostInputGroupText, } from '@ghostvue/themes';
const sizes = [
    { size: 'sm', label: 'Small' },
    { size: 'md', label: 'Medium' },
    { size: 'lg', label: 'Large' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "group-states" },
    });
    /** @type {__VLS_StyleScopedClasses['group-states']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(sizes, {})));
    for (const [{ size, label }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            key: (size),
        }));
        const __VLS_3 = __VLS_2({
            key: (size),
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
        [sizes,];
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
            /** @ts-ignore @type { | typeof GhostInputGroup | typeof GhostInputGroup} */
            GhostInputGroup;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                ...(field), size: size, block: true,
            }));
            const __VLS_21 = __VLS_20({
                ...(field),
                size: size,
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            var __VLS_22;
            {
                const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
                const [control] = __VLS_vSlot(__VLS_nonNull(__VLS_24));
                let __VLS_25;
                /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
                GhostInputGroupText;
                // @ts-ignore
                const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                }));
                const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
                var __VLS_28;
                const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
                // @ts-ignore
                [];
                let __VLS_31;
                /** @ts-ignore @type { | typeof GhostInput} */
                GhostInput;
                // @ts-ignore
                const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                    // @ts-ignore
                    ...(control), defaultValue: "48.00",
                }));
                const __VLS_33 = __VLS_32({
                    ...(control),
                    defaultValue: "48.00",
                }, ...__VLS_functionalComponentArgsRest(__VLS_32));
                let __VLS_36;
                /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
                GhostInputGroupText;
                // @ts-ignore
                const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
                // @ts-ignore
                }));
                const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
                var __VLS_39;
                const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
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
    }
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        invalid: true,
    }));
    const __VLS_44 = __VLS_43({
        invalid: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    let __VLS_48;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
    // @ts-ignore
    }));
    const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
    var __VLS_51;
    const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
    // @ts-ignore
    [];
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
    // @ts-ignore
    }));
    const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    {
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_59));
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostInputGroup | typeof GhostInputGroup} */
        GhostInputGroup;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
            // @ts-ignore
            ...(field), block: true,
        }));
        const __VLS_62 = __VLS_61({
            ...(field),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        {
            const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
            const [control] = __VLS_vSlot(__VLS_nonNull(__VLS_65));
            let __VLS_66;
            /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
            GhostInputGroupText;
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
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
                // @ts-ignore
                ...(control), defaultValue: "forty",
            }));
            const __VLS_74 = __VLS_73({
                ...(control),
                defaultValue: "forty",
            }, ...__VLS_functionalComponentArgsRest(__VLS_73));
            let __VLS_77;
            /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
            GhostInputGroupText;
            // @ts-ignore
            const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
            // @ts-ignore
            }));
            const __VLS_79 = __VLS_78({}, ...__VLS_functionalComponentArgsRest(__VLS_78));
            var __VLS_80;
            const { default: __VLS_82 } = __VLS_nonNull(__VLS_80.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    let __VLS_83;
    /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
    // @ts-ignore
    }));
    const __VLS_85 = __VLS_84({}, ...__VLS_functionalComponentArgsRest(__VLS_84));
    var __VLS_86;
    const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_89;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
    // @ts-ignore
    }));
    const __VLS_91 = __VLS_90({}, ...__VLS_functionalComponentArgsRest(__VLS_90));
    var __VLS_92;
    const { default: __VLS_94 } = __VLS_nonNull(__VLS_92.slots);
    let __VLS_95;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
    // @ts-ignore
    }));
    const __VLS_97 = __VLS_96({}, ...__VLS_functionalComponentArgsRest(__VLS_96));
    var __VLS_98;
    const { default: __VLS_100 } = __VLS_nonNull(__VLS_98.slots);
    // @ts-ignore
    [];
    let __VLS_101;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
    // @ts-ignore
    }));
    const __VLS_103 = __VLS_102({}, ...__VLS_functionalComponentArgsRest(__VLS_102));
    var __VLS_104;
    {
        const { default: __VLS_106 } = __VLS_nonNull(__VLS_104.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_106));
        let __VLS_107;
        /** @ts-ignore @type { | typeof GhostInputGroup | typeof GhostInputGroup} */
        GhostInputGroup;
        // @ts-ignore
        const __VLS_108 = __VLS_asFunctionalComponent1(__VLS_107, new __VLS_107({
            // @ts-ignore
            ...(field), block: true,
        }));
        const __VLS_109 = __VLS_108({
            ...(field),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_108));
        var __VLS_110;
        {
            const { default: __VLS_112 } = __VLS_nonNull(__VLS_110.slots);
            const [control] = __VLS_vSlot(__VLS_nonNull(__VLS_112));
            let __VLS_113;
            /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
            GhostInputGroupText;
            // @ts-ignore
            const __VLS_114 = __VLS_asFunctionalComponent1(__VLS_113, new __VLS_113({
            // @ts-ignore
            }));
            const __VLS_115 = __VLS_114({}, ...__VLS_functionalComponentArgsRest(__VLS_114));
            var __VLS_116;
            const { default: __VLS_118 } = __VLS_nonNull(__VLS_116.slots);
            // @ts-ignore
            [];
            let __VLS_119;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_120 = __VLS_asFunctionalComponent1(__VLS_119, new __VLS_119({
                // @ts-ignore
                ...(control), defaultValue: "48.00", readonly: true,
            }));
            const __VLS_121 = __VLS_120({
                ...(control),
                defaultValue: "48.00",
                readonly: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_120));
            let __VLS_124;
            /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
            GhostInputGroupText;
            // @ts-ignore
            const __VLS_125 = __VLS_asFunctionalComponent1(__VLS_124, new __VLS_124({
            // @ts-ignore
            }));
            const __VLS_126 = __VLS_125({}, ...__VLS_functionalComponentArgsRest(__VLS_125));
            var __VLS_127;
            const { default: __VLS_129 } = __VLS_nonNull(__VLS_127.slots);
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
    let __VLS_130;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_131 = __VLS_asFunctionalComponent1(__VLS_130, new __VLS_130({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_132 = __VLS_131({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_131));
    var __VLS_133;
    const { default: __VLS_135 } = __VLS_nonNull(__VLS_133.slots);
    let __VLS_136;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_137 = __VLS_asFunctionalComponent1(__VLS_136, new __VLS_136({
    // @ts-ignore
    }));
    const __VLS_138 = __VLS_137({}, ...__VLS_functionalComponentArgsRest(__VLS_137));
    var __VLS_139;
    const { default: __VLS_141 } = __VLS_nonNull(__VLS_139.slots);
    // @ts-ignore
    [];
    let __VLS_142;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_143 = __VLS_asFunctionalComponent1(__VLS_142, new __VLS_142({
    // @ts-ignore
    }));
    const __VLS_144 = __VLS_143({}, ...__VLS_functionalComponentArgsRest(__VLS_143));
    var __VLS_145;
    {
        const { default: __VLS_147 } = __VLS_nonNull(__VLS_145.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_147));
        let __VLS_148;
        /** @ts-ignore @type { | typeof GhostInputGroup | typeof GhostInputGroup} */
        GhostInputGroup;
        // @ts-ignore
        const __VLS_149 = __VLS_asFunctionalComponent1(__VLS_148, new __VLS_148({
            // @ts-ignore
            ...(field), block: true,
        }));
        const __VLS_150 = __VLS_149({
            ...(field),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_149));
        var __VLS_151;
        {
            const { default: __VLS_153 } = __VLS_nonNull(__VLS_151.slots);
            const [control] = __VLS_vSlot(__VLS_nonNull(__VLS_153));
            let __VLS_154;
            /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
            GhostInputGroupText;
            // @ts-ignore
            const __VLS_155 = __VLS_asFunctionalComponent1(__VLS_154, new __VLS_154({
            // @ts-ignore
            }));
            const __VLS_156 = __VLS_155({}, ...__VLS_functionalComponentArgsRest(__VLS_155));
            var __VLS_157;
            const { default: __VLS_159 } = __VLS_nonNull(__VLS_157.slots);
            // @ts-ignore
            [];
            let __VLS_160;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_161 = __VLS_asFunctionalComponent1(__VLS_160, new __VLS_160({
                // @ts-ignore
                ...(control), defaultValue: "48.00",
            }));
            const __VLS_162 = __VLS_161({
                ...(control),
                defaultValue: "48.00",
            }, ...__VLS_functionalComponentArgsRest(__VLS_161));
            let __VLS_165;
            /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
            GhostInputGroupText;
            // @ts-ignore
            const __VLS_166 = __VLS_asFunctionalComponent1(__VLS_165, new __VLS_165({
            // @ts-ignore
            }));
            const __VLS_167 = __VLS_166({}, ...__VLS_functionalComponentArgsRest(__VLS_166));
            var __VLS_168;
            const { default: __VLS_170 } = __VLS_nonNull(__VLS_168.slots);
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
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
