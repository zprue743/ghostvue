import { ref } from 'vue';
import { GhostCombobox, GhostComboboxContent, GhostComboboxEmpty, GhostComboboxInput, GhostComboboxOption, useGhostComboboxAsyncSearch, } from '@ghostvue/vue';
const loading = ref(false);
const options = ref([
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'orange', label: 'Orange' },
]);
const { begin, isLatest } = useGhostComboboxAsyncSearch();
const source = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'orange', label: 'Orange' },
    { value: 'grape', label: 'Grape' },
];
async function onSearch(payload) {
    const { query, requestId } = payload;
    begin(requestId);
    loading.value = true;
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (!isLatest(requestId)) {
        return;
    }
    const lowered = query.toLowerCase();
    options.value = source.filter((entry) => entry.label.toLowerCase().includes(lowered));
    loading.value = false;
}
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
        ...{ 'onSearch': {} }, loading: (__VLS_unwrap(loading, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSearch': {} },
        loading: (__VLS_unwrap(loading, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.search} */
        onSearch: (onSearch),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostComboboxInput} */
    GhostComboboxInput;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        'aria-label': "Search fruits", placeholder: "Search async list",
    }));
    const __VLS_10 = __VLS_9({
        'aria-label': "Search fruits",
        placeholder: "Search async list",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
    GhostComboboxContent;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ class: "async-fruit-combobox__list" }, portal: (false), placement: "bottom-start", offset: (6),
    }));
    const __VLS_15 = __VLS_14({
        ...{ class: "async-fruit-combobox__list" },
        portal: (false),
        placement: "bottom-start",
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    /** @type {__VLS_StyleScopedClasses['async-fruit-combobox__list']} */ ;
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    const __VLS_19 = __VLS_tryAsConstant((__VLS_unwrap(options, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
        GhostComboboxOption;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            key: (option.value), value: (option.value), textValue: (option.label),
        }));
        const __VLS_22 = __VLS_21({
            key: (option.value),
            value: (option.value),
            textValue: (option.label),
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        (option.label);
        // @ts-ignore
        [loading, options,];
        // @ts-ignore
        [];
    }
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
    GhostComboboxEmpty;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
    // @ts-ignore
    }));
    const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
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
