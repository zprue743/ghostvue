import { GhostIcon, GhostTable, GhostTableBody, GhostTableCaption, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/themes';
const passed = 'M5 12.5 10 17.5 19 7';
const failed = 'M6 6l12 12M18 6 6 18';
const regions = ['us-east', 'eu-west'];
const projects = [
    { name: 'checkout-api', checks: { 'us-east': true, 'eu-west': true } },
    { name: 'edge-gateway', checks: { 'us-east': true, 'eu-west': false } },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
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
    const __VLS_30 = __VLS_tryAsConstant((__VLS_unwrap(regions, {})));
    for (const [region] of __VLS_vFor(__VLS_nonNull(__VLS_30))) {
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            key: (region), scope: "col",
        }));
        const __VLS_33 = __VLS_32({
            key: (region),
            scope: "col",
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        (region);
        // @ts-ignore
        [regions,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
    GhostTableBody;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
    // @ts-ignore
    }));
    const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    const __VLS_43 = __VLS_tryAsConstant((__VLS_unwrap(projects, {})));
    for (const [project] of __VLS_vFor(__VLS_nonNull(__VLS_43))) {
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
            // @ts-ignore
            key: (project.name),
        }));
        const __VLS_46 = __VLS_45({
            key: (project.name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_45));
        var __VLS_47;
        const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
            // @ts-ignore
            scope: "row",
        }));
        const __VLS_52 = __VLS_51({
            scope: "row",
        }, ...__VLS_functionalComponentArgsRest(__VLS_51));
        var __VLS_53;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
        (project.name);
        // @ts-ignore
        [projects,];
        const __VLS_56 = __VLS_tryAsConstant((__VLS_unwrap(regions, {})));
        for (const [region] of __VLS_vFor(__VLS_nonNull(__VLS_56))) {
            let __VLS_57;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                // @ts-ignore
                key: (region),
            }));
            const __VLS_59 = __VLS_58({
                key: (region),
            }, ...__VLS_functionalComponentArgsRest(__VLS_58));
            var __VLS_60;
            const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
            if (project.checks[region]) {
                let __VLS_63;
                /** @ts-ignore @type { | typeof GhostIcon} */
                GhostIcon;
                // @ts-ignore
                const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
                    // @ts-ignore
                    ...{ class: "passed" }, path: (__VLS_unwrap(passed, {})), 'aria-label': "Passed",
                }));
                const __VLS_65 = __VLS_64({
                    ...{ class: "passed" },
                    path: (__VLS_unwrap(passed, {})),
                    'aria-label': "Passed",
                }, ...__VLS_functionalComponentArgsRest(__VLS_64));
                /** @type {__VLS_StyleScopedClasses['passed']} */ ;
            }
            else {
                let __VLS_68;
                /** @ts-ignore @type { | typeof GhostIcon} */
                GhostIcon;
                // @ts-ignore
                const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
                    // @ts-ignore
                    ...{ class: "failed" }, path: (__VLS_unwrap(failed, {})), 'aria-label': "Failed",
                }));
                const __VLS_70 = __VLS_69({
                    ...{ class: "failed" },
                    path: (__VLS_unwrap(failed, {})),
                    'aria-label': "Failed",
                }, ...__VLS_functionalComponentArgsRest(__VLS_69));
                /** @type {__VLS_StyleScopedClasses['failed']} */ ;
            }
            // @ts-ignore
            [regions, passed, failed,];
            // @ts-ignore
            [];
        }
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
