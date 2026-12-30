import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostNumberInput, } from '@ghostvue/themes';
const seats = ref(12);
const budget = ref(450);
const burstLimit = ref(200);
const saved = ref(false);
const seatsInvalid = computed(() => seats.value === null || seats.value < 1 || seats.value > 50);
const estimatedTotal = computed(() => {
    const count = seats.value ?? 0;
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
    }).format(count * 24);
});
function save() {
    if (seatsInvalid.value)
        return;
    saved.value = true;
}
function reset() {
    seats.value = 12;
    budget.value = 450;
    burstLimit.value = 200;
    saved.value = false;
}
function clearSaved() {
    saved.value = false;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(seatsInvalid, {});
    __VLS_withDotValue(saved, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['limits-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['limits-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['limits-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['limits-form__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['limits-form__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['limits-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['limits-form__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onInput: (clearSaved) },
        ...{ class: "limits-form" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['limits-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "limits-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "limits-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "limits-form__header" },
        });
        /** @type {__VLS_StyleScopedClasses['limits-form__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "limits-title",
            ...{ class: "limits-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['limits-form__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "limits-form__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['limits-form__lead']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        (__VLS_unwrap(estimatedTotal, {}));
        // @ts-ignore
        [estimatedTotal,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "limits-form__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['limits-form__fields']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        required: true, invalid: (seatsInvalid.value),
    }));
    const __VLS_9 = __VLS_8({
        required: true,
        invalid: (seatsInvalid.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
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
    // @ts-ignore
    [seatsInvalid,];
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
    // @ts-ignore
    [];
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
        /** @ts-ignore @type { | typeof GhostNumberInput} */
        GhostNumberInput;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(seats, {})), min: (1), max: (50), step: (1), name: "seats", decrementLabel: "Decrease seats", incrementLabel: "Increase seats", block: true,
        }));
        const __VLS_33 = __VLS_32({
            ...(field),
            modelValue: (__VLS_unwrap(seats, {})),
            min: (1),
            max: (50),
            step: (1),
            name: "seats",
            decrementLabel: "Decrease seats",
            incrementLabel: "Increase seats",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        // @ts-ignore
        [seats,];
    }
    if (seatsInvalid.value) {
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        }));
        const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
        var __VLS_39;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        // @ts-ignore
        [seatsInvalid,];
    }
    // @ts-ignore
    [];
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    // @ts-ignore
    }));
    const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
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
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
    // @ts-ignore
    }));
    const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    // @ts-ignore
    [];
    let __VLS_60;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
    // @ts-ignore
    }));
    const __VLS_62 = __VLS_61({}, ...__VLS_functionalComponentArgsRest(__VLS_61));
    var __VLS_63;
    {
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_65));
        let __VLS_66;
        /** @ts-ignore @type { | typeof GhostNumberInput} */
        GhostNumberInput;
        // @ts-ignore
        const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(budget, {})), min: (0), step: (50), locale: "en-US", formatOptions: ({ style: 'currency', currency: 'USD', maximumFractionDigits: 0, }), name: "budget", decrementLabel: "Decrease spend cap", incrementLabel: "Increase spend cap", block: true,
        }));
        const __VLS_68 = __VLS_67({
            ...(field),
            modelValue: (__VLS_unwrap(budget, {})),
            min: (0),
            step: (50),
            locale: "en-US",
            formatOptions: ({
                style: 'currency',
                currency: 'USD',
                maximumFractionDigits: 0,
            }),
            name: "budget",
            decrementLabel: "Decrease spend cap",
            incrementLabel: "Increase spend cap",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_67));
        // @ts-ignore
        [budget,];
    }
    // @ts-ignore
    [];
    let __VLS_71;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_73 = __VLS_72({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_72));
    var __VLS_74;
    const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
    let __VLS_77;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
    // @ts-ignore
    }));
    const __VLS_79 = __VLS_78({}, ...__VLS_functionalComponentArgsRest(__VLS_78));
    var __VLS_80;
    const { default: __VLS_82 } = __VLS_nonNull(__VLS_80.slots);
    // @ts-ignore
    [];
    let __VLS_83;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
    // @ts-ignore
    }));
    const __VLS_85 = __VLS_84({}, ...__VLS_functionalComponentArgsRest(__VLS_84));
    var __VLS_86;
    const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
    // @ts-ignore
    [];
    let __VLS_89;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
    // @ts-ignore
    }));
    const __VLS_91 = __VLS_90({}, ...__VLS_functionalComponentArgsRest(__VLS_90));
    var __VLS_92;
    {
        const { default: __VLS_94 } = __VLS_nonNull(__VLS_92.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_94));
        let __VLS_95;
        /** @ts-ignore @type { | typeof GhostNumberInput} */
        GhostNumberInput;
        // @ts-ignore
        const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(burstLimit, {})), size: "sm", name: "burst-limit", block: true,
        }));
        const __VLS_97 = __VLS_96({
            ...(field),
            modelValue: (__VLS_unwrap(burstLimit, {})),
            size: "sm",
            name: "burst-limit",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_96));
        // @ts-ignore
        [burstLimit,];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_100 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "limits-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['limits-form__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "limits-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['limits-form__status']} */ ;
        (saved.value ? 'Quota limits updated.' : '');
        let __VLS_101;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral", ...{ class: "limits-form__action" },
        }));
        const __VLS_103 = __VLS_102({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            tone: "neutral",
            ...{ class: "limits-form__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_102));
        let __VLS_106;
        const __VLS_107 = {
            /** @type {typeof __VLS_106.click} */
            onClick: (reset),
        };
        void __VLS_107;
        /** @type {__VLS_StyleScopedClasses['limits-form__action']} */ ;
        var __VLS_104;
        var __VLS_105;
        const { default: __VLS_108 } = __VLS_nonNull(__VLS_104.slots);
        // @ts-ignore
        [saved,];
        let __VLS_109;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_110 = __VLS_asFunctionalComponent1(__VLS_109, new __VLS_109({
            // @ts-ignore
            type: "submit", ...{ class: "limits-form__action" },
        }));
        const __VLS_111 = __VLS_110({
            type: "submit",
            ...{ class: "limits-form__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_110));
        /** @type {__VLS_StyleScopedClasses['limits-form__action']} */ ;
        var __VLS_112;
        const { default: __VLS_114 } = __VLS_nonNull(__VLS_112.slots);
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
