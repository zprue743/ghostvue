import { GhostBadge, GhostTable, GhostTableBody, GhostTableCaption, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/themes';
// Deterministic local data: no clock or network.
const services = [
    {
        name: 'Checkout API',
        health: 'healthy',
        uptime: '99.98%',
        note: 'No incidents in the last 30 days.',
    },
    {
        name: 'Search',
        health: 'degraded',
        uptime: '99.71%',
        note: 'Index rebuild in eu-west-1 is slowing queries until 18:00 UTC.',
    },
    {
        name: 'Webhooks',
        health: 'down',
        uptime: '98.42%',
        note: 'Deliveries are queued. Retries resume when the broker recovers.',
    },
];
const healthLabel = {
    healthy: 'Healthy',
    degraded: 'Degraded',
    down: 'Down',
};
// Badge tone is a color intent, not a status vocabulary: map it here.
const healthTone = {
    healthy: 'accent',
    degraded: 'neutral',
    down: 'danger',
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(healthTone, {});
    __VLS_withDotValue(healthLabel, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['service-health']} */ ;
    /** @type {__VLS_StyleScopedClasses['service-health']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-table-cell']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-table-header-cell']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "service-health" },
    });
    /** @type {__VLS_StyleScopedClasses['service-health']} */ ;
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
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTableCaption | typeof GhostTableCaption} */
    GhostTableCaption;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostTableHead | typeof GhostTableHead} */
    GhostTableHead;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
    GhostTableRow;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        scope: "col",
    }));
    const __VLS_26 = __VLS_25({
        scope: "col",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        scope: "col",
    }));
    const __VLS_32 = __VLS_31({
        scope: "col",
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        scope: "col", ...{ class: "service-health__number" },
    }));
    const __VLS_38 = __VLS_37({
        scope: "col",
        ...{ class: "service-health__number" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    /** @type {__VLS_StyleScopedClasses['service-health__number']} */ ;
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
    GhostTableBody;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    // @ts-ignore
    }));
    const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    const __VLS_48 = __VLS_tryAsConstant((__VLS_unwrap(services, {})));
    for (const [service] of __VLS_vFor(__VLS_nonNull(__VLS_48))) {
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
            // @ts-ignore
            key: (service.name),
        }));
        const __VLS_51 = __VLS_50({
            key: (service.name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_50));
        var __VLS_52;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
        let __VLS_55;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
            // @ts-ignore
            scope: "row",
        }));
        const __VLS_57 = __VLS_56({
            scope: "row",
        }, ...__VLS_functionalComponentArgsRest(__VLS_56));
        var __VLS_58;
        const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
        (service.name);
        // @ts-ignore
        [services,];
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
        // @ts-ignore
        }));
        const __VLS_63 = __VLS_62({}, ...__VLS_functionalComponentArgsRest(__VLS_62));
        var __VLS_64;
        const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "service-health__status" },
        });
        /** @type {__VLS_StyleScopedClasses['service-health__status']} */ ;
        let __VLS_67;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
            // @ts-ignore
            tone: (healthTone.value[service.health]),
        }));
        const __VLS_69 = __VLS_68({
            tone: (healthTone.value[service.health]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_68));
        var __VLS_70;
        const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
        (healthLabel.value[service.health]);
        // @ts-ignore
        [healthTone, healthLabel,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "service-health__note" },
        });
        /** @type {__VLS_StyleScopedClasses['service-health__note']} */ ;
        (service.note);
        // @ts-ignore
        [];
        let __VLS_73;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
            // @ts-ignore
            ...{ class: "service-health__number" },
        }));
        const __VLS_75 = __VLS_74({
            ...{ class: "service-health__number" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_74));
        /** @type {__VLS_StyleScopedClasses['service-health__number']} */ ;
        var __VLS_76;
        const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
        (service.uptime);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
