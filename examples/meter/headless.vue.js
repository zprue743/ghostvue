import { GhostMeter } from '@ghostvue/vue';
const seats = 47;
function seatText({ value, max, level }) {
    const text = `${String(value)} of ${String(max)} seats taken`;
    return level === 'critical' ? `${text}, almost full` : text;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['seats__label']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-meter']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-meter']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "seats" },
    });
    /** @type {__VLS_StyleScopedClasses['seats']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "meter-headless-seats",
        ...{ class: "seats__label" },
    });
    /** @type {__VLS_StyleScopedClasses['seats__label']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostMeter} */
    GhostMeter;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        value: (__VLS_unwrap(seats, {})), max: (50), low: (35), high: (45), optimum: (0), valueText: (seatText), 'aria-labelledby': "meter-headless-seats",
    }));
    const __VLS_2 = __VLS_1({
        value: (__VLS_unwrap(seats, {})),
        max: (50),
        low: (35),
        high: (45),
        optimum: (0),
        valueText: (seatText),
        'aria-labelledby': "meter-headless-seats",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "seats__text" },
    });
    /** @type {__VLS_StyleScopedClasses['seats__text']} */ ;
    // @ts-ignore
    [seats,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
