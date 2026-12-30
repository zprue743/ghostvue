import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostCheckbox, GhostCheckboxGroup, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, } from '@ghostvue/themes';
const projectOptions = [
    {
        value: 'mentions',
        label: 'Comments and mentions',
        description: 'Someone replies to you or mentions you by name.',
    },
    {
        value: 'assignments',
        label: 'Task assignments',
        description: 'A task is assigned to you or its due date changes.',
    },
    {
        value: 'digest',
        label: 'Weekly digest',
        description: 'A Monday summary of activity across your projects.',
    },
];
const accountOptions = [
    {
        value: 'security',
        label: 'Security alerts',
        description: 'New sign-ins and password changes. Required by your workspace.',
        locked: true,
    },
    {
        value: 'billing',
        label: 'Billing receipts',
        description: 'Invoices, payment confirmations, and failed charges.',
    },
];
const projectDefaults = [
    'mentions',
    'assignments',
];
const accountDefaults = ['security'];
// The consumer owns these arrays. The group emits new arrays and never
// mutates them.
const project = ref([...projectDefaults]);
const account = ref([...accountDefaults]);
const submittedValues = ref(null);
// Select-all counts enabled options only so disabled choices never trap it in mixed.
const projectEnabled = computed(() => projectOptions.filter((option) => !option.locked).map((o) => o.value));
const projectOnCount = computed(() => projectEnabled.value.filter((v) => project.value.includes(v)).length);
const allProject = computed(() => projectEnabled.value.length > 0 &&
    projectOnCount.value === projectEnabled.value.length);
