import '@ghostvue/themes/recipes/sparkline.css';
import { GhostSparkline } from '@ghostvue/vue';
/*
 * The tile states the current value and what the trend covers. The sparkline
 * adds the way it has been heading, and its summary for a screen reader.
 */
const tiles = [
    {
        label: 'Open tickets',
        now: '18',
        values: [42, 40, 41, 36, 33, 35, 30, 28, 24, 25, 21, 18],
    },
    {
        label: 'New tickets',
        now: '7',
        values: [6, 4, 7, 3, 2, 5, 1, 2, 0, 3, 5, 7],
    },
    {
        label: 'Hours to first reply',
        now: '3.5',
        // The desk was closed for two weeks: a gap, not a zero.
        values: [6, 5.5, 5, 5.5, null, null, 4.5, 4, 4.5, 4, 3, 3.5],
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "trend-tiles ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['trend-tiles']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(tiles, {})));
    for (const [tile] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (tile.label),
            ...{ class: "trend-tile" },
        });
        /** @type {__VLS_StyleScopedClasses['trend-tile']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "trend-tile__label" },
        });
        /** @type {__VLS_StyleScopedClasses['trend-tile__label']} */ ;
        (tile.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "trend-tile__value" },
        });
        /** @type {__VLS_StyleScopedClasses['trend-tile__value']} */ ;
        (tile.now);
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostSparkline} */
        GhostSparkline;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            ...{ class: "trend-tile__trend" }, label: (`${tile.label}, last 12 weeks`), values: (tile.values),
        }));
        const __VLS_3 = __VLS_2({
            ...{ class: "trend-tile__trend" },
            label: (`${tile.label}, last 12 weeks`),
            values: (tile.values),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        /** @type {__VLS_StyleScopedClasses['trend-tile__trend']} */ ;
        // @ts-ignore
        [tiles,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
