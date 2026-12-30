import { ref } from 'vue';
import { GhostBarChart, } from '@ghostvue/vue';
/*
 * One dataset in three layouts: side by side to compare the channels, stacked to
 * compare the months, and as shares of each month. There are no Phone numbers
 * for March, and nobody used the chat in April.
 */
const months = ['January', 'February', 'March', 'April'].map((label) => ({ key: label.toLowerCase(), label }));
function channel(key, label, requests) {
    return {
        key,
        label,
        values: months.flatMap((month, i) => {
            const value = requests[i];
            return value === undefined ? [] : [{ pointKey: month.key, value }];
        }),
    };
}
const channels = [
    channel('email', 'Email', [42, 38, 45, 51]),
    channel('chat', 'Chat', [18, 30, 24, 0]),
    channel('phone', 'Phone', [12, 9, undefined, 16]),
];
const layout = ref('grouped');
const orientation = ref('vertical');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo']} */ ;
    /** @type {__VLS_StyleScopedClasses['layouts-choice']} */ ;
    /** @type {__VLS_StyleScopedClasses['layouts-choice']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "bar-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "bar-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "layouts-choice" },
    });
    /** @type {__VLS_StyleScopedClasses['layouts-choice']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
        value: (__VLS_unwrap(layout, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "grouped",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "stacked",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "percent",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "layouts-choice" },
    });
    /** @type {__VLS_StyleScopedClasses['layouts-choice']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
        value: (__VLS_unwrap(orientation, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "vertical",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "horizontal",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Support requests by channel", points: (__VLS_unwrap(months, {})), series: (__VLS_unwrap(channels, {})), layout: (__VLS_unwrap(layout, {})), orientation: (__VLS_unwrap(orientation, {})),
    }));
    const __VLS_2 = __VLS_1({
        label: "Support requests by channel",
        points: (__VLS_unwrap(months, {})),
        series: (__VLS_unwrap(channels, {})),
        layout: (__VLS_unwrap(layout, {})),
        orientation: (__VLS_unwrap(orientation, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [layout, layout, orientation, orientation, months, channels,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