const someProject = computed(() => projectOnCount.value > 0 && !allProject.value);
function setAllProject(checked) {
    const enabled = new Set(projectEnabled.value);
    project.value = checked
        ? [
            ...project.value,
            ...projectEnabled.value.filter((v) => !project.value.includes(v)),
        ]
        : project.value.filter((v) => !enabled.has(v));
}
// Listen to native `change` (user activation only), never `update:modelValue`
// which also fires on native form reset.
function onAllProjectChange(event) {
    if (event.target instanceof HTMLInputElement) {
        setAllProject(event.target.checked);
    }
}
function restoreDefaults() {
    project.value = [...projectDefaults];
    account.value = [...accountDefaults];
    submittedValues.value = null;
}
function clearSaved() {
    submittedValues.value = null;
}
function save(event) {
    const form = event.currentTarget;
    submittedValues.value = new FormData(form)
        .getAll('notifications')
        .filter((entry) => typeof entry === 'string');
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(projectEnabled, {});
    __VLS_withDotValue(submittedValues, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__readout-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__readout-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs']} */ ;
    /** @type {__VLS_StyleScopedClasses['prefs__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onChange: (clearSaved) },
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
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        modelValue: (__VLS_unwrap(project, {})), name: "notifications", 'aria-describedby': "prefs-project-hint",
    }));
    const __VLS_9 = __VLS_8({
        modelValue: (__VLS_unwrap(project, {})),
        name: "notifications",
        'aria-describedby': "prefs-project-hint",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "prefs-project-hint",
        ...{ class: "prefs__group-hint" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group-hint']} */ ;
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ class: "pref" },
    }));
    const __VLS_15 = __VLS_14({
        ...{ class: "pref" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    /** @type {__VLS_StyleScopedClasses['pref']} */ ;
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    {
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_24));
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            ...{ 'onChange': {} }, ...(field), modelValue: (__VLS_unwrap(allProject, {})), indeterminate: (__VLS_unwrap(someProject, {})),
        }));
        const __VLS_27 = __VLS_26({
            ...{ 'onChange': {} },
            ...(field),
            modelValue: (__VLS_unwrap(allProject, {})),
            indeterminate: (__VLS_unwrap(someProject, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        let __VLS_30;
        const __VLS_31 = {
            /** @type {typeof __VLS_30.change} */
            onChange: (onAllProjectChange),
        };
        void __VLS_31;
        var __VLS_28;
        var __VLS_29;
        // @ts-ignore
        [project, allProject, someProject,];
    }
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
    // @ts-ignore
    }));
    const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
    var __VLS_35;
    const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
    // @ts-ignore
    [];
    let __VLS_38;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
    // @ts-ignore
    }));
    const __VLS_40 = __VLS_39({}, ...__VLS_functionalComponentArgsRest(__VLS_39));
    var __VLS_41;
    const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
    (__VLS_unwrap(projectOnCount, {}));
    (projectEnabled.value.length);
    // @ts-ignore
    [projectOnCount, projectEnabled,];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__children" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__children']} */ ;
    const __VLS_44 = __VLS_tryAsConstant((__VLS_unwrap(projectOptions, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_44))) {
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            key: (option.value), disabled: (Boolean(option.locked)), ...{ class: "pref" },
        }));
        const __VLS_47 = __VLS_46({
            key: (option.value),
            disabled: (Boolean(option.locked)),
            ...{ class: "pref" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_46));
        /** @type {__VLS_StyleScopedClasses['pref']} */ ;
        var __VLS_48;
        const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
        let __VLS_51;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
        // @ts-ignore
        }));
        const __VLS_53 = __VLS_52({}, ...__VLS_functionalComponentArgsRest(__VLS_52));
        var __VLS_54;
        {
            const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_56));
            let __VLS_57;
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                // @ts-ignore
                ...(field), value: (option.value),
            }));
            const __VLS_59 = __VLS_58({
                ...(field),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_58));
            // @ts-ignore
            [projectOptions,];
        }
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
        (option.label);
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
        (option.description);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_74;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
        // @ts-ignore
        modelValue: (__VLS_unwrap(account, {})), name: "notifications", 'aria-describedby': "prefs-account-hint", ...{ class: "prefs__group--separated" },
    }));
    const __VLS_76 = __VLS_75({
        modelValue: (__VLS_unwrap(account, {})),
        name: "notifications",
        'aria-describedby': "prefs-account-hint",
        ...{ class: "prefs__group--separated" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_75));
    /** @type {__VLS_StyleScopedClasses['prefs__group--separated']} */ ;
    var __VLS_77;
    const { default: __VLS_79 } = __VLS_nonNull(__VLS_77.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "prefs-account-hint",
        ...{ class: "prefs__group-hint" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__group-hint']} */ ;
    const __VLS_80 = __VLS_tryAsConstant((__VLS_unwrap(accountOptions, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_80))) {
        let __VLS_81;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
            // @ts-ignore
            key: (option.value), disabled: (Boolean(option.locked)), ...{ class: "pref" },
        }));
        const __VLS_83 = __VLS_82({
            key: (option.value),
            disabled: (Boolean(option.locked)),
            ...{ class: "pref" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_82));
        /** @type {__VLS_StyleScopedClasses['pref']} */ ;
        var __VLS_84;
        const { default: __VLS_86 } = __VLS_nonNull(__VLS_84.slots);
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
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_94 = __VLS_asFunctionalComponent1(__VLS_93, new __VLS_93({
                // @ts-ignore
                ...(field), value: (option.value),
            }));
            const __VLS_95 = __VLS_94({
                ...(field),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_94));
            // @ts-ignore
            [account, accountOptions,];
        }
        let __VLS_98;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_99 = __VLS_asFunctionalComponent1(__VLS_98, new __VLS_98({
        // @ts-ignore
        }));
        const __VLS_100 = __VLS_99({}, ...__VLS_functionalComponentArgsRest(__VLS_99));
        var __VLS_101;
        const { default: __VLS_103 } = __VLS_nonNull(__VLS_101.slots);
        (option.label);
        // @ts-ignore
        [];
        let __VLS_104;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
        // @ts-ignore
        }));
        const __VLS_106 = __VLS_105({}, ...__VLS_functionalComponentArgsRest(__VLS_105));
        var __VLS_107;
        const { default: __VLS_109 } = __VLS_nonNull(__VLS_107.slots);
        (option.description);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
        ...{ class: "prefs__readout" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__readout']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__readout-row" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__readout-row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
    (JSON.stringify([...__VLS_unwrap(project, {}), ...__VLS_unwrap(account, {})]));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "prefs__readout-row" },
    });
    /** @type {__VLS_StyleScopedClasses['prefs__readout-row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
    (submittedValues.value === null
        ? 'Submit to inspect getAll("notifications")'
        : JSON.stringify(submittedValues.value));
    {
        const { footer: __VLS_110 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "prefs__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['prefs__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "prefs__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['prefs__status']} */ ;
        (submittedValues.value === null
            ? ''
            : `Saved ${submittedValues.value.length} preference${submittedValues.value.length === 1 ? '' : 's'}.`);
        let __VLS_111;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_112 = __VLS_asFunctionalComponent1(__VLS_111, new __VLS_111({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral", ...{ class: "prefs__action" },
        }));
        const __VLS_113 = __VLS_112({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            tone: "neutral",
            ...{ class: "prefs__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_112));
        let __VLS_116;
        const __VLS_117 = {
            /** @type {typeof __VLS_116.click} */
            onClick: (restoreDefaults),
        };
        void __VLS_117;
        /** @type {__VLS_StyleScopedClasses['prefs__action']} */ ;
        var __VLS_114;
        var __VLS_115;
        const { default: __VLS_118 } = __VLS_nonNull(__VLS_114.slots);
        // @ts-ignore
        [project, account, submittedValues, submittedValues, submittedValues, submittedValues, submittedValues,];
        let __VLS_119;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_120 = __VLS_asFunctionalComponent1(__VLS_119, new __VLS_119({
            // @ts-ignore
            type: "submit", ...{ class: "prefs__action" },
        }));
        const __VLS_121 = __VLS_120({
            type: "submit",
            ...{ class: "prefs__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_120));
        /** @type {__VLS_StyleScopedClasses['prefs__action']} */ ;
        var __VLS_122;
        const { default: __VLS_124 } = __VLS_nonNull(__VLS_122.slots);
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
