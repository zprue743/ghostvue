import { computed, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
const people = [
    { id: 'maya', name: 'Maya Okafor' },
    { id: 'daniel', name: 'Daniel Reyes' },
    { id: 'priya', name: 'Priya Natarajan' },
];
const byId = new Map(people.map((person) => [person.id, person]));
/** "No backup" is a choice of its own, so it needs a real value. */
const NONE = 'none';
const owner = ref('maya');
const backup = ref(NONE);
const saved = ref('');
const ownerTrigger = useTemplateRef('ownerTrigger');
const ownerName = computed(() => byId.get(owner.value ?? '')?.name);
function clearOwner() {
    owner.value = undefined;
    // This button is about to go away, so focus moves to the select.
    ownerTrigger.value?.focus();
}
function save() {
    // Translate the "none" value where the app saves, not in the select.
    const backupName = backup.value === NONE ? 'no backup' : byId.get(backup.value)?.name;
    saved.value = `Saved ${ownerName.value ?? ''}, ${backupName ?? ''}.`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(owner, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ class: "on-call" },
    });
    /** @type {__VLS_StyleScopedClasses['on-call']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        required: true,
    }));
    const __VLS_2 = __VLS_1({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        required: true,
    }));
    const __VLS_8 = __VLS_7({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    {
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_17));
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            modelValue: (owner.value), name: "owner", required: true, placeholder: "Choose an owner",
        }));
        const __VLS_20 = __VLS_19({
            modelValue: (owner.value),
            name: "owner",
            required: true,
            placeholder: "Choose an owner",
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        var __VLS_21;
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "on-call__row" },
        });
        /** @type {__VLS_StyleScopedClasses['on-call__row']} */ ;
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...(field), ref: "ownerTrigger", block: true,
        }));
        const __VLS_26 = __VLS_25({
            ...(field),
            ref: "ownerTrigger",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        }));
        const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
        // @ts-ignore
        [owner,];
        if (owner.value !== undefined) {
            let __VLS_35;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "outline", tone: "neutral", 'aria-label': "Clear owner",
            }));
            const __VLS_37 = __VLS_36({
                ...{ 'onClick': {} },
                variant: "outline",
                tone: "neutral",
                'aria-label': "Clear owner",
            }, ...__VLS_functionalComponentArgsRest(__VLS_36));
            let __VLS_40;
            const __VLS_41 = {
                /** @type {typeof __VLS_40.click} */
                onClick: (clearOwner),
            };
            void __VLS_41;
            var __VLS_38;
            var __VLS_39;
            const { default: __VLS_42 } = __VLS_nonNull(__VLS_38.slots);
            // @ts-ignore
            [owner,];
        }
        let __VLS_43;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
        // @ts-ignore
        }));
        const __VLS_45 = __VLS_44({}, ...__VLS_functionalComponentArgsRest(__VLS_44));
        var __VLS_46;
        const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
        const __VLS_49 = __VLS_tryAsConstant((__VLS_unwrap(people, {})));
        for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_49))) {
            let __VLS_50;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
                // @ts-ignore
                key: (person.id), value: (person.id),
            }));
            const __VLS_52 = __VLS_51({
                key: (person.id),
                value: (person.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_51));
            var __VLS_53;
            const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
            (person.name);
            // @ts-ignore
            [people,];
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
    let __VLS_56;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
    // @ts-ignore
    }));
    const __VLS_58 = __VLS_57({}, ...__VLS_functionalComponentArgsRest(__VLS_57));
    var __VLS_59;
    const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
    let __VLS_62;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
    // @ts-ignore
    }));
    const __VLS_64 = __VLS_63({}, ...__VLS_functionalComponentArgsRest(__VLS_63));
    var __VLS_65;
    const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
    // @ts-ignore
    [];
    let __VLS_68;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
    // @ts-ignore
    }));
    const __VLS_70 = __VLS_69({}, ...__VLS_functionalComponentArgsRest(__VLS_69));
    var __VLS_71;
    const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
    // @ts-ignore
    [];
    let __VLS_74;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
    // @ts-ignore
    }));
    const __VLS_76 = __VLS_75({}, ...__VLS_functionalComponentArgsRest(__VLS_75));
    var __VLS_77;
    {
        const { default: __VLS_79 } = __VLS_nonNull(__VLS_77.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_79));
        let __VLS_80;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
            // @ts-ignore
            modelValue: (__VLS_unwrap(backup, {})), name: "backup", defaultValue: (__VLS_unwrap(NONE, {})),
        }));
        const __VLS_82 = __VLS_81({
            modelValue: (__VLS_unwrap(backup, {})),
            name: "backup",
            defaultValue: (__VLS_unwrap(NONE, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_81));
        var __VLS_83;
        const { default: __VLS_85 } = __VLS_nonNull(__VLS_83.slots);
        let __VLS_86;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
            // @ts-ignore
            ...(field), block: true,
        }));
        const __VLS_88 = __VLS_87({
            ...(field),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_87));
        var __VLS_89;
        const { default: __VLS_91 } = __VLS_nonNull(__VLS_89.slots);
        let __VLS_92;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_93 = __VLS_asFunctionalComponent1(__VLS_92, new __VLS_92({
        // @ts-ignore
        }));
        const __VLS_94 = __VLS_93({}, ...__VLS_functionalComponentArgsRest(__VLS_93));
        // @ts-ignore
        [backup, NONE,];
        let __VLS_97;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_98 = __VLS_asFunctionalComponent1(__VLS_97, new __VLS_97({
        // @ts-ignore
        }));
        const __VLS_99 = __VLS_98({}, ...__VLS_functionalComponentArgsRest(__VLS_98));
        var __VLS_100;
        const { default: __VLS_102 } = __VLS_nonNull(__VLS_100.slots);
        let __VLS_103;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_104 = __VLS_asFunctionalComponent1(__VLS_103, new __VLS_103({
            // @ts-ignore
            value: (__VLS_unwrap(NONE, {})),
        }));
        const __VLS_105 = __VLS_104({
            value: (__VLS_unwrap(NONE, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_104));
        var __VLS_106;
        const { default: __VLS_108 } = __VLS_nonNull(__VLS_106.slots);
        // @ts-ignore
        [NONE,];
        const __VLS_109 = __VLS_tryAsConstant((__VLS_unwrap(people, {})));
        for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_109))) {
            let __VLS_110;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_111 = __VLS_asFunctionalComponent1(__VLS_110, new __VLS_110({
                // @ts-ignore
                key: (person.id), value: (person.id),
            }));
            const __VLS_112 = __VLS_111({
                key: (person.id),
                value: (person.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_111));
            var __VLS_113;
            const { default: __VLS_115 } = __VLS_nonNull(__VLS_113.slots);
            (person.name);
            // @ts-ignore
            [people,];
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
    let __VLS_116;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_117 = __VLS_asFunctionalComponent1(__VLS_116, new __VLS_116({
        // @ts-ignore
        type: "submit", ...{ class: "on-call__save" },
    }));
    const __VLS_118 = __VLS_117({
        type: "submit",
        ...{ class: "on-call__save" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_117));
    /** @type {__VLS_StyleScopedClasses['on-call__save']} */ ;
    var __VLS_119;
    const { default: __VLS_121 } = __VLS_nonNull(__VLS_119.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "on-call__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['on-call__status']} */ ;
    (__VLS_unwrap(saved, {}));
    // @ts-ignore
    [saved,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
