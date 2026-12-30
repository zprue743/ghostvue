import { GhostCarousel, GhostLink } from '@ghostvue/themes';
const quotes = [
    {
        value: 'studio',
        label: 'Northwind Studio',
        text: 'We moved the whole team over in an afternoon and have not looked back.',
    },
    {
        value: 'bakery',
        label: 'Corner Bakery',
        text: 'Orders that used to live on paper now reach the kitchen by themselves.',
    },
    {
        value: 'clinic',
        label: 'Lakeside Clinic',
        text: 'Our patients get their reminders on time, and we get fewer empty slots.',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['quotes']} */ ;
    /** @type {__VLS_StyleScopedClasses['quotes']} */ ;
    /** @type {__VLS_StyleScopedClasses['quotes']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCarousel | typeof GhostCarousel} */
    GhostCarousel;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "quotes" }, 'aria-label': "What customers say", loop: true, autoplay: (7000), slides: (__VLS_unwrap(quotes, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "quotes" },
        'aria-label': "What customers say",
        loop: true,
        autoplay: (7000),
        slides: (__VLS_unwrap(quotes, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['quotes']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { slide: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ slide }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.blockquote, __VLS_intrinsics.blockquote)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (slide.text);
        __VLS_asFunctionalElement1(__VLS_intrinsics.footer, __VLS_intrinsics.footer)({});
        (slide.label);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
        GhostLink;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            href: (`#${slide.value}`),
        }));
        const __VLS_9 = __VLS_8({
            href: (`#${slide.value}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [quotes,];
        // @ts-ignore
        [];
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
