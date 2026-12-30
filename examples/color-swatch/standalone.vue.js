import { GhostColorSwatch, GhostTable } from '@ghostvue/themes';
const calendars = [
    { name: 'Product launches', owner: 'Ana Silva', color: '#1d4ed8' },
    { name: 'Customer visits', owner: 'Marcus Lee', color: '#b45309' },
    { name: 'Office closed', owner: 'Priya Nair', color: '#15803d' },
];
const colorNames = {
    '#1d4ed8': 'Blue',
    '#b45309': 'Amber',
    '#15803d': 'Green',
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(colorNames, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
    GhostTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.caption, __VLS_intrinsics.caption)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(calendars, {})));
    for (const [calendar] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
            key: (calendar.name),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "row",
        });
        (calendar.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
        (calendar.owner);
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostColorSwatch} */
        GhostColorSwatch;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            color: (calendar.color), 'aria-label': (`${colorNames.value[calendar.color]}, ${calendar.color}`),
        }));
        const __VLS_9 = __VLS_8({
            color: (calendar.color),
            'aria-label': (`${colorNames.value[calendar.color]}, ${calendar.color}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        // @ts-ignore
        [calendars, colorNames,];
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
