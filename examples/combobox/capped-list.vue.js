import { computed, ref } from 'vue';
import { GhostCombobox, GhostComboboxContent, GhostComboboxEmpty, GhostComboboxGroup, GhostComboboxInput, GhostComboboxLabel, GhostComboboxOption, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, } from '@ghostvue/themes';
const customers = [
    'Northstar Studio',
    'Fieldwork Labs',
    'Canopy Digital',
    'Harbor & Co.',
];
// 2,000 generated invoices stand in for a long history.
const invoices = Array.from({ length: 2000 }, (_, index) => {
    const id = `INV-${String(1001 + index)}`;
    return { id, label: `${id}, ${customers[index % customers.length] ?? ''}` };
});
/*
 * Only the first matches are rendered. Every option in the list can then be
 * reached with the arrow keys, and typing is how people get to the rest.
 */
const LIMIT = 50;
const invoiceId = ref();
const text = ref('');
const query = computed(() => {
    const chosen = invoices.find(({ id }) => id === invoiceId.value);
    return text.value === chosen?.label ? '' : text.value.trim().toLowerCase();
});
const matches = computed(() => invoices.filter(({ label }) => label.toLowerCase().includes(query.value)));
const shown = computed(() => matches.value.slice(0, LIMIT));
const count = (value) => value.toLocaleString('en-US');
const groupLabel = computed(() => matches.value.length > LIMIT
    ? `Invoices, ${count(LIMIT)} of ${count(matches.value.length)}`
    : 'Invoices');
// Announced instead of the default text, which would only count what is shown.
const messages = {
    results: (rendered) => matches.value.length > rendered
        ? `${count(matches.value.length)} results, showing ${count(rendered)}`
        : `${count(rendered)} ${rendered === 1 ? 'result' : 'results'}`,
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(shown, {});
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
            ...(field), placeholder: "INV-1001", spellcheck: "false",
        }));
        const __VLS_32 = __VLS_31({
            ...(field),
            placeholder: "INV-1001",
            spellcheck: "false",
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
        GhostComboboxContent;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_37 = __VLS_36({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        var __VLS_38;
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        if (shown.value.length > 0) {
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
            (__VLS_unwrap(groupLabel, {}));
            // @ts-ignore
            [invoiceId, text, messages, shown, groupLabel,];
            const __VLS_53 = __VLS_tryAsConstant((shown.value));
            for (const [invoice] of __VLS_vFor(__VLS_nonNull(__VLS_53))) {
                let __VLS_54;
                /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
                GhostComboboxOption;
                // @ts-ignore
                const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
                    // @ts-ignore
                    key: (invoice.id), value: (invoice.id), textValue: (invoice.label),
                }));
                const __VLS_56 = __VLS_55({
                    key: (invoice.id),
                    value: (invoice.id),
                    textValue: (invoice.label),
                }, ...__VLS_functionalComponentArgsRest(__VLS_55));
                var __VLS_57;
                const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
                (invoice.label);
                // @ts-ignore
                [shown,];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
        GhostComboboxEmpty;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
        // @ts-ignore
        }));
        const __VLS_62 = __VLS_61({}, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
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
