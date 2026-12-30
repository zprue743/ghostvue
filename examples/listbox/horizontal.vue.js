import { ref } from 'vue';
import { GhostListbox, GhostListboxOption, GhostSwitch } from '@ghostvue/themes';
const sizes = ['XS', 'S', 'M', 'L', 'XL'];
const size = ref('M');
const rtl = ref(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(rtl, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "listbox-horizontal-example" },
    });
    /** @type {__VLS_StyleScopedClasses['listbox-horizontal-example']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSwitch | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (rtl.value),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (rtl.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [rtl,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        dir: (rtl.value ? 'rtl' : 'ltr'),
    });
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostListbox | typeof GhostListbox} */
    GhostListbox;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        modelValue: (__VLS_unwrap(size, {})), orientation: "horizontal", 'aria-label': "Shirt size",
    }));
    const __VLS_8 = __VLS_7({
        modelValue: (__VLS_unwrap(size, {})),
        orientation: "horizontal",
        'aria-label': "Shirt size",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    const __VLS_12 = __VLS_tryAsConstant((__VLS_unwrap(sizes, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostListboxOption | typeof GhostListboxOption} */
        GhostListboxOption;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            key: (item), value: (item),
        }));
        const __VLS_15 = __VLS_14({
            key: (item),
            value: (item),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (item);
        // @ts-ignore
        [rtl, size, sizes,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "listbox-horizontal-example__summary" },
    });
    /** @type {__VLS_StyleScopedClasses['listbox-horizontal-example__summary']} */ ;
    (__VLS_unwrap(size, {}));
    // @ts-ignore
    [size,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
