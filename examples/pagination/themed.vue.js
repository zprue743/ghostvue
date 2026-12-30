import { computed, ref } from 'vue';
import { GhostBadge, GhostCard, GhostPagination, GhostTable, GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'sm', disabled } = __VLS_props;
const customers = [
    'Northstar Studio',
    'Fieldwork Labs',
    'Canopy Digital',
    'Harbor & Co.',
    'Summit Supply',
    'Lumen Works',
    'Juniper Systems',
    'Meridian Design',
];
const statuses = ['paid', 'paid', 'open', 'past-due'];
// An explicit locale keeps server and client output identical.
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
/*
 * Deterministic local data: 40 invoices built from fixed lists, so every
 * page and range is the same on each render. A real app would fetch one
 * page at a time and pass the total from the response.
 */
const invoices = Array.from({ length: 40 }, (_, index) => {
    const cents = 12_000 + ((index * 7_919) % 180_000);
    return {
        id: `INV-${String(1201 + index)}`,
        customer: customers[index % customers.length] ?? 'Unknown',
        amount: currency.format(cents / 100),
        status: statuses[index % statuses.length] ?? 'paid',
    };
});
const pageSize = 5;
const pageCount = Math.ceil(invoices.length / pageSize);
const page = ref(3);
// The page index is 1-based; slice the matching window of records.
const pageStart = computed(() => (page.value - 1) * pageSize);
const visibleInvoices = computed(() => invoices.slice(pageStart.value, pageStart.value + pageSize));
const rangeLabel = computed(() => {
    const start = pageStart.value + 1;
    const end = Math.min(pageStart.value + pageSize, invoices.length);
    return `Showing ${String(start)}–${String(end)} of ${String(invoices.length)} invoices`;
});
const statusLabel = {
    paid: 'Paid',
    open: 'Open',
    'past-due': 'Past due',
};
// Badge tone is a color intent, not a status vocabulary: map it here.
const statusTone = {
    paid: 'success',
    open: 'neutral',
    'past-due': 'danger',
};
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(statusTone, {});
    __VLS_withDotValue(statusLabel, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['invoices__number']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "invoices" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "invoices" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
    GhostTable;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        containHorizontal: true, scrollLabel: "Invoices", 'aria-label': "Invoices",
    }));
    const __VLS_8 = __VLS_7({
        containHorizontal: true,
        scrollLabel: "Invoices",
        'aria-label': "Invoices",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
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
        scope: "col", ...{ class: "invoices__number" },
    }));
    const __VLS_38 = __VLS_37({
        scope: "col",
        ...{ class: "invoices__number" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    /** @type {__VLS_StyleScopedClasses['invoices__number']} */ ;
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
    const __VLS_48 = __VLS_tryAsConstant((__VLS_unwrap(visibleInvoices, {})));
    for (const [invoice] of __VLS_vFor(__VLS_nonNull(__VLS_48))) {
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
            // @ts-ignore
            key: (invoice.id),
        }));
        const __VLS_51 = __VLS_50({
            key: (invoice.id),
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "invoices__lines" },
        });
        /** @type {__VLS_StyleScopedClasses['invoices__lines']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "invoices__id" },
        });
        /** @type {__VLS_StyleScopedClasses['invoices__id']} */ ;
        (invoice.id);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "invoices__customer" },
        });
        /** @type {__VLS_StyleScopedClasses['invoices__customer']} */ ;
        (invoice.customer);
        // @ts-ignore
        [visibleInvoices,];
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
        let __VLS_67;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
            // @ts-ignore
            tone: (statusTone.value[invoice.status]),
        }));
        const __VLS_69 = __VLS_68({
            tone: (statusTone.value[invoice.status]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_68));
        var __VLS_70;
        const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
        (statusLabel.value[invoice.status]);
        // @ts-ignore
        [statusTone, statusLabel,];
        // @ts-ignore
        [];
        let __VLS_73;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
            // @ts-ignore
            ...{ class: "invoices__number" },
        }));
        const __VLS_75 = __VLS_74({
            ...{ class: "invoices__number" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_74));
        /** @type {__VLS_StyleScopedClasses['invoices__number']} */ ;
        var __VLS_76;
        const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
        (invoice.amount);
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
    {
        const { footer: __VLS_79 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "invoices__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['invoices__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "invoices__summary" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['invoices__summary']} */ ;
        (__VLS_unwrap(rangeLabel, {}));
        let __VLS_80;
        /** @ts-ignore @type { | typeof GhostPagination} */
        GhostPagination;
        // @ts-ignore
        const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
            // @ts-ignore
            modelValue: (__VLS_unwrap(page, {})), pageCount: (__VLS_unwrap(pageCount, {})), size: size, disabled: (disabled === true), 'aria-label': "Invoice pages",
        }));
        const __VLS_82 = __VLS_81({
            modelValue: (__VLS_unwrap(page, {})),
            pageCount: (__VLS_unwrap(pageCount, {})),
            size: size,
            disabled: (disabled === true),
            'aria-label': "Invoice pages",
        }, ...__VLS_functionalComponentArgsRest(__VLS_81));
        // @ts-ignore
        [rangeLabel, page, pageCount,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
