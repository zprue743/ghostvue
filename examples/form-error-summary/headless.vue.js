import { reactive } from 'vue';
import { GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostForm, GhostFormErrorSummary, GhostInput, } from '@ghostvue/vue';
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const value = raw;
            const issues = [];
            if (!value.from) {
                issues.push({ message: 'Enter where you start.', path: ['from'] });
            }
            if (!value.to) {
                issues.push({ message: 'Enter where you go.', path: ['to'] });
            }
            return issues.length > 0 ? { issues } : { value };
        },
    },
};
const values = reactive({ from: '', to: '' });
// Errors from the server that rendered the page are listed from the start.
const initialIssues = [
    { message: 'Enter where you start.', path: ['from'] },
    { message: 'Enter where you go.', path: ['to'] },
];
const title = (count) => count === 1 ? 'Fix 1 problem' : `Fix ${String(count)} problems`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(values, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['trip__problems']} */ ;
    /** @type {__VLS_StyleScopedClasses['trip__problems']} */ ;
    /** @type {__VLS_StyleScopedClasses['trip__problems']} */ ;
    /** @type {__VLS_StyleScopedClasses['trip__button']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "trip" }, values: values.value, schema: __VLS_unwrap(schema, {}), initialIssues: __VLS_unwrap(initialIssues, {}),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "trip" },
        values: values.value,
        schema: __VLS_unwrap(schema, {}),
        initialIssues: __VLS_unwrap(initialIssues, {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['trip']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFormErrorSummary} */
    GhostFormErrorSummary;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "trip__problems" }, messages: ({ title: __VLS_unwrap(title, {}) }),
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "trip__problems" },
        messages: ({ title: __VLS_unwrap(title, {}) }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['trip__problems']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        name: "from", ...{ class: "trip__field" },
    }));
    const __VLS_13 = __VLS_12({
        name: "from",
        ...{ class: "trip__field" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    /** @type {__VLS_StyleScopedClasses['trip__field']} */ ;
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    // @ts-ignore
    [values, schema, initialIssues, title,];
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    {
        const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_28));
        let __VLS_29;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
            // @ts-ignore
            ...(field), modelValue: (values.value.from), name: "from", ...{ class: "trip__input" },
        }));
        const __VLS_31 = __VLS_30({
            ...(field),
            modelValue: (values.value.from),
            name: "from",
            ...{ class: "trip__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_30));
        /** @type {__VLS_StyleScopedClasses['trip__input']} */ ;
        // @ts-ignore
        [values,];
    }
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
    // @ts-ignore
    }));
    const __VLS_36 = __VLS_35({}, ...__VLS_functionalComponentArgsRest(__VLS_35));
    // @ts-ignore
    [];
    let __VLS_39;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
        // @ts-ignore
        name: "to", ...{ class: "trip__field" },
    }));
    const __VLS_41 = __VLS_40({
        name: "to",
        ...{ class: "trip__field" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_40));
    /** @type {__VLS_StyleScopedClasses['trip__field']} */ ;
    var __VLS_42;
    const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
    let __VLS_45;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
    // @ts-ignore
    }));
    const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
    var __VLS_48;
    const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
    // @ts-ignore
    [];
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
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
            // @ts-ignore
            ...(field), modelValue: (values.value.to), name: "to", ...{ class: "trip__input" },
        }));
        const __VLS_59 = __VLS_58({
            ...(field),
            modelValue: (values.value.to),
            name: "to",
            ...{ class: "trip__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_58));
        /** @type {__VLS_StyleScopedClasses['trip__input']} */ ;
        // @ts-ignore
        [values,];
    }
    let __VLS_62;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
    // @ts-ignore
    }));
    const __VLS_64 = __VLS_63({}, ...__VLS_functionalComponentArgsRest(__VLS_63));
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "submit",
        ...{ class: "trip__button" },
    });
    /** @type {__VLS_StyleScopedClasses['trip__button']} */ ;
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
