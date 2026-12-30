import { GhostMeter } from '@ghostvue/themes';
const sensors = [
    { id: 'hall', name: 'Hallway sensor', battery: 86 },
    { id: 'attic', name: 'Attic sensor', battery: 34 },
    { id: 'garage', name: 'Garage sensor', battery: 9 },
    { id: 'cellar', name: 'Cellar sensor', battery: null },
];
function describe(battery) {
    if (battery < 20)
        return `${String(battery)}%, replace now`;
    if (battery < 50)
        return `${String(battery)}%, getting low`;
    return `${String(battery)}%, good`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "sensors" },
    });
    /** @type {__VLS_StyleScopedClasses['sensors']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(sensors, {})));
    for (const [sensor] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (sensor.id),
            ...{ class: "sensors__item" },
        });
        /** @type {__VLS_StyleScopedClasses['sensors__item']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (`meter-battery-${sensor.id}`),
            ...{ class: "sensors__name" },
        });
        /** @type {__VLS_StyleScopedClasses['sensors__name']} */ ;
        (sensor.name);
        if (sensor.battery !== null) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "sensors__text" },
            });
            /** @type {__VLS_StyleScopedClasses['sensors__text']} */ ;
            (describe(sensor.battery));
            let __VLS_1;
            /** @ts-ignore @type { | typeof GhostMeter} */
            GhostMeter;
            // @ts-ignore
            const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
                // @ts-ignore
                ...{ class: "sensors__meter" }, value: (sensor.battery), low: (20), high: (50), optimum: (100), valueText: (describe(sensor.battery)), 'aria-labelledby': (`meter-battery-${sensor.id}`), size: "sm",
            }));
            const __VLS_3 = __VLS_2({
                ...{ class: "sensors__meter" },
                value: (sensor.battery),
                low: (20),
                high: (50),
                optimum: (100),
                valueText: (describe(sensor.battery)),
                'aria-labelledby': (`meter-battery-${sensor.id}`),
                size: "sm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_2));
            /** @type {__VLS_StyleScopedClasses['sensors__meter']} */ ;
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "sensors__text" },
            });
            /** @type {__VLS_StyleScopedClasses['sensors__text']} */ ;
        }
        // @ts-ignore
        [sensors,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
