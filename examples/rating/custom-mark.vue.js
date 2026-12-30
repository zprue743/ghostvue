import { ref } from 'vue';
import { GhostRating } from '@ghostvue/themes';
const heat = ref(2);
const labels = ['Mild', 'Medium', 'Hot', 'Very hot'];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(labels, {});
    __VLS_withDotValue(heat, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['rating-heat']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "rating-heat" },
    });
    /** @type {__VLS_StyleScopedClasses['rating-heat']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "heat-level",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRating | typeof GhostRating} */
    GhostRating;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (heat.value), max: (4), size: "lg", 'aria-labelledby': "heat-level", messages: ({ valueLabel: (value, max) => `${labels.value[value - 1]}, ${value} out of ${max}`, }),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (heat.value),
        max: (4),
        size: "lg",
        'aria-labelledby': "heat-level",
        messages: ({
            valueLabel: (value, max) => `${labels.value[value - 1]}, ${value} out of ${max}`,
        }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { item: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ fill }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            viewBox: "0 0 16 16",
            width: "1em",
            height: "1em",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M8 1c1 3 4 4.500 4 8.500a4 4 0 0 1-8 0C4 7.500 5 6.500 5.500 5c1 .5 1.500 1.500 1.500 2C8 5.500 8.500 3.500 8 1z",
            fill: (fill > 0 ? 'currentColor' : 'none'),
            stroke: "currentColor",
        });
        // @ts-ignore
        [heat, labels,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (heat.value === null ? 'Not chosen' : labels.value[heat.value - 1]);
    // @ts-ignore
    [heat, heat, labels,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
