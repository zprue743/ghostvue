import { computed, reactive, ref } from 'vue';
import { GhostButton, GhostCard, GhostCheckbox, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, } from '@ghostvue/themes';
/*
 * Deterministic seed data. Project activity starts partly on, so the
 * select-all row shows the mixed state on first render. Security alerts are
 * on and locked: workspace policy, not the member, owns that choice.
 */
const projectSeed = [
    {
        id: 'mentions',
        label: 'Comments and mentions',
        description: 'Someone replies to you or mentions you by name.',
        enabled: true,
    },
    {
        id: 'assignments',
        label: 'Task assignments',
        description: 'A task is assigned to you or its due date changes.',
        enabled: true,
    },
    {
        id: 'digest',
        label: 'Weekly digest',
        description: 'A Monday summary of activity across your projects.',
        enabled: false,
    },
];
const accountSeed = [
    {
        id: 'billing',
        label: 'Billing receipts',
        description: 'Invoices, payment confirmations, and failed charges.',
        enabled: false,
    },
];
const project = reactive(projectSeed.map((item) => ({ ...item })));
const account = reactive(accountSeed.map((item) => ({ ...item })));
const saved = ref(false);
const projectOn = computed(() => project.filter((item) => item.enabled).length);
const allProject = computed(() => projectOn.value === project.length);
// Mixed is display state derived here; the v-model below stays boolean.
const someProject = computed(() => projectOn.value > 0 && !allProject.value);
function setAllProject(enabled) {
    for (const item of project)
        item.enabled = enabled;
}
function restoreDefaults() {
    project.forEach((item, index) => {
        item.enabled = projectSeed[index]?.enabled ?? false;
    });
    account.forEach((item, index) => {
        item.enabled = accountSeed[index]?.enabled ?? false;
    });
    saved.value = false;
}
function save() {
    saved.value = true;
}
function resetSaved() {
    saved.value = false;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(project, {});
    __VLS_withDotValue(saved, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['prefs__group']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__group']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__children']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onChange: (resetSaved) },
        ...{ class: "prefs" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "prefs-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "prefs-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "prefs__header" },
        });
        /** @type {__VLS_StyleScopedClasses['prefs__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "prefs-title",
            ...{ class: "prefs__title" },
        });
        /** @type {__VLS_StyleScopedClasses['prefs__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "prefs__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['prefs__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__groups" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__groups']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__group" },
        role: "group",
        'aria-labelledby': "prefs-project-title",
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__group-header" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group-header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: "prefs-project-title",
        ...{ class: "prefs__group-title" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group-title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "prefs__group-hint" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group-hint']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__options" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__options']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        ...{ class: "pref" },
    }));
    const __VLS_9 = __VLS_8({
        ...{ class: "pref" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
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
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...(field), modelValue: (__VLS_unwrap(allProject, {})), indeterminate: (__VLS_unwrap(someProject, {})),
        }));
        const __VLS_21 = __VLS_20({
            ...{ 'onUpdate:modelValue': {} },
            ...(field),
            modelValue: (__VLS_unwrap(allProject, {})),
            indeterminate: (__VLS_unwrap(someProject, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        let __VLS_24;
        const __VLS_25 = {
            /** @type {typeof __VLS_24.'update:modelValue'} */
            'onUpdate:modelValue': (setAllProject),
        };
        void __VLS_25;
        var __VLS_22;
        var __VLS_23;
        // @ts-ignore
        [allProject, someProject,];
    }
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
    // @ts-ignore
    }));
    const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
    // @ts-ignore
    [];
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
    // @ts-ignore
    }));
    const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
    var __VLS_35;
    const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
    (__VLS_unwrap(projectOn, {}));
    (project.value.length);
    // @ts-ignore
    [projectOn, project,];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__children" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__children']} */ ;
    const __VLS_38 = __VLS_tryAsConstant((project.value));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_38))) {
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            key: (item.id), ...{ class: "pref" },
        }));
        const __VLS_41 = __VLS_40({
            key: (item.id),
            ...{ class: "pref" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        /** @type {__VLS_StyleScopedClasses['pref']} */ ;
        var __VLS_42;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
        // @ts-ignore
        }));
        const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
        var __VLS_48;
        {
            const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_50));
            let __VLS_51;
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                // @ts-ignore
                ...(field), modelValue: (item.enabled), name: "notifications", value: (item.id),
            }));
            const __VLS_53 = __VLS_52({
                ...(field),
                modelValue: (item.enabled),
                name: "notifications",
                value: (item.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_52));
            // @ts-ignore
            [project,];
        }
        let __VLS_56;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
        // @ts-ignore
        }));
        const __VLS_58 = __VLS_57({}, ...__VLS_functionalComponentArgsRest(__VLS_57));
        var __VLS_59;
        const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
        (item.label);
        // @ts-ignore
        [];
        let __VLS_62;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
        // @ts-ignore
        }));
        const __VLS_64 = __VLS_63({}, ...__VLS_functionalComponentArgsRest(__VLS_63));
        var __VLS_65;
        const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
        (item.description);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__group" },
        role: "group",
        'aria-labelledby': "prefs-account-title",
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__group-header" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group-header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: "prefs-account-title",
        ...{ class: "prefs__group-title" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group-title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "prefs__group-hint" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group-hint']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__options" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__options']} */ ;
    let __VLS_68;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
        // @ts-ignore
        ...{ class: "pref" }, disabled: true,
    }));
    const __VLS_70 = __VLS_69({
        ...{ class: "pref" },
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_69));
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    var __VLS_71;
    const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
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
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
            // @ts-ignore
            ...(field), modelValue: (true), name: "notifications", value: "security",
        }));
        const __VLS_82 = __VLS_81({
            ...(field),
            modelValue: (true),
            name: "notifications",
            value: "security",
        }, ...__VLS_functionalComponentArgsRest(__VLS_81));
        // @ts-ignore
        [];
    }
    let __VLS_85;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
    // @ts-ignore
    }));
    const __VLS_87 = __VLS_86({}, ...__VLS_functionalComponentArgsRest(__VLS_86));
    var __VLS_88;
    const { default: __VLS_90 } = __VLS_nonNull(__VLS_88.slots);
    // @ts-ignore
    [];
    let __VLS_91;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
    // @ts-ignore
    }));
    const __VLS_93 = __VLS_92({}, ...__VLS_functionalComponentArgsRest(__VLS_92));
    var __VLS_94;
    const { default: __VLS_96 } = __VLS_nonNull(__VLS_94.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    const __VLS_97 = __VLS_tryAsConstant((__VLS_unwrap(account, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_97))) {
        let __VLS_98;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_99 = __VLS_asFunctionalComponent1(__VLS_98, new __VLS_98({
            // @ts-ignore
            key: (item.id), ...{ class: "pref" },
        }));
        const __VLS_100 = __VLS_99({
            key: (item.id),
            ...{ class: "pref" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_99));
        /** @type {__VLS_StyleScopedClasses['pref']} */ ;
        var __VLS_101;
        const { default: __VLS_103 } = __VLS_nonNull(__VLS_101.slots);
        let __VLS_104;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
        // @ts-ignore
        }));
        const __VLS_106 = __VLS_105({}, ...__VLS_functionalComponentArgsRest(__VLS_105));
        var __VLS_107;
        {
            const { default: __VLS_109 } = __VLS_nonNull(__VLS_107.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_109));
            let __VLS_110;
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_111 = __VLS_asFunctionalComponent1(__VLS_110, new __VLS_110({
                // @ts-ignore
                ...(field), modelValue: (item.enabled), name: "notifications", value: (item.id),
            }));
            const __VLS_112 = __VLS_111({
                ...(field),
                modelValue: (item.enabled),
                name: "notifications",
                value: (item.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_111));
            // @ts-ignore
            [account,];
        }
        let __VLS_115;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_116 = __VLS_asFunctionalComponent1(__VLS_115, new __VLS_115({
        // @ts-ignore
        }));
        const __VLS_117 = __VLS_116({}, ...__VLS_functionalComponentArgsRest(__VLS_116));
        var __VLS_118;
        const { default: __VLS_120 } = __VLS_nonNull(__VLS_118.slots);
        (item.label);
        // @ts-ignore
        [];
        let __VLS_121;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_122 = __VLS_asFunctionalComponent1(__VLS_121, new __VLS_121({
        // @ts-ignore
        }));
        const __VLS_123 = __VLS_122({}, ...__VLS_functionalComponentArgsRest(__VLS_122));
        var __VLS_124;
        const { default: __VLS_126 } = __VLS_nonNull(__VLS_124.slots);
        (item.description);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_127 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "prefs__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['prefs__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "prefs__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['prefs__status']} */ ;
        (saved.value ? 'Preferences saved.' : '');
        let __VLS_128;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_129 = __VLS_asFunctionalComponent1(__VLS_128, new __VLS_128({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral", ...{ class: "prefs__action" },
        }));
        const __VLS_130 = __VLS_129({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            tone: "neutral",
            ...{ class: "prefs__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_129));
        let __VLS_133;
        const __VLS_134 = {
            /** @type {typeof __VLS_133.click} */
            onClick: (restoreDefaults),
        };
        void __VLS_134;
        /** @type {__VLS_StyleScopedClasses['prefs__action']} */ ;
        var __VLS_131;
        var __VLS_132;
        const { default: __VLS_135 } = __VLS_nonNull(__VLS_131.slots);
        // @ts-ignore
        [saved,];
        let __VLS_136;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_137 = __VLS_asFunctionalComponent1(__VLS_136, new __VLS_136({
            // @ts-ignore
            type: "submit", ...{ class: "prefs__action" },
        }));
        const __VLS_138 = __VLS_137({
            type: "submit",
            ...{ class: "prefs__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_137));
        /** @type {__VLS_StyleScopedClasses['prefs__action']} */ ;
        var __VLS_139;
        const { default: __VLS_141 } = __VLS_nonNull(__VLS_139.slots);
        // @ts-ignore
        [];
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
