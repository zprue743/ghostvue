import { computed, nextTick, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
/*
 * Deterministic local data. Plans carry a short name for the trigger
 * (`textValue`) and a price line that only shows in the list.
 */
const plans = [
    { value: 'starter', name: 'Starter', price: 'Free for up to 3 seats' },
    { value: 'team', name: 'Team', price: '$12 per seat / month' },
    { value: 'business', name: 'Business', price: '$24 per seat / month' },
    // Enterprise needs a sales contract, so it is listed but not selectable.
    {
        value: 'enterprise',
        name: 'Enterprise',
        price: 'Contact sales',
        disabled: true,
    },
];
const cycles = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'annual', label: 'Annual (2 months free)' },
];
const currencies = [
    { value: 'usd', label: 'US dollar (USD)' },
    { value: 'eur', label: 'Euro (EUR)' },
    { value: 'gbp', label: 'British pound (GBP)' },
    { value: 'jpy', label: 'Japanese yen (JPY)' },
];
const deliveries = [
    { value: 'owner', label: 'Email the PDF invoice to the workspace owner' },
    {
        value: 'finance',
        label: 'Email the PDF invoice to finance@analytical-engines.example and copy every workspace admin',
    },
    { value: 'portal', label: 'Publish to the billing portal only' },
];
const plan = ref('team');
const cycle = ref('annual');
// No currency yet: the trigger shows its placeholder on first render.
const currency = ref(undefined);
const delivery = ref('finance');
const taxRegion = 'gb';
const submitted = ref(false);
const saved = ref(false);
const currencyInvalid = computed(() => submitted.value && currency.value === undefined);
const summary = computed(() => {
    const planName = plans.find((option) => option.value === plan.value)?.name;
    const billed = cycle.value === 'annual' ? 'annually' : 'monthly';
    const code = currency.value?.toUpperCase();
    return `${planName ?? 'No'} plan, billed ${billed}${code ? ` in ${code}` : ''}.`;
});
async function save(event) {
    // Read before awaiting: currentTarget is cleared once dispatch ends.
    const form = event.currentTarget;
    submitted.value = true;
    saved.value = !currencyInvalid.value;
    if (saved.value || !(form instanceof HTMLFormElement))
        return;
    // Wait for aria-invalid to render, then focus the first control to fix.
    await nextTick();
    form.querySelector('[aria-invalid="true"]')?.focus();
}
function markEdited() {
    saved.value = false;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(currencyInvalid, {});
    __VLS_withDotValue(saved, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['billing']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing__option-meta']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing__status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ class: "billing" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['billing']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "billing-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "billing-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "billing__header" },
        });
        /** @type {__VLS_StyleScopedClasses['billing__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "billing-title",
            ...{ class: "billing__title" },
        });
        /** @type {__VLS_StyleScopedClasses['billing__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "billing__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['billing__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__fields']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
    // @ts-ignore
    }));
    const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    {
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_30));
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(plan, {})), name: "plan", placeholder: "Choose a plan",
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(plan, {})),
            name: "plan",
            placeholder: "Choose a plan",
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.'update:modelValue'} */
            'onUpdate:modelValue': (markEdited),
        };
        void __VLS_37;
        var __VLS_34;
        var __VLS_35;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_41 = __VLS_40({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        var __VLS_42;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
        // @ts-ignore
        }));
        const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "billing__chevron" },
            'data-part': "expand-indicator",
            viewBox: "0 0 16 16",
            'aria-hidden': "true",
            focusable: "false",
        });
        /** @type {__VLS_StyleScopedClasses['billing__chevron']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "m4 6 4 4 4-4",
        });
        // @ts-ignore
        [plan,];
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_52 = __VLS_51({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_51));
        var __VLS_53;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
        const __VLS_56 = __VLS_tryAsConstant((__VLS_unwrap(plans, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_56))) {
            let __VLS_57;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                // @ts-ignore
                key: (option.value), value: (option.value), textValue: (option.name), disabled: ('disabled' in option && option.disabled),
            }));
            const __VLS_59 = __VLS_58({
                key: (option.value),
                value: (option.value),
                textValue: (option.name),
                disabled: ('disabled' in option && option.disabled),
            }, ...__VLS_functionalComponentArgsRest(__VLS_58));
            var __VLS_60;
            const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "billing__option" },
            });
            /** @type {__VLS_StyleScopedClasses['billing__option']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "billing__option-name" },
            });
            /** @type {__VLS_StyleScopedClasses['billing__option-name']} */ ;
            (option.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "billing__option-meta" },
            });
            /** @type {__VLS_StyleScopedClasses['billing__option-meta']} */ ;
            (option.price);
            // @ts-ignore
            [plans,];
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing__row" },
    });
    /** @type {__VLS_StyleScopedClasses['billing__row']} */ ;
    let __VLS_63;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
    // @ts-ignore
    }));
    const __VLS_65 = __VLS_64({}, ...__VLS_functionalComponentArgsRest(__VLS_64));
    var __VLS_66;
    const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
    // @ts-ignore
    }));
    const __VLS_71 = __VLS_70({}, ...__VLS_functionalComponentArgsRest(__VLS_70));
    var __VLS_72;
    const { default: __VLS_74 } = __VLS_nonNull(__VLS_72.slots);
    // @ts-ignore
    [];
    let __VLS_75;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
    // @ts-ignore
    }));
    const __VLS_77 = __VLS_76({}, ...__VLS_functionalComponentArgsRest(__VLS_76));
    var __VLS_78;
    {
        const { default: __VLS_80 } = __VLS_nonNull(__VLS_78.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_80));
        let __VLS_81;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(cycle, {})), name: "cycle", placeholder: "Choose a cycle",
        }));
        const __VLS_83 = __VLS_82({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(cycle, {})),
            name: "cycle",
            placeholder: "Choose a cycle",
        }, ...__VLS_functionalComponentArgsRest(__VLS_82));
        let __VLS_86;
        const __VLS_87 = {
            /** @type {typeof __VLS_86.'update:modelValue'} */
            'onUpdate:modelValue': (markEdited),
        };
        void __VLS_87;
        var __VLS_84;
        var __VLS_85;
        const { default: __VLS_88 } = __VLS_nonNull(__VLS_84.slots);
        let __VLS_89;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_91 = __VLS_90({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_90));
        var __VLS_92;
        const { default: __VLS_94 } = __VLS_nonNull(__VLS_92.slots);
        let __VLS_95;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
        // @ts-ignore
        }));
        const __VLS_97 = __VLS_96({}, ...__VLS_functionalComponentArgsRest(__VLS_96));
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "billing__chevron" },
            'data-part': "expand-indicator",
            viewBox: "0 0 16 16",
            'aria-hidden': "true",
            focusable: "false",
        });
        /** @type {__VLS_StyleScopedClasses['billing__chevron']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "m4 6 4 4 4-4",
        });
        // @ts-ignore
        [cycle,];
        let __VLS_100;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_102 = __VLS_101({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_101));
        var __VLS_103;
        const { default: __VLS_105 } = __VLS_nonNull(__VLS_103.slots);
        const __VLS_106 = __VLS_tryAsConstant((__VLS_unwrap(cycles, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_106))) {
            let __VLS_107;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_108 = __VLS_asFunctionalComponent1(__VLS_107, new __VLS_107({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_109 = __VLS_108({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_108));
            var __VLS_110;
            const { default: __VLS_112 } = __VLS_nonNull(__VLS_110.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "billing__option" },
            });
            /** @type {__VLS_StyleScopedClasses['billing__option']} */ ;
            (option.label);
            // @ts-ignore
            [cycles,];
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
    let __VLS_113;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_114 = __VLS_asFunctionalComponent1(__VLS_113, new __VLS_113({
        // @ts-ignore
        required: true, invalid: (currencyInvalid.value),
    }));
    const __VLS_115 = __VLS_114({
        required: true,
        invalid: (currencyInvalid.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_114));
    var __VLS_116;
    const { default: __VLS_118 } = __VLS_nonNull(__VLS_116.slots);
    let __VLS_119;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_120 = __VLS_asFunctionalComponent1(__VLS_119, new __VLS_119({
        // @ts-ignore
        required: true,
    }));
    const __VLS_121 = __VLS_120({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_120));
    var __VLS_122;
    const { default: __VLS_124 } = __VLS_nonNull(__VLS_122.slots);
    // @ts-ignore
    [currencyInvalid,];
    let __VLS_125;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_126 = __VLS_asFunctionalComponent1(__VLS_125, new __VLS_125({
    // @ts-ignore
    }));
    const __VLS_127 = __VLS_126({}, ...__VLS_functionalComponentArgsRest(__VLS_126));
    var __VLS_128;
    {
        const { default: __VLS_130 } = __VLS_nonNull(__VLS_128.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_130));
        let __VLS_131;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_132 = __VLS_asFunctionalComponent1(__VLS_131, new __VLS_131({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(currency, {})), name: "currency", placeholder: "Choose a currency",
        }));
        const __VLS_133 = __VLS_132({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(currency, {})),
            name: "currency",
            placeholder: "Choose a currency",
        }, ...__VLS_functionalComponentArgsRest(__VLS_132));
        let __VLS_136;
        const __VLS_137 = {
            /** @type {typeof __VLS_136.'update:modelValue'} */
            'onUpdate:modelValue': (markEdited),
        };
        void __VLS_137;
        var __VLS_134;
        var __VLS_135;
        const { default: __VLS_138 } = __VLS_nonNull(__VLS_134.slots);
        let __VLS_139;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_140 = __VLS_asFunctionalComponent1(__VLS_139, new __VLS_139({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_141 = __VLS_140({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_140));
        var __VLS_142;
        const { default: __VLS_144 } = __VLS_nonNull(__VLS_142.slots);
        let __VLS_145;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_146 = __VLS_asFunctionalComponent1(__VLS_145, new __VLS_145({
        // @ts-ignore
        }));
        const __VLS_147 = __VLS_146({}, ...__VLS_functionalComponentArgsRest(__VLS_146));
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "billing__chevron" },
            'data-part': "expand-indicator",
            viewBox: "0 0 16 16",
            'aria-hidden': "true",
            focusable: "false",
        });
        /** @type {__VLS_StyleScopedClasses['billing__chevron']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "m4 6 4 4 4-4",
        });
        // @ts-ignore
        [currency,];
        let __VLS_150;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_151 = __VLS_asFunctionalComponent1(__VLS_150, new __VLS_150({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_152 = __VLS_151({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_151));
        var __VLS_153;
        const { default: __VLS_155 } = __VLS_nonNull(__VLS_153.slots);
        const __VLS_156 = __VLS_tryAsConstant((__VLS_unwrap(currencies, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_156))) {
            let __VLS_157;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_158 = __VLS_asFunctionalComponent1(__VLS_157, new __VLS_157({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_159 = __VLS_158({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_158));
            var __VLS_160;
            const { default: __VLS_162 } = __VLS_nonNull(__VLS_160.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "billing__option" },
            });
            /** @type {__VLS_StyleScopedClasses['billing__option']} */ ;
            (option.label);
            // @ts-ignore
            [currencies,];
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
    if (currencyInvalid.value) {
        let __VLS_163;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_164 = __VLS_asFunctionalComponent1(__VLS_163, new __VLS_163({
        // @ts-ignore
        }));
        const __VLS_165 = __VLS_164({}, ...__VLS_functionalComponentArgsRest(__VLS_164));
        var __VLS_166;
        const { default: __VLS_168 } = __VLS_nonNull(__VLS_166.slots);
        // @ts-ignore
        [currencyInvalid,];
    }
    // @ts-ignore
    [];
    let __VLS_169;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_170 = __VLS_asFunctionalComponent1(__VLS_169, new __VLS_169({
    // @ts-ignore
    }));
    const __VLS_171 = __VLS_170({}, ...__VLS_functionalComponentArgsRest(__VLS_170));
    var __VLS_172;
    const { default: __VLS_174 } = __VLS_nonNull(__VLS_172.slots);
    let __VLS_175;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_176 = __VLS_asFunctionalComponent1(__VLS_175, new __VLS_175({
    // @ts-ignore
    }));
    const __VLS_177 = __VLS_176({}, ...__VLS_functionalComponentArgsRest(__VLS_176));
    var __VLS_178;
    const { default: __VLS_180 } = __VLS_nonNull(__VLS_178.slots);
    // @ts-ignore
    [];
    let __VLS_181;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_182 = __VLS_asFunctionalComponent1(__VLS_181, new __VLS_181({
    // @ts-ignore
    }));
    const __VLS_183 = __VLS_182({}, ...__VLS_functionalComponentArgsRest(__VLS_182));
    var __VLS_184;
    const { default: __VLS_186 } = __VLS_nonNull(__VLS_184.slots);
    // @ts-ignore
    [];
    let __VLS_187;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_188 = __VLS_asFunctionalComponent1(__VLS_187, new __VLS_187({
    // @ts-ignore
    }));
    const __VLS_189 = __VLS_188({}, ...__VLS_functionalComponentArgsRest(__VLS_188));
    var __VLS_190;
    {
        const { default: __VLS_192 } = __VLS_nonNull(__VLS_190.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_192));
        let __VLS_193;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_194 = __VLS_asFunctionalComponent1(__VLS_193, new __VLS_193({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(delivery, {})), name: "delivery", placeholder: "Choose a delivery method",
        }));
        const __VLS_195 = __VLS_194({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(delivery, {})),
            name: "delivery",
            placeholder: "Choose a delivery method",
        }, ...__VLS_functionalComponentArgsRest(__VLS_194));
        let __VLS_198;
        const __VLS_199 = {
            /** @type {typeof __VLS_198.'update:modelValue'} */
            'onUpdate:modelValue': (markEdited),
        };
        void __VLS_199;
        var __VLS_196;
        var __VLS_197;
        const { default: __VLS_200 } = __VLS_nonNull(__VLS_196.slots);
        let __VLS_201;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_202 = __VLS_asFunctionalComponent1(__VLS_201, new __VLS_201({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_203 = __VLS_202({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_202));
        var __VLS_204;
        const { default: __VLS_206 } = __VLS_nonNull(__VLS_204.slots);
        let __VLS_207;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_208 = __VLS_asFunctionalComponent1(__VLS_207, new __VLS_207({
        // @ts-ignore
        }));
        const __VLS_209 = __VLS_208({}, ...__VLS_functionalComponentArgsRest(__VLS_208));
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "billing__chevron" },
            'data-part': "expand-indicator",
            viewBox: "0 0 16 16",
            'aria-hidden': "true",
            focusable: "false",
        });
        /** @type {__VLS_StyleScopedClasses['billing__chevron']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "m4 6 4 4 4-4",
        });
        // @ts-ignore
        [delivery,];
        let __VLS_212;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_213 = __VLS_asFunctionalComponent1(__VLS_212, new __VLS_212({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_214 = __VLS_213({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_213));
        var __VLS_215;
        const { default: __VLS_217 } = __VLS_nonNull(__VLS_215.slots);
        const __VLS_218 = __VLS_tryAsConstant((__VLS_unwrap(deliveries, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_218))) {
            let __VLS_219;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_220 = __VLS_asFunctionalComponent1(__VLS_219, new __VLS_219({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_221 = __VLS_220({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_220));
            var __VLS_222;
            const { default: __VLS_224 } = __VLS_nonNull(__VLS_222.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "billing__option" },
            });
            /** @type {__VLS_StyleScopedClasses['billing__option']} */ ;
            (option.label);
            // @ts-ignore
            [deliveries,];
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
    let __VLS_225;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_226 = __VLS_asFunctionalComponent1(__VLS_225, new __VLS_225({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_227 = __VLS_226({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_226));
    var __VLS_228;
    const { default: __VLS_230 } = __VLS_nonNull(__VLS_228.slots);
    let __VLS_231;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_232 = __VLS_asFunctionalComponent1(__VLS_231, new __VLS_231({
    // @ts-ignore
    }));
    const __VLS_233 = __VLS_232({}, ...__VLS_functionalComponentArgsRest(__VLS_232));
    var __VLS_234;
    const { default: __VLS_236 } = __VLS_nonNull(__VLS_234.slots);
    // @ts-ignore
    [];
    let __VLS_237;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_238 = __VLS_asFunctionalComponent1(__VLS_237, new __VLS_237({
    // @ts-ignore
    }));
    const __VLS_239 = __VLS_238({}, ...__VLS_functionalComponentArgsRest(__VLS_238));
    var __VLS_240;
    const { default: __VLS_242 } = __VLS_nonNull(__VLS_240.slots);
    // @ts-ignore
    [];
    let __VLS_243;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_244 = __VLS_asFunctionalComponent1(__VLS_243, new __VLS_243({
    // @ts-ignore
    }));
    const __VLS_245 = __VLS_244({}, ...__VLS_functionalComponentArgsRest(__VLS_244));
    var __VLS_246;
    {
        const { default: __VLS_248 } = __VLS_nonNull(__VLS_246.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_248));
        let __VLS_249;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_250 = __VLS_asFunctionalComponent1(__VLS_249, new __VLS_249({
            // @ts-ignore
            modelValue: (__VLS_unwrap(taxRegion, {})), name: "tax-region", disabled: true,
        }));
        const __VLS_251 = __VLS_250({
            modelValue: (__VLS_unwrap(taxRegion, {})),
            name: "tax-region",
            disabled: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_250));
        var __VLS_252;
        const { default: __VLS_254 } = __VLS_nonNull(__VLS_252.slots);
        let __VLS_255;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_256 = __VLS_asFunctionalComponent1(__VLS_255, new __VLS_255({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_257 = __VLS_256({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_256));
        var __VLS_258;
        const { default: __VLS_260 } = __VLS_nonNull(__VLS_258.slots);
        let __VLS_261;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_262 = __VLS_asFunctionalComponent1(__VLS_261, new __VLS_261({
        // @ts-ignore
        }));
        const __VLS_263 = __VLS_262({}, ...__VLS_functionalComponentArgsRest(__VLS_262));
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "billing__chevron" },
            'data-part': "expand-indicator",
            viewBox: "0 0 16 16",
            'aria-hidden': "true",
            focusable: "false",
        });
        /** @type {__VLS_StyleScopedClasses['billing__chevron']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "m4 6 4 4 4-4",
        });
        // @ts-ignore
        [taxRegion,];
        let __VLS_266;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_267 = __VLS_asFunctionalComponent1(__VLS_266, new __VLS_266({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_268 = __VLS_267({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_267));
        var __VLS_269;
        const { default: __VLS_271 } = __VLS_nonNull(__VLS_269.slots);
        let __VLS_272;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_273 = __VLS_asFunctionalComponent1(__VLS_272, new __VLS_272({
            // @ts-ignore
            value: "gb",
        }));
        const __VLS_274 = __VLS_273({
            value: "gb",
        }, ...__VLS_functionalComponentArgsRest(__VLS_273));
        var __VLS_275;
        const { default: __VLS_277 } = __VLS_nonNull(__VLS_275.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_278 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "billing__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['billing__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "billing__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['billing__status']} */ ;
        (saved.value ? `Preferences saved. ${__VLS_unwrap(summary, {})}` : '');
        let __VLS_279;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_280 = __VLS_asFunctionalComponent1(__VLS_279, new __VLS_279({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_281 = __VLS_280({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_280));
        var __VLS_282;
        const { default: __VLS_284 } = __VLS_nonNull(__VLS_282.slots);
        // @ts-ignore
        [saved, summary,];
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
