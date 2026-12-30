import { reactive, ref } from 'vue';
import { GhostForm } from '@ghostvue/vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostFormErrorSummary, GhostInput, GhostTabs, GhostTabsContent, GhostTabsList, GhostTabsTrigger, } from '@ghostvue/themes';
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const value = raw;
            const issues = [];
            if (!value.team.name) {
                issues.push({ message: 'Enter a team name.', path: ['team', 'name'] });
            }
            if (!value.billing.email.includes('@')) {
                issues.push({
                    message: 'Enter an email address for invoices.',
                    path: ['billing', 'email'],
                });
            }
            return issues.length > 0 ? { issues } : { value };
        },
    },
};
const values = reactive({
    team: { name: '' },
    billing: { email: '' },
});
const tab = ref('team');
const message = ref('');
/** The first part of the path is the tab that holds the field. */
function openTab({ item }) {
    tab.value = item.path?.split('.')[0] ?? tab.value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(message, {});
    __VLS_withDotValue(values, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ 'onInvalid': {} }, ...{ class: "settings" }, values: values.value, schema: __VLS_unwrap(schema, {}),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ 'onInvalid': {} },
        ...{ class: "settings" },
        values: values.value,
        schema: __VLS_unwrap(schema, {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (...[$event]) => {
            void $event;
            return (message.value = 'Settings saved.');
            // @ts-ignore
            [values, schema, message,];
        },
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.invalid} */
        onInvalid: (...[$event]) => {
            void $event;
            return (message.value = '');
            // @ts-ignore
            [message,];
        },
    };
    void __VLS_7;
    /** @type {__VLS_StyleScopedClasses['settings']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostFormErrorSummary} */
    GhostFormErrorSummary;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_11 = __VLS_10({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
    let __VLS_14;
    const __VLS_15 = {
        /** @type {typeof __VLS_14.select} */
        onSelect: (openTab),
    };
    void __VLS_15;
    var __VLS_12;
    var __VLS_13;
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostTabs | typeof GhostTabs} */
    GhostTabs;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        modelValue: (__VLS_unwrap(tab, {})),
    }));
    const __VLS_18 = __VLS_17({
        modelValue: (__VLS_unwrap(tab, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "settings__tabs" },
    });
    /** @type {__VLS_StyleScopedClasses['settings__tabs']} */ ;
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostTabsList | typeof GhostTabsList} */
    GhostTabsList;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        'aria-label': "Team settings",
    }));
    const __VLS_24 = __VLS_23({
        'aria-label': "Team settings",
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
    GhostTabsTrigger;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        value: "team",
    }));
    const __VLS_30 = __VLS_29({
        value: "team",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    // @ts-ignore
    [tab,];
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
    GhostTabsTrigger;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        // @ts-ignore
        value: "billing",
    }));
    const __VLS_36 = __VLS_35({
        value: "billing",
    }, ...__VLS_functionalComponentArgsRest(__VLS_35));
    var __VLS_37;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
    GhostTabsContent;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
        // @ts-ignore
        value: "team",
    }));
    const __VLS_42 = __VLS_41({
        value: "team",
    }, ...__VLS_functionalComponentArgsRest(__VLS_41));
    var __VLS_43;
    const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
    let __VLS_46;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
        // @ts-ignore
        name: "team.name",
    }));
    const __VLS_48 = __VLS_47({
        name: "team.name",
    }, ...__VLS_functionalComponentArgsRest(__VLS_47));
    var __VLS_49;
    const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
    // @ts-ignore
    }));
    const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
    var __VLS_55;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
    // @ts-ignore
    [];
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
    // @ts-ignore
    }));
    const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
    var __VLS_61;
    {
        const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_63));
        let __VLS_64;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
            // @ts-ignore
            ...(field), modelValue: (values.value.team.name), name: "team-name", autocomplete: "organization", block: true,
        }));
        const __VLS_66 = __VLS_65({
            ...(field),
            modelValue: (values.value.team.name),
            name: "team-name",
            autocomplete: "organization",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_65));
        // @ts-ignore
        [values,];
    }
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
    // @ts-ignore
    }));
    const __VLS_71 = __VLS_70({}, ...__VLS_functionalComponentArgsRest(__VLS_70));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_74;
    /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
    GhostTabsContent;
    // @ts-ignore
    const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
        // @ts-ignore
        value: "billing",
    }));
    const __VLS_76 = __VLS_75({
        value: "billing",
    }, ...__VLS_functionalComponentArgsRest(__VLS_75));
    var __VLS_77;
    const { default: __VLS_79 } = __VLS_nonNull(__VLS_77.slots);
    let __VLS_80;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
        // @ts-ignore
        name: "billing.email",
    }));
    const __VLS_82 = __VLS_81({
        name: "billing.email",
    }, ...__VLS_functionalComponentArgsRest(__VLS_81));
    var __VLS_83;
    const { default: __VLS_85 } = __VLS_nonNull(__VLS_83.slots);
    let __VLS_86;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
    // @ts-ignore
    }));
    const __VLS_88 = __VLS_87({}, ...__VLS_functionalComponentArgsRest(__VLS_87));
    var __VLS_89;
    const { default: __VLS_91 } = __VLS_nonNull(__VLS_89.slots);
    // @ts-ignore
    [];
    let __VLS_92;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_93 = __VLS_asFunctionalComponent1(__VLS_92, new __VLS_92({
    // @ts-ignore
    }));
    const __VLS_94 = __VLS_93({}, ...__VLS_functionalComponentArgsRest(__VLS_93));
    var __VLS_95;
    {
        const { default: __VLS_97 } = __VLS_nonNull(__VLS_95.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_97));
        let __VLS_98;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_99 = __VLS_asFunctionalComponent1(__VLS_98, new __VLS_98({
            // @ts-ignore
            ...(field), modelValue: (values.value.billing.email), type: "email", name: "invoice-email", autocomplete: "email", block: true,
        }));
        const __VLS_100 = __VLS_99({
            ...(field),
            modelValue: (values.value.billing.email),
            type: "email",
            name: "invoice-email",
            autocomplete: "email",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_99));
        // @ts-ignore
        [values,];
    }
    let __VLS_103;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_104 = __VLS_asFunctionalComponent1(__VLS_103, new __VLS_103({
    // @ts-ignore
    }));
    const __VLS_105 = __VLS_104({}, ...__VLS_functionalComponentArgsRest(__VLS_104));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "settings__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['settings__actions']} */ ;
    let __VLS_108;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_109 = __VLS_asFunctionalComponent1(__VLS_108, new __VLS_108({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_110 = __VLS_109({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_109));
    var __VLS_111;
    const { default: __VLS_113 } = __VLS_nonNull(__VLS_111.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "settings__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['settings__message']} */ ;
    (message.value);
    // @ts-ignore
    [message,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
