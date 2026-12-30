import { useId } from 'vue';
import { GhostBadge, GhostCard, GhostIcon } from '@ghostvue/themes';
const titleId = useId();
const arrows = {
    up: 'M6 18 18 6M9 6h9v9',
    down: 'M6 6l12 12M9 18h9V9',
    same: 'M4 12h16',
};
const stats = [
    {
        label: 'Requests',
        value: '48.2M',
        direction: 'up',
        trend: 'Up 12% from October',
    },
    {
        label: 'Response time',
        value: '84 ms',
        direction: 'same',
        trend: 'Same as October',
    },
    {
        label: 'Error rate',
        value: '0.31%',
        direction: 'up',
        trend: 'Up 0.06 points from October',
        note: 'Above the 0.25% goal',
    },
    {
        label: 'Deploy time',
        value: '2.4 min',
        direction: 'down',
        trend: 'Down 0.3 min from October',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(arrows, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['stats__label']} */ ;
    /** @type {__VLS_StyleScopedClasses['stats__value']} */ ;
    /** @type {__VLS_StyleScopedClasses['stats__trend']} */ ;
    /** @type {__VLS_StyleScopedClasses['stats']} */ ;
    /** @type {__VLS_StyleScopedClasses['stats']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "stats-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['stats-frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (__VLS_unwrap(titleId, {})),
        ...{ class: "stats-title" },
    });
    /** @type {__VLS_StyleScopedClasses['stats-title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "stats" },
        role: "list",
        'aria-labelledby': (__VLS_unwrap(titleId, {})),
    });
    /** @type {__VLS_StyleScopedClasses['stats']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(stats, {})));
    for (const [stat] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (stat.label),
            ...{ class: "stats__item" },
        });
        /** @type {__VLS_StyleScopedClasses['stats__item']} */ ;
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
        GhostCard;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            as: "div", ...{ class: "stats__card" },
        }));
        const __VLS_3 = __VLS_2({
            as: "div",
            ...{ class: "stats__card" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        /** @type {__VLS_StyleScopedClasses['stats__card']} */ ;
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "stats__label" },
        });
        /** @type {__VLS_StyleScopedClasses['stats__label']} */ ;
        (stat.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "stats__value" },
        });
        /** @type {__VLS_StyleScopedClasses['stats__value']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
        (stat.value);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "stats__trend" },
        });
        /** @type {__VLS_StyleScopedClasses['stats__trend']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostIcon} */
        GhostIcon;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            path: (arrows.value[stat.direction]),
        }));
        const __VLS_9 = __VLS_8({
            path: (arrows.value[stat.direction]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        (stat.trend);
        if (stat.note) {
            let __VLS_12;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
                // @ts-ignore
                ...{ class: "stats__note" }, size: "sm", tone: "warning", variant: "soft",
            }));
            const __VLS_14 = __VLS_13({
                ...{ class: "stats__note" },
                size: "sm",
                tone: "warning",
                variant: "soft",
            }, ...__VLS_functionalComponentArgsRest(__VLS_13));
            /** @type {__VLS_StyleScopedClasses['stats__note']} */ ;
            var __VLS_15;
            const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
            (stat.note);
            // @ts-ignore
            [titleId, titleId, stats, arrows,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
