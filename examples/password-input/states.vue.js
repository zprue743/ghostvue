import { GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostPasswordInput, } from '@ghostvue/themes';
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
        ...{ class: "password-states" },
    });
    /** @type {__VLS_StyleScopedClasses['password-states']} */ ;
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
            /** @ts-ignore @type { | typeof GhostPasswordInput} */
            GhostPasswordInput;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                ...(field), messages: ({ toggle: `Show ${label.toLowerCase()} password` }), size: size, autocomplete: "off", defaultValue: "correct horse", block: true,
            }));
            const __VLS_21 = __VLS_20({
                ...(field),
                messages: ({ toggle: `Show ${label.toLowerCase()} password` }),
                size: size,
                autocomplete: "off",
                defaultValue: "correct horse",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
    // @ts-ignore
    }));
    const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
    // @ts-ignore
    }));
    const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    // @ts-ignore
    [];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    {
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_41));
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostPasswordInput} */
        GhostPasswordInput;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
            // @ts-ignore
            ...(field), messages: ({ toggle: 'Show visible password' }), autocomplete: "off", defaultValue: "correct horse", defaultRevealed: true, block: true,
        }));
        const __VLS_44 = __VLS_43({
            ...(field),
            messages: ({ toggle: 'Show visible password' }),
            autocomplete: "off",
            defaultValue: "correct horse",
            defaultRevealed: true,
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_43));
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        invalid: true,
    }));
    const __VLS_49 = __VLS_48({
        invalid: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_48));
    var __VLS_50;
    const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
    let __VLS_53;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
    // @ts-ignore
    }));
    const __VLS_55 = __VLS_54({}, ...__VLS_functionalComponentArgsRest(__VLS_54));
    var __VLS_56;
    const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
    // @ts-ignore
    [];
    let __VLS_59;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
    // @ts-ignore
    }));
    const __VLS_61 = __VLS_60({}, ...__VLS_functionalComponentArgsRest(__VLS_60));
    var __VLS_62;
    {
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_64));
        let __VLS_65;
        /** @ts-ignore @type { | typeof GhostPasswordInput} */
        GhostPasswordInput;
        // @ts-ignore
        const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
            // @ts-ignore
            ...(field), messages: ({ toggle: 'Show invalid password' }), autocomplete: "off", defaultValue: "horse", block: true,
        }));
        const __VLS_67 = __VLS_66({
            ...(field),
            messages: ({ toggle: 'Show invalid password' }),
            autocomplete: "off",
            defaultValue: "horse",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_66));
        // @ts-ignore
        [];
    }
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
    // @ts-ignore
    }));
    const __VLS_72 = __VLS_71({}, ...__VLS_functionalComponentArgsRest(__VLS_71));
    var __VLS_73;
    const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_76;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
    // @ts-ignore
    }));
    const __VLS_78 = __VLS_77({}, ...__VLS_functionalComponentArgsRest(__VLS_77));
    var __VLS_79;
    const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
    let __VLS_82;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
    // @ts-ignore
    }));
    const __VLS_84 = __VLS_83({}, ...__VLS_functionalComponentArgsRest(__VLS_83));
    var __VLS_85;
    const { default: __VLS_87 } = __VLS_nonNull(__VLS_85.slots);
    // @ts-ignore
    [];
    let __VLS_88;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
    // @ts-ignore
    }));
    const __VLS_90 = __VLS_89({}, ...__VLS_functionalComponentArgsRest(__VLS_89));
    var __VLS_91;
    {
        const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_93));
        let __VLS_94;
        /** @ts-ignore @type { | typeof GhostPasswordInput} */
        GhostPasswordInput;
        // @ts-ignore
        const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
            // @ts-ignore
            ...(field), messages: ({ toggle: 'Show read-only password' }), autocomplete: "off", defaultValue: "correct horse", readonly: true, block: true,
        }));
        const __VLS_96 = __VLS_95({
            ...(field),
            messages: ({ toggle: 'Show read-only password' }),
            autocomplete: "off",
            defaultValue: "correct horse",
            readonly: true,
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_95));
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_99;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_101 = __VLS_100({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_100));
    var __VLS_102;
    const { default: __VLS_104 } = __VLS_nonNull(__VLS_102.slots);
    let __VLS_105;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_106 = __VLS_asFunctionalComponent1(__VLS_105, new __VLS_105({
    // @ts-ignore
    }));
    const __VLS_107 = __VLS_106({}, ...__VLS_functionalComponentArgsRest(__VLS_106));
    var __VLS_108;
    const { default: __VLS_110 } = __VLS_nonNull(__VLS_108.slots);
    // @ts-ignore
    [];
    let __VLS_111;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_112 = __VLS_asFunctionalComponent1(__VLS_111, new __VLS_111({
    // @ts-ignore
    }));
    const __VLS_113 = __VLS_112({}, ...__VLS_functionalComponentArgsRest(__VLS_112));
    var __VLS_114;
    {
        const { default: __VLS_116 } = __VLS_nonNull(__VLS_114.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_116));
        let __VLS_117;
        /** @ts-ignore @type { | typeof GhostPasswordInput} */
        GhostPasswordInput;
        // @ts-ignore
        const __VLS_118 = __VLS_asFunctionalComponent1(__VLS_117, new __VLS_117({
            // @ts-ignore
            ...(field), messages: ({ toggle: 'Show disabled password' }), autocomplete: "off", defaultValue: "correct horse", block: true,
        }));
        const __VLS_119 = __VLS_118({
            ...(field),
            messages: ({ toggle: 'Show disabled password' }),
            autocomplete: "off",
            defaultValue: "correct horse",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_118));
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
