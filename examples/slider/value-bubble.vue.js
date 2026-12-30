import { ref } from 'vue';
import { GhostSlider } from '@ghostvue/themes';
const MIN = 6;
const MAX = 22;
const hours = ref([9, 17]);
function clock(hour) {
    return `${String(hour % 12 || 12)} ${hour < 12 ? 'AM' : 'PM'}`;
}
function position(hour) {
    return `${String(((hour - MIN) / (MAX - MIN)) * 100)}%`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(hours, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['hours']} */ ;
    /** @type {__VLS_StyleScopedClasses['hours__slider']} */ ;
    /** @type {__VLS_StyleScopedClasses['hours__bubble']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "hours" },
    });
    /** @type {__VLS_StyleScopedClasses['hours']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "hours-label",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSlider | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (hours.value), ...{ class: "hours__slider" }, range: true, 'aria-labelledby': "hours-label", min: (__VLS_unwrap(MIN, {})), max: (__VLS_unwrap(MAX, {})), formatValue: (clock),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (hours.value),
        ...{ class: "hours__slider" },
        range: true,
        'aria-labelledby': "hours-label",
        min: (__VLS_unwrap(MIN, {})),
        max: (__VLS_unwrap(MAX, {})),
        formatValue: (clock),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['hours__slider']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((hours.value));
    for (const [hour, thumb] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (thumb),
            ...{ class: "hours__bubble" },
            'aria-hidden': "true",
            ...{ style: ({ insetInlineStart: position(hour) }) },
        });
        /** @type {__VLS_StyleScopedClasses['hours__bubble']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "hours__text" },
        });
        /** @type {__VLS_StyleScopedClasses['hours__text']} */ ;
        (clock(hour));
        // @ts-ignore
        [hours, hours, MIN, MAX,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    (clock(hours.value[0]));
    (clock(hours.value[1]));
    // @ts-ignore
    [hours, hours,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
