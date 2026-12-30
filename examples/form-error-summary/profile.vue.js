import { reactive, ref } from 'vue';
import { GhostForm } from '@ghostvue/vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostFormErrorSummary, GhostInput, GhostRadioGroup, GhostRadioGroupItem, } from '@ghostvue/themes';
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const value = raw;
            const issues = [];
            if (!value.name) {
                issues.push({ message: 'Enter your name.', path: ['name'] });
            }
            if (!value.email.includes('@')) {
                issues.push({
                    message: 'Enter an email address, such as sam@example.com.',
                    path: ['email'],
                });
            }
            if (!value.contact) {
                issues.push({
                    message: 'Choose how we contact you.',
                    path: ['contact'],
                });
            }
            return issues.length > 0 ? { issues } : { value };
        },
    },
};
const values = reactive({ name: '', email: 'sam', contact: '' });
// Without JavaScript the server checks the form and sends it back with these.
const initialIssues = [
    { message: 'Enter your name.', path: ['name'] },
    {
        message: 'Enter an email address, such as sam@example.com.',
        path: ['email'],
    },
    { message: 'Choose how we contact you.', path: ['contact'] },
];
const message = ref('');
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
        ...{ 'onSubmit': {} }, ...{ 'onInvalid': {} }, ...{ class: "profile" }, values: values.value, schema: __VLS_unwrap(schema, {}), initialIssues: __VLS_unwrap(initialIssues, {}),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ 'onInvalid': {} },
        ...{ class: "profile" },
        values: values.value,
        schema: __VLS_unwrap(schema, {}),
        initialIssues: __VLS_unwrap(initialIssues, {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (...[$event]) => {
            void $event;
            return (message.value = 'Profile saved.');
            // @ts-ignore
            [values, schema, initialIssues, message,];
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
    /** @type {__VLS_StyleScopedClasses['profile']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostFormErrorSummary} */
    GhostFormErrorSummary;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
    // @ts-ignore
    }));
    const __VLS_11 = __VLS_10({}, ...__VLS_functionalComponentArgsRest(__VLS_10));
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        name: "name",
    }));
    const __VLS_16 = __VLS_15({
        name: "name",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
    // @ts-ignore
    }));
    const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    // @ts-ignore
    [];
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
    // @ts-ignore
    }));
    const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    {
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_31));
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            ...(field), modelValue: (values.value.name), name: "name", autocomplete: "name", block: true,
        }));
        const __VLS_34 = __VLS_33({
            ...(field),
            modelValue: (values.value.name),
            name: "name",
            autocomplete: "name",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        // @ts-ignore
        [values,];
    }
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
    // @ts-ignore
    }));
    const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
    // @ts-ignore
    [];
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        name: "email",
    }));
    const __VLS_44 = __VLS_43({
        name: "email",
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
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
            // @ts-ignore
            ...(field), modelValue: (values.value.email), type: "email", name: "email", autocomplete: "email", block: true,
        }));
        const __VLS_62 = __VLS_61({
            ...(field),
            modelValue: (values.value.email),
            type: "email",
            name: "email",
            autocomplete: "email",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        // @ts-ignore
        [values,];
    }
    let __VLS_65;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
    // @ts-ignore
    }));
    const __VLS_67 = __VLS_66({}, ...__VLS_functionalComponentArgsRest(__VLS_66));
    // @ts-ignore
    [];
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
        // @ts-ignore
        name: "contact",
    }));
    const __VLS_72 = __VLS_71({
        name: "contact",
    }, ...__VLS_functionalComponentArgsRest(__VLS_71));
    var __VLS_73;
    const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
    let __VLS_76;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
        // @ts-ignore
        id: "profile-contact-label",
    }));
    const __VLS_78 = __VLS_77({
        id: "profile-contact-label",
    }, ...__VLS_functionalComponentArgsRest(__VLS_77));
    var __VLS_79;
    const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
    // @ts-ignore
    [];
    let __VLS_82;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
    // @ts-ignore
    }));
    const __VLS_84 = __VLS_83({}, ...__VLS_functionalComponentArgsRest(__VLS_83));
    var __VLS_85;
    {
        const { default: __VLS_87 } = __VLS_nonNull(__VLS_85.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_87));
        let __VLS_88;
        /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
        GhostRadioGroup;
        // @ts-ignore
        const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
            // @ts-ignore
            ...(field), modelValue: (values.value.contact), name: "contact", 'aria-labelledby': "profile-contact-label",
        }));
        const __VLS_90 = __VLS_89({
            ...(field),
            modelValue: (values.value.contact),
            name: "contact",
            'aria-labelledby': "profile-contact-label",
        }, ...__VLS_functionalComponentArgsRest(__VLS_89));
        var __VLS_91;
        const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "profile__choice" },
        });
        /** @type {__VLS_StyleScopedClasses['profile__choice']} */ ;
        let __VLS_94;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
            // @ts-ignore
            value: "email",
        }));
        const __VLS_96 = __VLS_95({
            value: "email",
        }, ...__VLS_functionalComponentArgsRest(__VLS_95));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "profile__choice" },
        });
        /** @type {__VLS_StyleScopedClasses['profile__choice']} */ ;
        let __VLS_99;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
            // @ts-ignore
            value: "phone",
        }));
        const __VLS_101 = __VLS_100({
            value: "phone",
        }, ...__VLS_functionalComponentArgsRest(__VLS_100));
        // @ts-ignore
        [values,];
        // @ts-ignore
        [];
    }
    let __VLS_104;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
    // @ts-ignore
    }));
    const __VLS_106 = __VLS_105({}, ...__VLS_functionalComponentArgsRest(__VLS_105));
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "profile__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['profile__actions']} */ ;
    let __VLS_109;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_110 = __VLS_asFunctionalComponent1(__VLS_109, new __VLS_109({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_111 = __VLS_110({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_110));
    var __VLS_112;
    const { default: __VLS_114 } = __VLS_nonNull(__VLS_112.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "profile__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['profile__message']} */ ;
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
