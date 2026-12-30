import { GhostCarousel } from '@ghostvue/vue';
const steps = [
    { value: 'plant', label: 'Plant', text: 'One seed per pot, a thumb deep.' },
    { value: 'water', label: 'Water', text: 'A little every second morning.' },
    { value: 'wait', label: 'Wait', text: 'The first leaves take two weeks.' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['tips']} */ ;
    /** @type {__VLS_StyleScopedClasses['tips']} */ ;
    /** @type {__VLS_StyleScopedClasses['tips']} */ ;
    /** @type {__VLS_StyleScopedClasses['tips__slide']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCarousel | typeof GhostCarousel} */
    GhostCarousel;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "tips" }, 'aria-label': "Growing basil", slides: (__VLS_unwrap(steps, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "tips" },
        'aria-label': "Growing basil",
        slides: (__VLS_unwrap(steps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['tips']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { slide: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ slide }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "tips__slide" },
        });
        /** @type {__VLS_StyleScopedClasses['tips__slide']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        (slide.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (slide.text);
        // @ts-ignore
        [steps,];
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
