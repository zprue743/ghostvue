import { ref } from 'vue';
import { GhostCombobox, GhostComboboxContent, GhostComboboxInput, GhostComboboxOption, } from '@ghostvue/vue';
const tags = ref(['vue']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
    GhostCombobox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(tags, {})), multiple: true,
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(tags, {})),
        multiple: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostComboboxInput} */
    GhostComboboxInput;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-label': "Pick frameworks", placeholder: "Add frameworks",
    }));
    const __VLS_8 = __VLS_7({
        'aria-label': "Pick frameworks",
        placeholder: "Add frameworks",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
    GhostComboboxContent;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        ...{ class: "framework-combobox__list" }, portal: (false), placement: "bottom-start", offset: (6),
    }));
    const __VLS_13 = __VLS_12({
        ...{ class: "framework-combobox__list" },
        portal: (false),
        placement: "bottom-start",
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    /** @type {__VLS_StyleScopedClasses['framework-combobox__list']} */ ;
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
    GhostComboboxOption;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        value: "vue", textValue: "Vue",
    }));
    const __VLS_19 = __VLS_18({
        value: "vue",
        textValue: "Vue",
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    // @ts-ignore
    [tags,];
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
    GhostComboboxOption;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        value: "react", textValue: "React",
    }));
    const __VLS_25 = __VLS_24({
        value: "react",
        textValue: "React",
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
    GhostComboboxOption;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        value: "svelte", textValue: "Svelte",
    }));
    const __VLS_31 = __VLS_30({
        value: "svelte",
        textValue: "Svelte",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [];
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
