import { GhostCombobox, GhostComboboxContent, GhostComboboxInput, GhostComboboxOption, } from '@ghostvue/vue';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        'data-testid': "combobox-form",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
    GhostCombobox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        name: "cadence", defaultValue: "weekly",
    }));
    const __VLS_2 = __VLS_1({
        name: "cadence",
        defaultValue: "weekly",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostComboboxInput} */
    GhostComboboxInput;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-label': "Email cadence", placeholder: "How often",
    }));
    const __VLS_8 = __VLS_7({
        'aria-label': "Email cadence",
        placeholder: "How often",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
    GhostComboboxContent;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        ...{ class: "cadence-combobox__list" }, portal: (false), placement: "bottom-start", offset: (6),
    }));
    const __VLS_13 = __VLS_12({
        ...{ class: "cadence-combobox__list" },
        portal: (false),
        placement: "bottom-start",
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    /** @type {__VLS_StyleScopedClasses['cadence-combobox__list']} */ ;
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
    GhostComboboxOption;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        value: "daily", textValue: "Daily",
    }));
    const __VLS_19 = __VLS_18({
        value: "daily",
        textValue: "Daily",
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
    GhostComboboxOption;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        value: "weekly", textValue: "Weekly",
    }));
    const __VLS_25 = __VLS_24({
        value: "weekly",
        textValue: "Weekly",
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
    GhostComboboxOption;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        value: "monthly", textValue: "Monthly",
    }));
    const __VLS_31 = __VLS_30({
        value: "monthly",
        textValue: "Monthly",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "reset",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "submit",
    });
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
