import '@ghostvue/themes/recipes/sparkline.css';
import { GhostSparkline } from '@ghostvue/vue';
/*
 * Every row uses the same scale, so the lines can be compared: Support really
 * closes more than Design. Without `valueDomain` each line fills its own box.
 */
const teams = [
    { name: 'Support', values: [38, 41, 36, 44, 47, 43, 49, 52] },
    { name: 'Platform', values: [22, 25, 19, null, 24, 28, 27, 31] },
    { name: 'Design', values: [6, 8, null, 7, null, 6, 8, null] },
];
const highest = Math.max(...teams.flatMap((team) => team.values.map((value) => value ?? 0)));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['trend-table']} */ ;
    /** @type {__VLS_StyleScopedClasses['trend-table']} */ ;
    /** @type {__VLS_StyleScopedClasses['trend-table']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
        ...{ class: "trend-table" },
    });
    /** @type {__VLS_StyleScopedClasses['trend-table']} */ ;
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
        ...{ class: "trend-table__number" },
    });
    /** @type {__VLS_StyleScopedClasses['trend-table__number']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(teams, {})));
    for (const [team] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
            key: (team.name),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "row",
        });
        (team.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostSparkline} */
        GhostSparkline;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            label: (`${team.name}, tickets closed`), values: (team.values), valueDomain: ([0, __VLS_unwrap(highest, {})]),
        }));
        const __VLS_3 = __VLS_2({
            label: (`${team.name}, tickets closed`),
            values: (team.values),
            valueDomain: ([0, __VLS_unwrap(highest, {})]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
            ...{ class: "trend-table__number" },
        });
        /** @type {__VLS_StyleScopedClasses['trend-table__number']} */ ;
        (team.values.at(-1) ?? 'No data');
        // @ts-ignore
        [teams, highest,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
