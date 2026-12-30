import { reactive, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostForm, GhostInlineAlert, GhostInput, } from '@ghostvue/themes';
/*
 * Any Standard Schema v1 validator (Zod, Valibot, ArkType) satisfies this
 * interface. Shown inline to make the ~standard input -> output contract clear.
 */
const profileSchema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const data = raw;
            const issues = [];
            const displayName = data.displayName.trim();
            if (displayName.length === 0) {
                issues.push({
                    message: 'Enter a display name.',
                    path: ['displayName'],
                });
            }
            const supportEmail = data.supportEmail.trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
                issues.push({
                    message: 'Enter an address like team@company.com.',
                    path: [{ key: 'supportEmail' }],
                });
            }
            const parsedSeats = Number(data.seatLimit.trim());
            if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
                issues.push({
                    message: 'Seat limit must be a whole number of at least 1.',
                    path: ['seatLimit'],
                });
            }
            const postalCode = data.billing.postalCode.trim();
            if (postalCode.length < 3) {
                issues.push({
                    message: 'Enter a valid billing postal code.',
                    path: ['billing', 'postalCode'],
                });
            }
            const webhooks = [];
            data.webhooks.forEach((entry, index) => {
                try {
                    webhooks.push({ url: new URL(entry.url.trim()) });
                }
                catch {
                    issues.push({
                        message: 'Enter a full https:// webhook URL.',
                        path: ['webhooks', index, 'url'],
                    });
                }
            });
            if (parsedSeats > 100 && webhooks.length === 0) {
                issues.push({
                    message: 'Plans above 100 seats require at least one audit webhook.',
                });
            }
            if (issues.length > 0) {
                return { issues };
            }
            return {
                value: {
                    displayName,
                    supportEmail,
                    seatLimit: parsedSeats,
                    billing: { postalCode },
                    webhooks,
                },
            };
        },
    },
};
const initialValues = () => ({
    displayName: 'Ada Lovelace',
    supportEmail: 'ada@analytical-engines.org',
    seatLimit: '25',
    billing: { postalCode: 'EC1A 1BB' },
    webhooks: [{ url: 'https://hooks.analytical.engine/audit' }],
});
const values = reactive(initialValues());
const billingId = 'org_01J9XK2M8P';
const lastSavedSummary = ref('');
function handleSave({ output, setFieldErrors, waitUntil, }) {
    waitUntil(Promise.resolve().then(() => {
        if (output.supportEmail.endsWith('@blocked.example')) {
            setFieldErrors('supportEmail', [
                'Use a verified workspace domain for support alerts.',
            ]);
            return;
        }
        lastSavedSummary.value = `Saved ${String(output.seatLimit)} seats for ${output.displayName} (${output.webhooks[0]?.url.hostname ?? 'no webhook'}).`;
    }));
}
function handleReset() {
    Object.assign(values, initialValues());
    lastSavedSummary.value = '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(values, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['profile-schema-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-schema-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-schema-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-schema-form__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-schema-form__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-schema-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-schema-form__action']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ 'onReset': {} }, ...{ class: "profile-schema-form" }, schema: (__VLS_unwrap(profileSchema, {})), values: (values.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ 'onReset': {} },
        ...{ class: "profile-schema-form" },
        schema: (__VLS_unwrap(profileSchema, {})),
        values: (values.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (handleSave),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.reset} */
        onReset: (handleReset),
    };
    void __VLS_7;
    /** @type {__VLS_StyleScopedClasses['profile-schema-form']} */ ;
    var __VLS_3;
    var __VLS_4;
    {
        const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [{ formErrors, isSubmitting }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
        GhostCard;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            as: "section", 'aria-labelledby': "form-profile-title",
        }));
        const __VLS_11 = __VLS_10({
            as: "section",
            'aria-labelledby': "form-profile-title",
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        {
            const { header: __VLS_15 } = __VLS_nonNull(__VLS_12.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "profile-schema-form__header" },
            });
            /** @type {__VLS_StyleScopedClasses['profile-schema-form__header']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
                id: "form-profile-title",
                ...{ class: "profile-schema-form__title" },
            });
            /** @type {__VLS_StyleScopedClasses['profile-schema-form__title']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "profile-schema-form__lead" },
            });
            /** @type {__VLS_StyleScopedClasses['profile-schema-form__lead']} */ ;
            // @ts-ignore
            [profileSchema, values,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "profile-schema-form__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['profile-schema-form__fields']} */ ;
        if (formErrors.length > 0) {
            let __VLS_16;
            /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
            GhostInlineAlert;
            // @ts-ignore
            const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                announce: "alert", tone: "danger",
            }));
            const __VLS_18 = __VLS_17({
                announce: "alert",
                tone: "danger",
            }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            var __VLS_19;
            const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
            {
                const { title: __VLS_22 } = __VLS_nonNull(__VLS_19.slots);
                // @ts-ignore
                [];
            }
            {
                const { message: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                    ...{ class: "profile-schema-form__alert-list" },
                });
                /** @type {__VLS_StyleScopedClasses['profile-schema-form__alert-list']} */ ;
                const __VLS_24 = __VLS_tryAsConstant((formErrors));
                for (const [err, idx] of __VLS_vFor(__VLS_nonNull(__VLS_24))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                        key: (idx),
                    });
                    (err);
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            name: "displayName", required: true,
        }));
        const __VLS_27 = __VLS_26({
            name: "displayName",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        }));
        const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        // @ts-ignore
        [];
        let __VLS_37;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        }));
        const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
        var __VLS_40;
        {
            const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_42));
            let __VLS_43;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
                // @ts-ignore
                ...(field), modelValue: (values.value.displayName), name: "displayName", autocomplete: "name", block: true,
            }));
            const __VLS_45 = __VLS_44({
                ...(field),
                modelValue: (values.value.displayName),
                name: "displayName",
                autocomplete: "name",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_44));
            // @ts-ignore
            [values,];
        }
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
        // @ts-ignore
        }));
        const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
        // @ts-ignore
        [];
        let __VLS_53;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
            // @ts-ignore
            name: "supportEmail", required: true,
        }));
        const __VLS_55 = __VLS_54({
            name: "supportEmail",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_54));
        var __VLS_56;
        const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
        let __VLS_59;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
        // @ts-ignore
        }));
        const __VLS_61 = __VLS_60({}, ...__VLS_functionalComponentArgsRest(__VLS_60));
        var __VLS_62;
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
        // @ts-ignore
        [];
        let __VLS_65;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
        // @ts-ignore
        }));
        const __VLS_67 = __VLS_66({}, ...__VLS_functionalComponentArgsRest(__VLS_66));
        var __VLS_68;
        const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
        // @ts-ignore
        [];
        let __VLS_71;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
        // @ts-ignore
        }));
        const __VLS_73 = __VLS_72({}, ...__VLS_functionalComponentArgsRest(__VLS_72));
        var __VLS_74;
        {
            const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_76));
            let __VLS_77;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
                // @ts-ignore
                ...(field), modelValue: (values.value.supportEmail), type: "email", name: "supportEmail", autocomplete: "email", block: true,
            }));
            const __VLS_79 = __VLS_78({
                ...(field),
                modelValue: (values.value.supportEmail),
                type: "email",
                name: "supportEmail",
                autocomplete: "email",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_78));
            // @ts-ignore
            [values,];
        }
        let __VLS_82;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
        // @ts-ignore
        }));
        const __VLS_84 = __VLS_83({}, ...__VLS_functionalComponentArgsRest(__VLS_83));
        // @ts-ignore
        [];
        let __VLS_87;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
            // @ts-ignore
            name: "seatLimit", required: true,
        }));
        const __VLS_89 = __VLS_88({
            name: "seatLimit",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_88));
        var __VLS_90;
        const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
        let __VLS_93;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_94 = __VLS_asFunctionalComponent1(__VLS_93, new __VLS_93({
        // @ts-ignore
        }));
        const __VLS_95 = __VLS_94({}, ...__VLS_functionalComponentArgsRest(__VLS_94));
        var __VLS_96;
        const { default: __VLS_98 } = __VLS_nonNull(__VLS_96.slots);
        // @ts-ignore
        [];
        let __VLS_99;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
        // @ts-ignore
        }));
        const __VLS_101 = __VLS_100({}, ...__VLS_functionalComponentArgsRest(__VLS_100));
        var __VLS_102;
        {
            const { default: __VLS_104 } = __VLS_nonNull(__VLS_102.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_104));
            let __VLS_105;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_106 = __VLS_asFunctionalComponent1(__VLS_105, new __VLS_105({
                // @ts-ignore
                ...(field), modelValue: (values.value.seatLimit), inputmode: "numeric", name: "seatLimit", block: true,
            }));
            const __VLS_107 = __VLS_106({
                ...(field),
                modelValue: (values.value.seatLimit),
                inputmode: "numeric",
                name: "seatLimit",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_106));
            // @ts-ignore
            [values,];
        }
        let __VLS_110;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_111 = __VLS_asFunctionalComponent1(__VLS_110, new __VLS_110({
        // @ts-ignore
        }));
        const __VLS_112 = __VLS_111({}, ...__VLS_functionalComponentArgsRest(__VLS_111));
        // @ts-ignore
        [];
        let __VLS_115;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_116 = __VLS_asFunctionalComponent1(__VLS_115, new __VLS_115({
            // @ts-ignore
            name: "billing.postalCode", required: true,
        }));
        const __VLS_117 = __VLS_116({
            name: "billing.postalCode",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_116));
        var __VLS_118;
        const { default: __VLS_120 } = __VLS_nonNull(__VLS_118.slots);
        let __VLS_121;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_122 = __VLS_asFunctionalComponent1(__VLS_121, new __VLS_121({
        // @ts-ignore
        }));
        const __VLS_123 = __VLS_122({}, ...__VLS_functionalComponentArgsRest(__VLS_122));
        var __VLS_124;
        const { default: __VLS_126 } = __VLS_nonNull(__VLS_124.slots);
        // @ts-ignore
        [];
        let __VLS_127;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_128 = __VLS_asFunctionalComponent1(__VLS_127, new __VLS_127({
        // @ts-ignore
        }));
        const __VLS_129 = __VLS_128({}, ...__VLS_functionalComponentArgsRest(__VLS_128));
        var __VLS_130;
        {
            const { default: __VLS_132 } = __VLS_nonNull(__VLS_130.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_132));
            let __VLS_133;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_134 = __VLS_asFunctionalComponent1(__VLS_133, new __VLS_133({
                // @ts-ignore
                ...(field), modelValue: (values.value.billing.postalCode), name: "billing.postalCode", autocomplete: "postal-code", block: true,
            }));
            const __VLS_135 = __VLS_134({
                ...(field),
                modelValue: (values.value.billing.postalCode),
                name: "billing.postalCode",
                autocomplete: "postal-code",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_134));
            // @ts-ignore
            [values,];
        }
        let __VLS_138;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_139 = __VLS_asFunctionalComponent1(__VLS_138, new __VLS_138({
        // @ts-ignore
        }));
        const __VLS_140 = __VLS_139({}, ...__VLS_functionalComponentArgsRest(__VLS_139));
        // @ts-ignore
        [];
        const __VLS_143 = __VLS_tryAsConstant((values.value.webhooks));
        for (const [hook, index] of __VLS_vFor(__VLS_nonNull(__VLS_143))) {
            let __VLS_144;
            /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
            GhostField;
            // @ts-ignore
            const __VLS_145 = __VLS_asFunctionalComponent1(__VLS_144, new __VLS_144({
                // @ts-ignore
                key: (index), name: (`webhooks.${index}.url`), required: true,
            }));
            const __VLS_146 = __VLS_145({
                key: (index),
                name: (`webhooks.${index}.url`),
                required: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_145));
            var __VLS_147;
            const { default: __VLS_149 } = __VLS_nonNull(__VLS_147.slots);
            let __VLS_150;
            /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
            GhostFieldLabel;
            // @ts-ignore
            const __VLS_151 = __VLS_asFunctionalComponent1(__VLS_150, new __VLS_150({
            // @ts-ignore
            }));
            const __VLS_152 = __VLS_151({}, ...__VLS_functionalComponentArgsRest(__VLS_151));
            var __VLS_153;
            const { default: __VLS_155 } = __VLS_nonNull(__VLS_153.slots);
            (index + 1);
            // @ts-ignore
            [values,];
            let __VLS_156;
            /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
            GhostFieldControl;
            // @ts-ignore
            const __VLS_157 = __VLS_asFunctionalComponent1(__VLS_156, new __VLS_156({
            // @ts-ignore
            }));
            const __VLS_158 = __VLS_157({}, ...__VLS_functionalComponentArgsRest(__VLS_157));
            var __VLS_159;
            {
                const { default: __VLS_161 } = __VLS_nonNull(__VLS_159.slots);
                const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_161));
                let __VLS_162;
                /** @ts-ignore @type { | typeof GhostInput} */
                GhostInput;
                // @ts-ignore
                const __VLS_163 = __VLS_asFunctionalComponent1(__VLS_162, new __VLS_162({
                    // @ts-ignore
                    ...(field), modelValue: (hook.url), type: "url", name: (`webhooks.${index}.url`), block: true,
                }));
                const __VLS_164 = __VLS_163({
                    ...(field),
                    modelValue: (hook.url),
                    type: "url",
                    name: (`webhooks.${index}.url`),
                    block: true,
                }, ...__VLS_functionalComponentArgsRest(__VLS_163));
                // @ts-ignore
                [];
            }
            let __VLS_167;
            /** @ts-ignore @type { | typeof GhostFieldError} */
            GhostFieldError;
            // @ts-ignore
            const __VLS_168 = __VLS_asFunctionalComponent1(__VLS_167, new __VLS_167({
            // @ts-ignore
            }));
            const __VLS_169 = __VLS_168({}, ...__VLS_functionalComponentArgsRest(__VLS_168));
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        let __VLS_172;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_173 = __VLS_asFunctionalComponent1(__VLS_172, new __VLS_172({
            // @ts-ignore
            disabled: true,
        }));
        const __VLS_174 = __VLS_173({
            disabled: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_173));
        var __VLS_175;
        const { default: __VLS_177 } = __VLS_nonNull(__VLS_175.slots);
        let __VLS_178;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_179 = __VLS_asFunctionalComponent1(__VLS_178, new __VLS_178({
        // @ts-ignore
        }));
        const __VLS_180 = __VLS_179({}, ...__VLS_functionalComponentArgsRest(__VLS_179));
        var __VLS_181;
        const { default: __VLS_183 } = __VLS_nonNull(__VLS_181.slots);
        // @ts-ignore
        [];
        let __VLS_184;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_185 = __VLS_asFunctionalComponent1(__VLS_184, new __VLS_184({
        // @ts-ignore
        }));
        const __VLS_186 = __VLS_185({}, ...__VLS_functionalComponentArgsRest(__VLS_185));
        var __VLS_187;
        const { default: __VLS_189 } = __VLS_nonNull(__VLS_187.slots);
        // @ts-ignore
        [];
        let __VLS_190;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_191 = __VLS_asFunctionalComponent1(__VLS_190, new __VLS_190({
        // @ts-ignore
        }));
        const __VLS_192 = __VLS_191({}, ...__VLS_functionalComponentArgsRest(__VLS_191));
        var __VLS_193;
        {
            const { default: __VLS_195 } = __VLS_nonNull(__VLS_193.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_195));
            let __VLS_196;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_197 = __VLS_asFunctionalComponent1(__VLS_196, new __VLS_196({
                // @ts-ignore
                ...(field), modelValue: (__VLS_unwrap(billingId, {})), block: true,
            }));
            const __VLS_198 = __VLS_197({
                ...(field),
                modelValue: (__VLS_unwrap(billingId, {})),
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_197));
            // @ts-ignore
            [billingId,];
        }
        // @ts-ignore
        [];
        {
            const { footer: __VLS_201 } = __VLS_nonNull(__VLS_12.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "profile-schema-form__actions" },
            });
            /** @type {__VLS_StyleScopedClasses['profile-schema-form__actions']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "profile-schema-form__status" },
                role: "status",
            });
            /** @type {__VLS_StyleScopedClasses['profile-schema-form__status']} */ ;
            (__VLS_unwrap(lastSavedSummary, {}));
            let __VLS_202;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_203 = __VLS_asFunctionalComponent1(__VLS_202, new __VLS_202({
                // @ts-ignore
                type: "reset", variant: "ghost", tone: "neutral", ...{ class: "profile-schema-form__action" },
            }));
            const __VLS_204 = __VLS_203({
                type: "reset",
                variant: "ghost",
                tone: "neutral",
                ...{ class: "profile-schema-form__action" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_203));
            /** @type {__VLS_StyleScopedClasses['profile-schema-form__action']} */ ;
            var __VLS_205;
            const { default: __VLS_207 } = __VLS_nonNull(__VLS_205.slots);
            // @ts-ignore
            [lastSavedSummary,];
            let __VLS_208;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_209 = __VLS_asFunctionalComponent1(__VLS_208, new __VLS_208({
                // @ts-ignore
                type: "submit", loading: (isSubmitting), ...{ class: "profile-schema-form__action" },
            }));
            const __VLS_210 = __VLS_209({
                type: "submit",
                loading: (isSubmitting),
                ...{ class: "profile-schema-form__action" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_209));
            /** @type {__VLS_StyleScopedClasses['profile-schema-form__action']} */ ;
            var __VLS_211;
            const { default: __VLS_213 } = __VLS_nonNull(__VLS_211.slots);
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
