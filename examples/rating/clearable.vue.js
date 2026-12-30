import { computed, ref } from 'vue';
import { GhostRating } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'sm', disabled, readonly, } = __VLS_props;
const minimum = ref(3);
const hotels = [
    { name: 'Harbor House', stars: 5 },
    { name: 'Station Hotel', stars: 3 },
    { name: 'Pine Lodge', stars: 4 },
    { name: 'City Hostel', stars: 2 },
];
const matches = computed(() => hotels.filter((hotel) => hotel.stars >= (minimum.value ?? 0)));
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['rating-filter']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "rating-filter" },
    });
    /** @type {__VLS_StyleScopedClasses['rating-filter']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "minimum-stars",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRating} */
    GhostRating;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(minimum, {})), clearable: true, size: size, disabled: disabled, readonly: readonly, 'aria-labelledby': "minimum-stars", 'aria-describedby': "minimum-stars-hint",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(minimum, {})),
        clearable: true,
        size: size,
        disabled: disabled,
        readonly: readonly,
        'aria-labelledby': "minimum-stars",
        'aria-describedby': "minimum-stars-hint",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "minimum-stars-hint",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        'aria-label': "Hotels",
    });
    const __VLS_5 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
    for (const [hotel] of __VLS_vFor(__VLS_nonNull(__VLS_5))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (hotel.name),
        });
        (hotel.name);
        (hotel.stars);
        // @ts-ignore
        [minimum, matches,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
