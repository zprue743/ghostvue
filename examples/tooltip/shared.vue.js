import { ref } from 'vue';
import { GhostCard, GhostTooltip, GhostTooltipContent, GhostTooltipTrigger, } from '@ghostvue/themes';
const months = [
    { id: '2026-01', label: 'January', open: 6, fixed: 9 },
    { id: '2026-02', label: 'February', open: 8, fixed: 6 },
    { id: '2026-03', label: 'March', open: 4, fixed: 14 },
    { id: '2026-04', label: 'April', open: 7, fixed: 12 },
    { id: '2026-05', label: 'May', open: 3, fixed: 17 },
    { id: '2026-06', label: 'June', open: 2, fixed: 11 },
];
const tallest = Math.max(...months.map((month) => month.open + month.fixed));
const selectedId = ref('2026-06');
function findMonth(id) {
    return months.find((month) => month.id === id);
}
function toShare(count) {
    return `${String((count / tallest) * 100)}%`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selectedId, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['findings__column']} */ ;
    /** @type {__VLS_StyleScopedClasses['findings__column']} */ ;
    /** @type {__VLS_StyleScopedClasses['findings__column']} */ ;
    /** @type {__VLS_StyleScopedClasses['findings__part']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "findings" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "findings" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['findings']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "findings__title" },
        });
        /** @type {__VLS_StyleScopedClasses['findings__title']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostTooltip | typeof GhostTooltip} */
    GhostTooltip;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        delayDuration: (150),
    }));
    const __VLS_9 = __VLS_8({
        delayDuration: (150),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "findings__columns" },
        role: "group",
        'aria-label': "Month",
    });
    /** @type {__VLS_StyleScopedClasses['findings__columns']} */ ;
    const __VLS_13 = __VLS_tryAsConstant((__VLS_unwrap(months, {})));
    for (const [month] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostTooltipTrigger | typeof GhostTooltipTrigger} */
        GhostTooltipTrigger;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            ...{ 'onClick': {} }, key: (month.id), triggerValue: (month.id), 'aria-label': (`${month.label}: ${month.open + month.fixed} findings`), 'aria-pressed': (month.id === selectedId.value), ...{ class: "findings__column" },
        }));
        const __VLS_16 = __VLS_15({
            ...{ 'onClick': {} },
            key: (month.id),
            triggerValue: (month.id),
            'aria-label': (`${month.label}: ${month.open + month.fixed} findings`),
            'aria-pressed': (month.id === selectedId.value),
            ...{ class: "findings__column" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        let __VLS_19;
        const __VLS_20 = {
            /** @type {typeof __VLS_19.click} */
            onClick: (...[$event]) => {
                void $event;
                return (selectedId.value = month.id);
                // @ts-ignore
                [months, selectedId, selectedId,];
            },
        };
        void __VLS_20;
        /** @type {__VLS_StyleScopedClasses['findings__column']} */ ;
        var __VLS_17;
        var __VLS_18;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            ...{ class: "findings__part findings__part--open" },
            ...{ style: ({ blockSize: toShare(month.open) }) },
        });
        /** @type {__VLS_StyleScopedClasses['findings__part']} */ ;
        /** @type {__VLS_StyleScopedClasses['findings__part--open']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            ...{ class: "findings__part findings__part--fixed" },
            ...{ style: ({ blockSize: toShare(month.fixed) }) },
        });
        /** @type {__VLS_StyleScopedClasses['findings__part']} */ ;
        /** @type {__VLS_StyleScopedClasses['findings__part--fixed']} */ ;
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostTooltipContent | typeof GhostTooltipContent} */
    GhostTooltipContent;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        offset: (8),
    }));
    const __VLS_24 = __VLS_23({
        offset: (8),
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    {
        const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_27));
        if (findMonth(value)) {
            (findMonth(value)?.label);
            (findMonth(value)?.open);
            (findMonth(value)?.fixed);
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_28 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "findings__selected" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['findings__selected']} */ ;
        (findMonth(selectedId.value)?.label);
        // @ts-ignore
        [selectedId,];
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
