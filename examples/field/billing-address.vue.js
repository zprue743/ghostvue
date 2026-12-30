import { computed, ref, useId } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostInput, GhostRadioGroup, GhostRadioGroupItem, } from '@ghostvue/themes';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    legend: 'Billing address',
    id: undefined,
    labelledBy: undefined,
    describedBy: undefined,
    hintId: undefined,
    errorId: undefined,
    cityId: undefined,
});
const instanceId = useId();
const base = computed(() => props.id ?? instanceId);
const hint = computed(() => props.hintId ?? `${base.value}-hint`);
const error = computed(() => props.errorId ?? `${base.value}-error`);
const disabled = ref(false);
const groupError = ref(props.initialGroupError);
const cityError = ref(false);
const submitted = ref();
const description = computed(() => {
    const ids = (props.describedBy ?? '')
        .split(/\s+/)
        .filter((id) => id && (groupError.value || id !== error.value));
    return [
        ...new Set([
            ...ids,
            hint.value,
            ...(groupError.value ? [error.value] : []),
        ]),
    ].join(' ');
});
const savedCadence = ref('');
function saveCadence(event) {
    if (!(event.currentTarget instanceof HTMLFormElement))
        return;
    const cadence = new FormData(event.currentTarget).get('cadence');
    if (typeof cadence === 'string')
        savedCadence.value = cadence;
}
function save(event) {
    if (!(event.currentTarget instanceof HTMLFormElement))
        return;
    const entries = Array.from(new FormData(event.currentTarget), ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`);
    submitted.value = entries.join(', ') || 'No address fields submitted.';
}
const __VLS_defaults = {
    legend: 'Billing address',
    id: undefined,
    labelledBy: undefined,
    describedBy: undefined,
    hintId: undefined,
    errorId: undefined,
    cityId: undefined,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(groupError, {});
    __VLS_withDotValue(cityError, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "address-recipe" },
    });
    /** @type {__VLS_StyleScopedClasses['address-recipe']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        id: (__VLS_unwrap(base, {})),
        disabled: (__VLS_unwrap(disabled, {})),
        'aria-labelledby': (__VLS_ctx.labelledBy),
        'aria-describedby': (__VLS_unwrap(description, {})),
        'aria-invalid': (groupError.value || undefined),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    (__VLS_ctx.legend);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (__VLS_unwrap(hint, {})),
    });
    if (groupError.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: (__VLS_unwrap(error, {})),
        });
    }
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [base, disabled, labelledBy, description, groupError, groupError, legend, hint, error,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (`${__VLS_unwrap(base, {})}-street-hint`),
    });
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
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ...(field), 'aria-describedby': (`${__VLS_unwrap(base, {})}-street-hint`), name: "street", autocomplete: "billing address-line1", defaultValue: "14 Oak St",
        }));
        const __VLS_20 = __VLS_19({
            ...(field),
            'aria-describedby': (`${__VLS_unwrap(base, {})}-street-hint`),
            name: "street",
            autocomplete: "billing address-line1",
            defaultValue: "14 Oak St",
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        // @ts-ignore
        [base, base,];
    }
    // @ts-ignore
    [];
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        id: (__VLS_ctx.cityId ?? `${__VLS_unwrap(base, {})}-city`), invalid: (cityError.value),
    }));
    const __VLS_25 = __VLS_24({
        id: (__VLS_ctx.cityId ?? `${__VLS_unwrap(base, {})}-city`),
        invalid: (cityError.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [base, cityId, cityError,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (`${__VLS_unwrap(base, {})}-city-hint`),
    });
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
    // @ts-ignore
    }));
    const __VLS_37 = __VLS_36({}, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    {
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_40));
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            ...(field), 'aria-describedby': (cityError.value ? `${__VLS_unwrap(base, {})}-city-hint ${__VLS_unwrap(base, {})}-city-error` : `${__VLS_unwrap(base, {})}-city-hint`), name: "city", autocomplete: "billing address-level2", defaultValue: "Madison",
        }));
        const __VLS_43 = __VLS_42({
            ...(field),
            'aria-describedby': (cityError.value
                ? `${__VLS_unwrap(base, {})}-city-hint ${__VLS_unwrap(base, {})}-city-error`
                : `${__VLS_unwrap(base, {})}-city-hint`),
            name: "city",
            autocomplete: "billing address-level2",
            defaultValue: "Madison",
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        // @ts-ignore
        [base, base, base, base, cityError,];
    }
    if (cityError.value) {
        let __VLS_46;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            // @ts-ignore
            id: (`${__VLS_unwrap(base, {})}-city-error`),
        }));
        const __VLS_48 = __VLS_47({
            id: (`${__VLS_unwrap(base, {})}-city-error`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        var __VLS_49;
        const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
        // @ts-ignore
        [base, cityError,];
    }
    // @ts-ignore
    [];
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_54 = __VLS_53({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
    var __VLS_55;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({
        'aria-label': "Submitted entries",
    });
    (__VLS_unwrap(submitted, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.details, __VLS_intrinsics.details)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.summary, __VLS_intrinsics.summary)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (__VLS_unwrap(disabled, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (groupError.value);
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (cityError.value);
    __VLS_asFunctionalElement1(__VLS_intrinsics.details, __VLS_intrinsics.details)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.summary, __VLS_intrinsics.summary)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (saveCadence) },
    });
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        as: "fieldset", name: "cadence", defaultValue: "annual",
    }));
    const __VLS_60 = __VLS_59({
        as: "fieldset",
        name: "cadence",
        defaultValue: "annual",
    }, ...__VLS_functionalComponentArgsRest(__VLS_59));
    var __VLS_61;
    const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        value: "monthly",
    }));
    const __VLS_66 = __VLS_65({
        value: "monthly",
    }, ...__VLS_functionalComponentArgsRest(__VLS_65));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
        // @ts-ignore
        value: "annual",
    }));
    const __VLS_71 = __VLS_70({
        value: "annual",
    }, ...__VLS_functionalComponentArgsRest(__VLS_70));
    // @ts-ignore
    [disabled, groupError, cityError, submitted,];
    let __VLS_74;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_76 = __VLS_75({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_75));
    var __VLS_77;
    const { default: __VLS_79 } = __VLS_nonNull(__VLS_77.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({
        'aria-label': "Submitted cadence",
    });
    (__VLS_unwrap(savedCadence, {}));
    // @ts-ignore
    [savedCadence,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
export default {};
