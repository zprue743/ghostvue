import { ref } from 'vue';
import { GhostCheckbox, GhostCheckboxGroup } from '@ghostvue/themes';
const options = [
    { value: 'open', label: 'Open' },
    { value: 'review', label: 'In review' },
    { value: 'blocked', label: 'Blocked' },
    { value: 'merged', label: 'Merged' },
    { value: 'closed', label: 'Closed' },
];
const shown = ref(['open', 'review']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "filter" },
    });
    /** @type {__VLS_StyleScopedClasses['filter']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(shown, {})), ...{ class: "filter__row" },
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(shown, {})),
        ...{ class: "filter__row" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['filter__row']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(options, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            key: (option.value),
            ...{ class: "filter__option" },
        });
        /** @type {__VLS_StyleScopedClasses['filter__option']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            value: (option.value),
        }));
        const __VLS_9 = __VLS_8({
            value: (option.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        (option.label);
        // @ts-ignore
        [shown, options,];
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
