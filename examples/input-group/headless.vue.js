import { ref } from 'vue';
import { GhostField, GhostFieldControl, GhostFieldLabel, GhostInputGroup, GhostInputGroupText, } from '@ghostvue/vue';
const weight = ref('12.5');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['parcel__group']} */ ;
    /** @type {__VLS_StyleScopedClasses['parcel__input']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "parcel" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "parcel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['parcel']} */ ;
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
        /** @ts-ignore @type { | typeof GhostInputGroup | typeof GhostInputGroup} */
        GhostInputGroup;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ...(field), ...{ class: "parcel__group" },
        }));
        const __VLS_20 = __VLS_19({
            ...(field),
            ...{ class: "parcel__group" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        /** @type {__VLS_StyleScopedClasses['parcel__group']} */ ;
        var __VLS_21;
        {
            const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
            const [control] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                id: (control.id),
                value: (__VLS_unwrap(weight, {})),
                'aria-describedby': (control['aria-describedby']),
                'aria-invalid': (control['aria-invalid']),
                disabled: (control.disabled),
                required: (control.required),
                ...{ class: "parcel__input" },
                inputmode: "decimal",
                name: "weightKg",
                type: "text",
            });
            /** @type {__VLS_StyleScopedClasses['parcel__input']} */ ;
            let __VLS_24;
            /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
            GhostInputGroupText;
            // @ts-ignore
            const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
                // @ts-ignore
                ...{ class: "parcel__unit" },
            }));
            const __VLS_26 = __VLS_25({
                ...{ class: "parcel__unit" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_25));
            /** @type {__VLS_StyleScopedClasses['parcel__unit']} */ ;
            var __VLS_27;
            const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
            // @ts-ignore
            [weight,];
            // @ts-ignore
            [];
        }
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
