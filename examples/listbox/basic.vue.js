import { ref } from 'vue';
import { GhostListbox, GhostListboxOption } from '@ghostvue/vue';
const regions = [
    { value: 'us-east', label: 'US East' },
    { value: 'us-west', label: 'US West' },
    { value: 'eu-central', label: 'EU Central' },
    { value: 'ap-south', label: 'Asia Pacific South' },
];
const region = ref('us-east');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['listbox-basic-demo__option']} */ ;
    /** @type {__VLS_StyleScopedClasses['listbox-basic-demo__option']} */ ;
    /** @type {__VLS_StyleScopedClasses['listbox-basic-demo__option']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "listbox-basic-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['listbox-basic-demo']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostListbox | typeof GhostListbox} */
    GhostListbox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(region, {})), ...{ class: "listbox-basic-demo__list" }, 'aria-label': "Deploy region",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(region, {})),
        ...{ class: "listbox-basic-demo__list" },
        'aria-label': "Deploy region",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['listbox-basic-demo__list']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(regions, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostListboxOption | typeof GhostListboxOption} */
        GhostListboxOption;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (item.value), value: (item.value), ...{ class: "listbox-basic-demo__option" },
        }));
        const __VLS_9 = __VLS_8({
            key: (item.value),
            value: (item.value),
            ...{ class: "listbox-basic-demo__option" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        /** @type {__VLS_StyleScopedClasses['listbox-basic-demo__option']} */ ;
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (item.label);
        // @ts-ignore
        [region, regions,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "listbox-basic-demo__summary" },
    });
    /** @type {__VLS_StyleScopedClasses['listbox-basic-demo__summary']} */ ;
    (__VLS_unwrap(region, {}));
    // @ts-ignore
    [region,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
