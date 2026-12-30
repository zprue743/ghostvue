import { reactive, ref } from 'vue';
import { GhostForm } from '@ghostvue/vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostIcon, GhostNumberInput, } from '@ghostvue/themes';
const IN_STOCK = 40;
const minusIcon = 'M5 12h14';
const plusIcon = ['M5 12h14', 'M12 5v14'];
const values = reactive({ crates: 12 });
const placed = ref('');
function check(crates) {
    if (crates === null)
        return 'Enter how many crates you need.';
    if (crates < 1)
        return 'Order at least 1 crate.';
    if (crates > IN_STOCK) {
        return `Only ${String(IN_STOCK)} crates are in stock. Order ${String(IN_STOCK)} or fewer.`;
    }
    return undefined;
}
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const order = raw;
            const message = check(order.crates);
            return message
                ? { issues: [{ message, path: ['crates'] }] }
                : { value: order };
        },
    },
};
function place() {
    placed.value = `Ordered ${String(values.crates)} crates.`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(values, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ class: "order" }, 'aria-label': "Order crates", schema: (__VLS_unwrap(schema, {})), values: (values.value), validateOn: "blur",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ class: "order" },
        'aria-label': "Order crates",
        schema: (__VLS_unwrap(schema, {})),
        values: (values.value),
        validateOn: "blur",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (place),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['order']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        name: "crates", required: true,
    }));
    const __VLS_10 = __VLS_9({
        name: "crates",
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
    // @ts-ignore
    }));
    const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [schema, values,];
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
    // @ts-ignore
    }));
    const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    (__VLS_unwrap(IN_STOCK, {}));
    // @ts-ignore
    [IN_STOCK,];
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
        /** @ts-ignore @type { | typeof GhostNumberInput | typeof GhostNumberInput} */
        GhostNumberInput;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            ...(field), modelValue: (values.value.crates), min: (1), max: (__VLS_unwrap(IN_STOCK, {})), outOfRange: "keep", name: "crates", decrementLabel: "One crate less", incrementLabel: "One crate more", block: true,
        }));
        const __VLS_34 = __VLS_33({
            ...(field),
            modelValue: (values.value.crates),
            min: (1),
            max: (__VLS_unwrap(IN_STOCK, {})),
            outOfRange: "keep",
            name: "crates",
            decrementLabel: "One crate less",
            incrementLabel: "One crate more",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        {
            const { decrement: __VLS_38 } = __VLS_nonNull(__VLS_35.slots);
            let __VLS_39;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                // @ts-ignore
                path: (__VLS_unwrap(minusIcon, {})),
            }));
            const __VLS_41 = __VLS_40({
                path: (__VLS_unwrap(minusIcon, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_40));
            // @ts-ignore
            [values, IN_STOCK, minusIcon,];
        }
        {
            const { increment: __VLS_44 } = __VLS_nonNull(__VLS_35.slots);
            let __VLS_45;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
                // @ts-ignore
                path: (__VLS_unwrap(plusIcon, {})),
            }));
            const __VLS_47 = __VLS_46({
                path: (__VLS_unwrap(plusIcon, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_46));
            // @ts-ignore
            [plusIcon,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_50;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
    // @ts-ignore
    }));
    const __VLS_52 = __VLS_51({}, ...__VLS_functionalComponentArgsRest(__VLS_51));
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "order__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['order__actions']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "order__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['order__status']} */ ;
    (__VLS_unwrap(placed, {}));
    let __VLS_55;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_57 = __VLS_56({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_56));
    var __VLS_58;
    const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
    // @ts-ignore
    [placed,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
