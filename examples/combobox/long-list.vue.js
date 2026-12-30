import { computed, ref } from 'vue';
import { GhostCombobox, GhostComboboxContent, GhostComboboxEmpty, GhostComboboxGroup, GhostComboboxInput, GhostComboboxLabel, GhostComboboxVirtualOptions, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, } from '@ghostvue/themes';
const customers = [
    'Northstar Studio',
    'Fieldwork Labs',
    'Canopy Digital',
    'Harbor & Co.',
];
const count = (value) => value.toLocaleString('en-US');
// 10,000 generated invoices stand in for a full history.
const invoices = Array.from({ length: 10_000 }, (_, index) => {
    const id = `INV-${String(10_001 + index)}`;
    return {
        value: id,
        label: id,
        customer: customers[index % customers.length] ?? '',
        amount: `$${count(120 + ((index * 37) % 900))}`,
    };
});
const invoiceId = ref();
const text = ref('');
// After a choice the input holds its label, which is not a search.
const query = computed(() => text.value === invoiceId.value ? '' : text.value.trim().toLowerCase());
const matches = computed(() => query.value === ''
    ? invoices
    : invoices.filter(({ label, customer }) => `${label} ${customer}`.toLowerCase().includes(query.value)));
const messages = {
    results: (enabled) => `${count(enabled)} ${enabled === 1 ? 'invoice' : 'invoices'}`,
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(invoices, {});
    __VLS_withDotValue(matches, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "invoice-field" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "invoice-field" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['invoice-field']} */ ;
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
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    (__VLS_unwrap(count, {})(invoices.value.length));
    // @ts-ignore
    [count, invoices,];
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
        /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
        GhostCombobox;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            modelValue: (__VLS_unwrap(invoiceId, {})), search: (__VLS_unwrap(text, {})), messages: (__VLS_unwrap(messages, {})),
        }));
        const __VLS_26 = __VLS_25({
            modelValue: (__VLS_unwrap(invoiceId, {})),
            search: (__VLS_unwrap(text, {})),
            messages: (__VLS_unwrap(messages, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostComboboxInput} */
        GhostComboboxInput;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            ...(field), placeholder: "INV-10001", spellcheck: "false",
        }));
        const __VLS_32 = __VLS_31({
            ...(field),
            placeholder: "INV-10001",
            spellcheck: "false",
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
        GhostComboboxContent;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            offset: (6), ...{ class: "invoice-list" },
        }));
        const __VLS_37 = __VLS_36({
            offset: (6),
            ...{ class: "invoice-list" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        /** @type {__VLS_StyleScopedClasses['invoice-list']} */ ;
        var __VLS_38;
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        if (matches.value.length > 0) {
            let __VLS_41;
            /** @ts-ignore @type { | typeof GhostComboboxGroup | typeof GhostComboboxGroup} */
            GhostComboboxGroup;
            // @ts-ignore
            const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            }));
            const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
            var __VLS_44;
            const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostComboboxLabel | typeof GhostComboboxLabel} */
            GhostComboboxLabel;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            }));
            const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
            var __VLS_50;
            const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
            // @ts-ignore
            [invoiceId, text, messages, matches,];
            let __VLS_53;
            /** @ts-ignore @type { | typeof GhostComboboxVirtualOptions | typeof GhostComboboxVirtualOptions} */
            GhostComboboxVirtualOptions;
            // @ts-ignore
            const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
                // @ts-ignore
                items: (matches.value),
            }));
            const __VLS_55 = __VLS_54({
                items: (matches.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_54));
            var __VLS_56;
            {
                const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
                const [{ item }] = __VLS_vSlot(__VLS_nonNull(__VLS_58));
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "invoice" },
                });
                /** @type {__VLS_StyleScopedClasses['invoice']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (item.label);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "customer" },
                });
                /** @type {__VLS_StyleScopedClasses['customer']} */ ;
                (item.customer);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (item.amount);
                // @ts-ignore
                [matches,];
            }
            // @ts-ignore
            [];
        }
        let __VLS_59;
        /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
        GhostComboboxEmpty;
        // @ts-ignore
        const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
        // @ts-ignore
        }));
        const __VLS_61 = __VLS_60({}, ...__VLS_functionalComponentArgsRest(__VLS_60));
        var __VLS_62;
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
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
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
