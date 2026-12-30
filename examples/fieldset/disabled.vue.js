import { ref } from 'vue';
import { GhostCheckbox, GhostField, GhostFieldControl, GhostFieldLabel, GhostFieldset, GhostInput, } from '@ghostvue/themes';
const sameAddress = ref(true);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: () => { } },
        ...{ class: "shipping" },
    });
    /** @type {__VLS_StyleScopedClasses['shipping']} */ ;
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
        associate: "wrap",
    }));
    const __VLS_8 = __VLS_7({
        associate: "wrap",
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
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(sameAddress, {})), name: "same",
        }));
        const __VLS_20 = __VLS_19({
            ...(field),
            modelValue: (__VLS_unwrap(sameAddress, {})),
            name: "same",
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        // @ts-ignore
        [sameAddress,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostFieldset | typeof GhostFieldset} */
    GhostFieldset;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        disabled: (__VLS_unwrap(sameAddress, {})),
    }));
    const __VLS_25 = __VLS_24({
        disabled: (__VLS_unwrap(sameAddress, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    {
        const { legend: __VLS_29 } = __VLS_nonNull(__VLS_26.slots);
        // @ts-ignore
        [sameAddress,];
    }
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
    // @ts-ignore
    }));
    const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    // @ts-ignore
    [];
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    // @ts-ignore
    }));
    const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    {
        const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_47));
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
            // @ts-ignore
            ...(field), name: "shipping-street", autocomplete: "shipping address-line1", defaultValue: "200 Lake Ave", block: true,
        }));
        const __VLS_50 = __VLS_49({
            ...(field),
            name: "shipping-street",
            autocomplete: "shipping address-line1",
            defaultValue: "200 Lake Ave",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_49));
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_53;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
    // @ts-ignore
    }));
    const __VLS_55 = __VLS_54({}, ...__VLS_functionalComponentArgsRest(__VLS_54));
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
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
    // @ts-ignore
    }));
    const __VLS_67 = __VLS_66({}, ...__VLS_functionalComponentArgsRest(__VLS_66));
    var __VLS_68;
    {
        const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_70));
        let __VLS_71;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
            // @ts-ignore
            ...(field), name: "shipping-city", autocomplete: "shipping address-level2", defaultValue: "Duluth", block: true,
        }));
        const __VLS_73 = __VLS_72({
            ...(field),
            name: "shipping-city",
            autocomplete: "shipping address-level2",
            defaultValue: "Duluth",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_72));
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
