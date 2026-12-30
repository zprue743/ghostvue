import { GhostTable, GhostTableBody, GhostTableCaption, GhostTableCell, GhostTableFoot, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/themes';
// Deterministic local data; totals are derived so the footer always agrees.
const seats = [
    { team: 'Design', used: 8, total: 10 },
    { team: 'Engineering', used: 24, total: 30 },
    { team: 'Support', used: 6, total: 6 },
];
const usedTotal = seats.reduce((sum, row) => sum + row.used, 0);
const seatTotal = seats.reduce((sum, row) => sum + row.total, 0);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "seats" },
    });
    /** @type {__VLS_StyleScopedClasses['seats']} */ ;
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
        scope: "col", ...{ class: "seats__number" },
    }));
    const __VLS_32 = __VLS_31({
        scope: "col",
        ...{ class: "seats__number" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    /** @type {__VLS_StyleScopedClasses['seats__number']} */ ;
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        scope: "col", ...{ class: "seats__number" },
    }));
    const __VLS_38 = __VLS_37({
        scope: "col",
        ...{ class: "seats__number" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    /** @type {__VLS_StyleScopedClasses['seats__number']} */ ;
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
    const __VLS_48 = __VLS_tryAsConstant((__VLS_unwrap(seats, {})));
    for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_48))) {
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
            // @ts-ignore
            key: (row.team),
        }));
        const __VLS_51 = __VLS_50({
            key: (row.team),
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
        (row.team);
        // @ts-ignore
        [seats,];
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
            // @ts-ignore
            ...{ class: "seats__number" },
        }));
        const __VLS_63 = __VLS_62({
            ...{ class: "seats__number" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_62));
        /** @type {__VLS_StyleScopedClasses['seats__number']} */ ;
        var __VLS_64;
        const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
        (row.used);
        // @ts-ignore
        [];
        let __VLS_67;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
            // @ts-ignore
            ...{ class: "seats__number" },
        }));
        const __VLS_69 = __VLS_68({
            ...{ class: "seats__number" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_68));
        /** @type {__VLS_StyleScopedClasses['seats__number']} */ ;
        var __VLS_70;
        const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
        (row.total);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_73;
    /** @ts-ignore @type { | typeof GhostTableFoot | typeof GhostTableFoot} */
    GhostTableFoot;
    // @ts-ignore
    const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
    // @ts-ignore
    }));
    const __VLS_75 = __VLS_74({}, ...__VLS_functionalComponentArgsRest(__VLS_74));
    var __VLS_76;
    const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
    let __VLS_79;
    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
    GhostTableRow;
    // @ts-ignore
    const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
    // @ts-ignore
    }));
    const __VLS_81 = __VLS_80({}, ...__VLS_functionalComponentArgsRest(__VLS_80));
    var __VLS_82;
    const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
    let __VLS_85;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
        // @ts-ignore
        scope: "row",
    }));
    const __VLS_87 = __VLS_86({
        scope: "row",
    }, ...__VLS_functionalComponentArgsRest(__VLS_86));
    var __VLS_88;
    const { default: __VLS_90 } = __VLS_nonNull(__VLS_88.slots);
    // @ts-ignore
    [];
    let __VLS_91;
    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
    GhostTableCell;
    // @ts-ignore
    const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
        // @ts-ignore
        ...{ class: "seats__number" },
    }));
    const __VLS_93 = __VLS_92({
        ...{ class: "seats__number" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_92));
    /** @type {__VLS_StyleScopedClasses['seats__number']} */ ;
    var __VLS_94;
    const { default: __VLS_96 } = __VLS_nonNull(__VLS_94.slots);
    (__VLS_unwrap(usedTotal, {}));
    // @ts-ignore
    [usedTotal,];
    let __VLS_97;
    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
    GhostTableCell;
    // @ts-ignore
    const __VLS_98 = __VLS_asFunctionalComponent1(__VLS_97, new __VLS_97({
        // @ts-ignore
        ...{ class: "seats__number" },
    }));
    const __VLS_99 = __VLS_98({
        ...{ class: "seats__number" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_98));
    /** @type {__VLS_StyleScopedClasses['seats__number']} */ ;
    var __VLS_100;
    const { default: __VLS_102 } = __VLS_nonNull(__VLS_100.slots);
    (__VLS_unwrap(seatTotal, {}));
    // @ts-ignore
    [seatTotal,];
    // @ts-ignore
    [];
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
