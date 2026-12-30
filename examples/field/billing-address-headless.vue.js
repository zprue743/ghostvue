import { useId } from 'vue';
import { GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostInput, } from '@ghostvue/vue';
// Each copy of the recipe references its own hint, including during hydration.
const hintId = useId();
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: () => { } },
        ...{ class: "address" },
    });
    /** @type {__VLS_StyleScopedClasses['address']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        ...{ class: "address__group" },
        'aria-describedby': (__VLS_unwrap(hintId, {})),
    });
    /** @type {__VLS_StyleScopedClasses['address__group']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        ...{ class: "address__legend" },
    });
    /** @type {__VLS_StyleScopedClasses['address__legend']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (__VLS_unwrap(hintId, {})),
        ...{ class: "address__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['address__hint']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "address__field" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "address__field" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['address__field']} */ ;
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
    [hintId, hintId,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        ...{ class: "address__hint" },
    }));
    const __VLS_14 = __VLS_13({
        ...{ class: "address__hint" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    /** @type {__VLS_StyleScopedClasses['address__hint']} */ ;
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    // @ts-ignore
    [];
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    {
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...(field), name: "shipping-street", autocomplete: "shipping address-line1", defaultValue: "200 Lake Ave", ...{ class: "address__input" },
        }));
        const __VLS_26 = __VLS_25({
            ...(field),
            name: "shipping-street",
            autocomplete: "shipping address-line1",
            defaultValue: "200 Lake Ave",
            ...{ class: "address__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        /** @type {__VLS_StyleScopedClasses['address__input']} */ ;
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        ...{ class: "address__field" },
    }));
    const __VLS_31 = __VLS_30({
        ...{ class: "address__field" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    /** @type {__VLS_StyleScopedClasses['address__field']} */ ;
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
    // @ts-ignore
    }));
    const __VLS_37 = __VLS_36({}, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    // @ts-ignore
    [];
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
    // @ts-ignore
    }));
    const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
    var __VLS_44;
    {
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_46));
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            ...(field), name: "shipping-city", autocomplete: "shipping address-level2", defaultValue: "Duluth", ...{ class: "address__input" },
        }));
        const __VLS_49 = __VLS_48({
            ...(field),
            name: "shipping-city",
            autocomplete: "shipping address-level2",
            defaultValue: "Duluth",
            ...{ class: "address__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_48));
        /** @type {__VLS_StyleScopedClasses['address__input']} */ ;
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
