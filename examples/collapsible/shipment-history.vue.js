import { ref } from 'vue';
import { GhostCollapsible, GhostCollapsibleContent, GhostCollapsibleTrigger, } from '@ghostvue/themes';
const open = ref(false);
const scans = [
    { time: 'Nov 26, 08:12', location: 'Reno, NV', event: 'Picked up' },
    {
        time: 'Nov 26, 21:40',
        location: 'Salt Lake City, UT',
        event: 'In transit',
    },
    { time: 'Nov 27, 06:05', location: 'Denver, CO', event: 'At sort facility' },
    { time: 'Nov 27, 14:30', location: 'Denver, CO', event: 'Out for delivery' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['shipment-history__scroll']} */ ;
    /** @type {__VLS_StyleScopedClasses['shipment-history__table']} */ ;
    /** @type {__VLS_StyleScopedClasses['shipment-history__table']} */ ;
    /** @type {__VLS_StyleScopedClasses['shipment-history__table']} */ ;
    /** @type {__VLS_StyleScopedClasses['shipment-history__table']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "shipment-history" },
    });
    /** @type {__VLS_StyleScopedClasses['shipment-history']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "shipment-history__summary" },
    });
    /** @type {__VLS_StyleScopedClasses['shipment-history__summary']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "shipment-history__title" },
    });
    /** @type {__VLS_StyleScopedClasses['shipment-history__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "shipment-history__meta" },
    });
    /** @type {__VLS_StyleScopedClasses['shipment-history__meta']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCollapsible | typeof GhostCollapsible} */
    GhostCollapsible;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        open: (__VLS_unwrap(open, {})),
    }));
    const __VLS_2 = __VLS_1({
        open: (__VLS_unwrap(open, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ open: isOpen }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostCollapsibleTrigger | typeof GhostCollapsibleTrigger} */
        GhostCollapsibleTrigger;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            dataThemed: true,
        }));
        const __VLS_8 = __VLS_7({
            dataThemed: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        (isOpen ? 'Hide scan history' : 'Show scan history');
        // @ts-ignore
        [open,];
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostCollapsibleContent | typeof GhostCollapsibleContent} */
        GhostCollapsibleContent;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            dataThemed: true,
        }));
        const __VLS_14 = __VLS_13({
            dataThemed: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "shipment-history__scroll" },
            role: "region",
            'aria-label': "Carrier scans",
            tabindex: "0",
        });
        /** @type {__VLS_StyleScopedClasses['shipment-history__scroll']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
            ...{ class: "shipment-history__table" },
        });
        /** @type {__VLS_StyleScopedClasses['shipment-history__table']} */ ;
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
        const __VLS_18 = __VLS_tryAsConstant((__VLS_unwrap(scans, {})));
        for (const [scan] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                key: (scan.time),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (scan.time);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (scan.location);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (scan.event);
            // @ts-ignore
            [scans,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "shipment-history__meta" },
    });
    /** @type {__VLS_StyleScopedClasses['shipment-history__meta']} */ ;
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
