import { computed, reactive } from 'vue';
import { GhostCheckbox } from '@ghostvue/vue';
const items = reactive([
    { id: 'product', label: 'Product updates', selected: true },
    { id: 'digest', label: 'Weekly digest', selected: false },
]);
const allSelected = computed(() => items.every((item) => item.selected));
const someSelected = computed(() => items.some((item) => item.selected) && !allSelected.value);
function toggleAll(checked) {
    for (const item of items) {
        item.selected = checked;
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "stack" },
    });
    /** @type {__VLS_StyleScopedClasses['stack']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(allSelected, {})), indeterminate: (__VLS_unwrap(someSelected, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(allSelected, {})),
        indeterminate: (__VLS_unwrap(someSelected, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (toggleAll),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const __VLS_7 = __VLS_tryAsConstant((__VLS_unwrap(items, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            key: (item.id),
        });
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            modelValue: (item.selected),
        }));
        const __VLS_10 = __VLS_9({
            modelValue: (item.selected),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        (item.label);
        // @ts-ignore
        [allSelected, someSelected, items,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
