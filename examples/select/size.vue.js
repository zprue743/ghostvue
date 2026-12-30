import { ref } from 'vue';
import { GhostButton, GhostInput, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
const statuses = [
    { value: 'any', label: 'Any status' },
    { value: 'open', label: 'Open' },
    { value: 'paid', label: 'Paid' },
    { value: 'past-due', label: 'Past due' },
];
const status = ref('any');
const search = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "filter-bar" },
    });
    /** @type {__VLS_StyleScopedClasses['filter-bar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(search, {})), size: "sm", type: "search", 'aria-label': "Search customers", placeholder: "Search customers",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(search, {})),
        size: "sm",
        type: "search",
        'aria-label': "Search customers",
        placeholder: "Search customers",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        modelValue: (__VLS_unwrap(status, {})),
    }));
    const __VLS_7 = __VLS_6({
        modelValue: (__VLS_unwrap(status, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        size: "sm", 'aria-label': "Status",
    }));
    const __VLS_13 = __VLS_12({
        size: "sm",
        'aria-label': "Status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    // @ts-ignore
    [search, status,];
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
    // @ts-ignore
    }));
    const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    const __VLS_28 = __VLS_tryAsConstant((__VLS_unwrap(statuses, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_28))) {
        let __VLS_29;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
            // @ts-ignore
            key: (option.value), value: (option.value),
        }));
        const __VLS_31 = __VLS_30({
            key: (option.value),
            value: (option.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_30));
        var __VLS_32;
        const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
        (option.label);
        // @ts-ignore
        [statuses,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        size: "sm", variant: "ghost", tone: "neutral",
    }));
    const __VLS_37 = __VLS_36({
        size: "sm",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
