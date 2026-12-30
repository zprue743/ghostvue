import { GhostStepper } from '@ghostvue/themes';
const steps = [
    { value: 'cart', label: 'Cart', completed: true },
    { value: 'shipping', label: 'Shipping', completed: true },
    { value: 'payment', label: 'Payment' },
    { value: 'confirm', label: 'Confirm' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "checkout" },
    });
    /** @type {__VLS_StyleScopedClasses['checkout']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "checkout__title" },
    });
    /** @type {__VLS_StyleScopedClasses['checkout__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostStepper} */
    GhostStepper;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        steps: (__VLS_unwrap(steps, {})), modelValue: "payment", navigation: "none", size: "sm", 'aria-label': "Checkout progress",
    }));
    const __VLS_2 = __VLS_1({
        steps: (__VLS_unwrap(steps, {})),
        modelValue: "payment",
        navigation: "none",
        size: "sm",
        'aria-label': "Checkout progress",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [steps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
