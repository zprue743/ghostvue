import { ref } from 'vue';
import { GhostListbox, GhostListboxOption } from '@ghostvue/themes';
const toppings = [
    { value: 'basil', label: 'Basil' },
    { value: 'mozzarella', label: 'Mozzarella' },
    { value: 'mushroom', label: 'Mushroom' },
    { value: 'olive', label: 'Olive' },
    { value: 'pepper', label: 'Roasted pepper' },
];
const selected = ref(['basil']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selected, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "listbox-multiple-example" },
    });
    /** @type {__VLS_StyleScopedClasses['listbox-multiple-example']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "toppings-label",
        ...{ class: "listbox-multiple-example__label" },
    });
    /** @type {__VLS_StyleScopedClasses['listbox-multiple-example__label']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostListbox | typeof GhostListbox} */
    GhostListbox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (selected.value), multiple: true, 'aria-labelledby': "toppings-label",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (selected.value),
        multiple: true,
        'aria-labelledby': "toppings-label",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(toppings, {})));
    for (const [topping] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostListboxOption | typeof GhostListboxOption} */
        GhostListboxOption;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (topping.value), value: (topping.value),
        }));
        const __VLS_9 = __VLS_8({
            key: (topping.value),
            value: (topping.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (topping.label);
        // @ts-ignore
        [selected, toppings,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "listbox-multiple-example__summary" },
    });
    /** @type {__VLS_StyleScopedClasses['listbox-multiple-example__summary']} */ ;
    (selected.value.join(', ') || 'none');
    // @ts-ignore
    [selected,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
