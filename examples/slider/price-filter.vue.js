import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostSlider } from '@ghostvue/themes';
const MIN_PRICE = 40;
const MAX_PRICE = 400;
const stays = [
    { name: 'Harbor loft', price: 65 },
    { name: 'Garden studio', price: 90 },
    { name: 'Old town flat', price: 120 },
    { name: 'Canal house', price: 155 },
    { name: 'Hillside cabin', price: 180 },
    { name: 'Rooftop suite', price: 240 },
    { name: 'Lakeside villa', price: 320 },
    { name: 'Vineyard estate', price: 395 },
];
const price = ref([80, 240]);
const usd = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
});
const priceLabel = computed(() => `${usd.format(price.value[0])} – ${usd.format(price.value[1])} per night`);
const matches = computed(() => stays.filter((stay) => stay.price >= price.value[0] && stay.price <= price.value[1]));
const isFullRange = computed(() => price.value[0] === MIN_PRICE && price.value[1] === MAX_PRICE);
function showAnyPrice() {
    price.value = [MIN_PRICE, MAX_PRICE];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(usd, {});
    __VLS_withDotValue(matches, {});
    __VLS_withDotValue(stays, {});
    __VLS_withDotValue(isFullRange, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "price-filter" },
        'aria-labelledby': "price-filter-title",
    });
    /** @type {__VLS_StyleScopedClasses['price-filter']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "price-filter-title",
            ...{ class: "price-filter__title" },
        });
        /** @type {__VLS_StyleScopedClasses['price-filter__title']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "price-filter__row" },
    });
    /** @type {__VLS_StyleScopedClasses['price-filter__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "price-filter__row-head" },
    });
    /** @type {__VLS_StyleScopedClasses['price-filter__row-head']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "price-filter-label",
        ...{ class: "price-filter__label" },
    });
    /** @type {__VLS_StyleScopedClasses['price-filter__label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "price-filter__value" },
    });
    /** @type {__VLS_StyleScopedClasses['price-filter__value']} */ ;
    (__VLS_unwrap(priceLabel, {}));
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        modelValue: (__VLS_unwrap(price, {})), range: true, min: (__VLS_unwrap(MIN_PRICE, {})), max: (__VLS_unwrap(MAX_PRICE, {})), step: (10), formatValue: ((value) => usd.value.format(value)), name: "price-min", nameMax: "price-max", 'aria-labelledby': "price-filter-label", ...{ style: ({ inlineSize: '100%' }) },
    }));
    const __VLS_9 = __VLS_8({
        modelValue: (__VLS_unwrap(price, {})),
        range: true,
        min: (__VLS_unwrap(MIN_PRICE, {})),
        max: (__VLS_unwrap(MAX_PRICE, {})),
        step: (10),
        formatValue: ((value) => usd.value.format(value)),
        name: "price-min",
        nameMax: "price-max",
        'aria-labelledby': "price-filter-label",
        ...{ style: ({ inlineSize: '100%' }) },
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "price-filter__scale" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['price-filter__scale']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    (usd.value.format(__VLS_unwrap(MIN_PRICE, {})));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    (usd.value.format(__VLS_unwrap(MAX_PRICE, {})));
    {
        const { footer: __VLS_12 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "price-filter__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['price-filter__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "price-filter__count" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['price-filter__count']} */ ;
        (matches.value.length);
        (stays.value.length);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral", size: "sm", 'aria-disabled': (isFullRange.value ? 'true' : undefined),
        }));
        const __VLS_15 = __VLS_14({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            tone: "neutral",
            size: "sm",
            'aria-disabled': (isFullRange.value ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        let __VLS_18;
        const __VLS_19 = {
            /** @type {typeof __VLS_18.click} */
            onClick: (showAnyPrice),
        };
        void __VLS_19;
        var __VLS_16;
        var __VLS_17;
        const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
        // @ts-ignore
        [priceLabel, price, MIN_PRICE, MIN_PRICE, MAX_PRICE, MAX_PRICE, usd, usd, usd, matches, stays, isFullRange,];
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
