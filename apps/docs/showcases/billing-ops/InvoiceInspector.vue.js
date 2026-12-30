import { computed, nextTick, ref, useId } from 'vue';
import { GhostAvatar, GhostBadge, GhostButton, GhostDialog, GhostDialogTrigger, GhostDrawerClose, GhostDrawerContent, GhostDrawerDescription, GhostDrawerOverlay, GhostDrawerTitle, GhostTable, } from '@ghostvue/themes';
import { GhostTableBody, GhostTableCell, GhostTableFoot, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/vue';
import { formatAmount, formatIssued, formatLineQuantity, formatTaxRate, invoiceActivity, invoiceStatusTones, paymentMethodLabel, paymentMethodNote, } from './invoices';
import InvoiceRefundDialogContent from './InvoiceRefundDialogContent.vue';
const { defineProps, defineEmits, } = {};
const props = defineProps();
const emit = defineEmits();
const refundOpen = ref(false);
const reason = ref('');
const ids = {
    close: useId(),
    customer: useId(),
    lines: useId(),
    payment: useId(),
    activity: useId(),
};
const activity = computed(() => invoiceActivity(props.invoice));
/** The dates that matter for the current status, beside the issue date. */
const summary = computed(() => {
    const { invoice } = props;
    const issued = formatIssued(invoice.issued);
    if (invoice.refund)
        return `Issued ${issued} · Refunded ${formatIssued(invoice.refund.on)}`;
    if (invoice.paidOn)
        return invoice.sentOn
            ? `Issued ${issued} · Paid ${formatIssued(invoice.paidOn)}`
            : `Dated ${issued} · Paid ${formatIssued(invoice.paidOn)}`;
    if (!invoice.sentOn)
        return `Draft dated ${issued} · Not sent yet`;
    return `Issued ${issued} · Due ${formatIssued(invoice.due)}`;
});
function closeButton() {
    return document.getElementById(ids.close);
}
/**
 * The footer's primary action belongs to the status, so an action that
 * changes the status removes the button that has focus. Close is the one
 * control every status keeps, so focus moves there.
 */
async function focusCloseAfterStatusChange() {
    await nextTick();
    // A refused action leaves the status, and so the focused button, in place.
    if (document.activeElement === document.body)
        closeButton()?.focus();
}
function markPaid() {
    if (props.invoice.status !== 'Draft')
        return;
    emit('markPaid', props.invoice.id);
    void focusCloseAfterStatusChange();
}
function remind() {
    if (props.invoice.status !== 'Past due')
        return;
    emit('remind', props.invoice.id);
}
function setRefundOpen(open) {
    if (open && (props.invoice.status !== 'Paid' || props.viewOnly))
        return;
    if (open)
        reason.value = '';
    refundOpen.value = open;
}
/**
 * The refund dialog normally returns focus to Issue refund. A confirmed
 * refund removes that button, so focus goes to Close instead.
 */
function refundReturnFocus() {
    return props.invoice.status === 'Paid' ? null : closeButton();
}
function refund() {
    const text = reason.value.trim();
    if (props.invoice.status !== 'Paid' || !text)
        return;
    emit('refund', props.invoice.id, text);
    refundOpen.value = false;
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(invoiceStatusTones, {});
    __VLS_withDotValue(ids, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDrawerOverlay} */
    GhostDrawerOverlay;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostDrawerContent | typeof GhostDrawerContent} */
    GhostDrawerContent;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ class: "billing-inspector" }, initialFocus: (closeButton),
    }));
    const __VLS_7 = __VLS_6({
        ...{ class: "billing-inspector" },
        initialFocus: (closeButton),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    /** @type {__VLS_StyleScopedClasses['billing-inspector']} */ ;
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "billing-inspector__header" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-inspector__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__heading']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostDrawerTitle | typeof GhostDrawerTitle} */
    GhostDrawerTitle;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        ...{ class: "billing-inspector__title" },
    }));
    const __VLS_13 = __VLS_12({
        ...{ class: "billing-inspector__title" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    /** @type {__VLS_StyleScopedClasses['billing-inspector__title']} */ ;
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    (__VLS_ctx.invoice.id);
    // @ts-ignore
    [invoice,];
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
    GhostBadge;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        tone: (invoiceStatusTones.value[__VLS_ctx.invoice.status]), variant: "soft",
    }));
    const __VLS_19 = __VLS_18({
        tone: (invoiceStatusTones.value[__VLS_ctx.invoice.status]),
        variant: "soft",
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    (__VLS_ctx.invoice.status);
    // @ts-ignore
    [invoice, invoice, invoiceStatusTones,];
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostDrawerDescription | typeof GhostDrawerDescription} */
    GhostDrawerDescription;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    (__VLS_unwrap(summary, {}));
    // @ts-ignore
    [summary,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "billing-inspector__total billing-amount" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__total']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-amount']} */ ;
    (__VLS_unwrap(formatAmount, {})(__VLS_ctx.invoice.amountCents));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-inspector__body" },
        'data-part': "body",
        role: "region",
        'aria-label': "Invoice details",
        tabindex: "0",
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__body']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "billing-inspector__section" },
        'aria-labelledby': (ids.value.customer),
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__section']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: (ids.value.customer),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-inspector__customer" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__customer']} */ ;
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostAvatar} */
    GhostAvatar;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        name: (__VLS_ctx.invoice.customer), 'aria-hidden': "true",
    }));
    const __VLS_31 = __VLS_30({
        name: (__VLS_ctx.invoice.customer),
        'aria-hidden': "true",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-inspector__customer-text" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__customer-text']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "billing-inspector__customer-name" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__customer-name']} */ ;
    (__VLS_ctx.invoice.customer);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_ctx.invoice.contact);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_ctx.invoice.email);
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "billing-inspector__section" },
        'aria-labelledby': (ids.value.lines),
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__section']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: (ids.value.lines),
    });
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
    GhostTable;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        // @ts-ignore
        ...{ class: "billing-inspector__lines" }, 'aria-label': "Invoice line items",
    }));
    const __VLS_36 = __VLS_35({
        ...{ class: "billing-inspector__lines" },
        'aria-label': "Invoice line items",
    }, ...__VLS_functionalComponentArgsRest(__VLS_35));
    /** @type {__VLS_StyleScopedClasses['billing-inspector__lines']} */ ;
    var __VLS_37;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostTableHead | typeof GhostTableHead} */
    GhostTableHead;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
    // @ts-ignore
    }));
    const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
    var __VLS_43;
    const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
    let __VLS_46;
    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
    GhostTableRow;
    // @ts-ignore
    const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
    // @ts-ignore
    }));
    const __VLS_48 = __VLS_47({}, ...__VLS_functionalComponentArgsRest(__VLS_47));
    var __VLS_49;
    const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        scope: "col",
    }));
    const __VLS_54 = __VLS_53({
        scope: "col",
    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
    var __VLS_55;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
    // @ts-ignore
    [invoice, invoice, invoice, invoice, invoice, formatAmount, ids, ids, ids, ids,];
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        scope: "col", ...{ class: "billing-amount" },
    }));
    const __VLS_60 = __VLS_59({
        scope: "col",
        ...{ class: "billing-amount" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_59));
    /** @type {__VLS_StyleScopedClasses['billing-amount']} */ ;
    var __VLS_61;
    const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
    GhostTableBody;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
    // @ts-ignore
    }));
    const __VLS_66 = __VLS_65({}, ...__VLS_functionalComponentArgsRest(__VLS_65));
    var __VLS_67;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
    const __VLS_70 = __VLS_tryAsConstant((__VLS_ctx.invoice.lines));
    for (const [line] of __VLS_vFor(__VLS_nonNull(__VLS_70))) {
        let __VLS_71;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
            // @ts-ignore
            key: (line.description),
        }));
        const __VLS_73 = __VLS_72({
            key: (line.description),
        }, ...__VLS_functionalComponentArgsRest(__VLS_72));
        var __VLS_74;
        const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
        let __VLS_77;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
        // @ts-ignore
        }));
        const __VLS_79 = __VLS_78({}, ...__VLS_functionalComponentArgsRest(__VLS_78));
        var __VLS_80;
        const { default: __VLS_82 } = __VLS_nonNull(__VLS_80.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "billing-line__description" },
        });
        /** @type {__VLS_StyleScopedClasses['billing-line__description']} */ ;
        (line.description);
        if (__VLS_unwrap(formatLineQuantity, {})(line)) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "billing-line__quantity" },
            });
            /** @type {__VLS_StyleScopedClasses['billing-line__quantity']} */ ;
            (__VLS_unwrap(formatLineQuantity, {})(line));
        }
        // @ts-ignore
        [invoice, formatLineQuantity, formatLineQuantity,];
        let __VLS_83;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
            // @ts-ignore
            ...{ class: "billing-amount" },
        }));
        const __VLS_85 = __VLS_84({
            ...{ class: "billing-amount" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_84));
        /** @type {__VLS_StyleScopedClasses['billing-amount']} */ ;
        var __VLS_86;
        const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
        (__VLS_unwrap(formatAmount, {})(line.amountCents));
        // @ts-ignore
        [formatAmount,];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_89;
    /** @ts-ignore @type { | typeof GhostTableFoot | typeof GhostTableFoot} */
    GhostTableFoot;
    // @ts-ignore
    const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
    // @ts-ignore
    }));
    const __VLS_91 = __VLS_90({}, ...__VLS_functionalComponentArgsRest(__VLS_90));
    var __VLS_92;
    const { default: __VLS_94 } = __VLS_nonNull(__VLS_92.slots);
    let __VLS_95;
    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
    GhostTableRow;
    // @ts-ignore
    const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
    // @ts-ignore
    }));
    const __VLS_97 = __VLS_96({}, ...__VLS_functionalComponentArgsRest(__VLS_96));
    var __VLS_98;
    const { default: __VLS_100 } = __VLS_nonNull(__VLS_98.slots);
    let __VLS_101;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
        // @ts-ignore
        scope: "row",
    }));
    const __VLS_103 = __VLS_102({
        scope: "row",
    }, ...__VLS_functionalComponentArgsRest(__VLS_102));
    var __VLS_104;
    const { default: __VLS_106 } = __VLS_nonNull(__VLS_104.slots);
    // @ts-ignore
    [];
    let __VLS_107;
    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
    GhostTableCell;
    // @ts-ignore
    const __VLS_108 = __VLS_asFunctionalComponent1(__VLS_107, new __VLS_107({
        // @ts-ignore
        ...{ class: "billing-amount" },
    }));
    const __VLS_109 = __VLS_108({
        ...{ class: "billing-amount" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_108));
    /** @type {__VLS_StyleScopedClasses['billing-amount']} */ ;
    var __VLS_110;
    const { default: __VLS_112 } = __VLS_nonNull(__VLS_110.slots);
    (__VLS_unwrap(formatAmount, {})(__VLS_ctx.invoice.subtotalCents));
    // @ts-ignore
    [invoice, formatAmount,];
    // @ts-ignore
    [];
    let __VLS_113;
    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
    GhostTableRow;
    // @ts-ignore
    const __VLS_114 = __VLS_asFunctionalComponent1(__VLS_113, new __VLS_113({
    // @ts-ignore
    }));
    const __VLS_115 = __VLS_114({}, ...__VLS_functionalComponentArgsRest(__VLS_114));
    var __VLS_116;
    const { default: __VLS_118 } = __VLS_nonNull(__VLS_116.slots);
    let __VLS_119;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_120 = __VLS_asFunctionalComponent1(__VLS_119, new __VLS_119({
        // @ts-ignore
        scope: "row",
    }));
    const __VLS_121 = __VLS_120({
        scope: "row",
    }, ...__VLS_functionalComponentArgsRest(__VLS_120));
    var __VLS_122;
    const { default: __VLS_124 } = __VLS_nonNull(__VLS_122.slots);
    (__VLS_unwrap(formatTaxRate, {})(__VLS_ctx.invoice.taxBasisPoints));
    // @ts-ignore
    [invoice, formatTaxRate,];
    let __VLS_125;
    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
    GhostTableCell;
    // @ts-ignore
    const __VLS_126 = __VLS_asFunctionalComponent1(__VLS_125, new __VLS_125({
        // @ts-ignore
        ...{ class: "billing-amount" },
    }));
    const __VLS_127 = __VLS_126({
        ...{ class: "billing-amount" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_126));
    /** @type {__VLS_StyleScopedClasses['billing-amount']} */ ;
    var __VLS_128;
    const { default: __VLS_130 } = __VLS_nonNull(__VLS_128.slots);
    (__VLS_unwrap(formatAmount, {})(__VLS_ctx.invoice.taxCents));
    // @ts-ignore
    [invoice, formatAmount,];
    // @ts-ignore
    [];
    let __VLS_131;
    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
    GhostTableRow;
    // @ts-ignore
    const __VLS_132 = __VLS_asFunctionalComponent1(__VLS_131, new __VLS_131({
        // @ts-ignore
        ...{ class: "billing-line__total" },
    }));
    const __VLS_133 = __VLS_132({
        ...{ class: "billing-line__total" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_132));
    /** @type {__VLS_StyleScopedClasses['billing-line__total']} */ ;
    var __VLS_134;
    const { default: __VLS_136 } = __VLS_nonNull(__VLS_134.slots);
    let __VLS_137;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_138 = __VLS_asFunctionalComponent1(__VLS_137, new __VLS_137({
        // @ts-ignore
        scope: "row",
    }));
    const __VLS_139 = __VLS_138({
        scope: "row",
    }, ...__VLS_functionalComponentArgsRest(__VLS_138));
    var __VLS_140;
    const { default: __VLS_142 } = __VLS_nonNull(__VLS_140.slots);
    // @ts-ignore
    [];
    let __VLS_143;
    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
    GhostTableCell;
    // @ts-ignore
    const __VLS_144 = __VLS_asFunctionalComponent1(__VLS_143, new __VLS_143({
        // @ts-ignore
        ...{ class: "billing-amount" },
    }));
    const __VLS_145 = __VLS_144({
        ...{ class: "billing-amount" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_144));
    /** @type {__VLS_StyleScopedClasses['billing-amount']} */ ;
    var __VLS_146;
    const { default: __VLS_148 } = __VLS_nonNull(__VLS_146.slots);
    (__VLS_unwrap(formatAmount, {})(__VLS_ctx.invoice.amountCents));
    // @ts-ignore
    [invoice, formatAmount,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "billing-inspector__section" },
        'aria-labelledby': (ids.value.payment),
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__section']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: (ids.value.payment),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_unwrap(paymentMethodLabel, {})(__VLS_ctx.invoice.payment));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "billing-inspector__note" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__note']} */ ;
    (__VLS_unwrap(paymentMethodNote, {})(__VLS_ctx.invoice.payment));
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "billing-inspector__section" },
        'aria-labelledby': (ids.value.activity),
    });
    /** @type {__VLS_StyleScopedClasses['billing-inspector__section']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: (ids.value.activity),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "billing-activity" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-activity']} */ ;
    const __VLS_149 = __VLS_tryAsConstant((__VLS_unwrap(activity, {})));
    for (const [event, index] of __VLS_vFor(__VLS_nonNull(__VLS_149))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (`${event.on}-${String(index)}`),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (event.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
            datetime: (event.on),
        });
        (__VLS_unwrap(formatIssued, {})(event.on));
        // @ts-ignore
        [invoice, invoice, ids, ids, ids, ids, paymentMethodLabel, paymentMethodNote, activity, formatIssued,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.footer, __VLS_intrinsics.footer)({
        'data-part': "footer",
    });
    let __VLS_150;
    /** @ts-ignore @type { | typeof GhostDrawerClose | typeof GhostDrawerClose} */
    GhostDrawerClose;
    // @ts-ignore
    const __VLS_151 = __VLS_asFunctionalComponent1(__VLS_150, new __VLS_150({
        // @ts-ignore
        id: (ids.value.close), as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral",
    }));
    const __VLS_152 = __VLS_151({
        id: (ids.value.close),
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_151));
    var __VLS_153;
    const { default: __VLS_155 } = __VLS_nonNull(__VLS_153.slots);
    // @ts-ignore
    [ids, GhostButton,];
    if (__VLS_ctx.invoice.status === 'Past due') {
        let __VLS_156;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_157 = __VLS_asFunctionalComponent1(__VLS_156, new __VLS_156({
            // @ts-ignore
            ...{ 'onClick': {} }, 'aria-disabled': (__VLS_ctx.viewOnly),
        }));
        const __VLS_158 = __VLS_157({
            ...{ 'onClick': {} },
            'aria-disabled': (__VLS_ctx.viewOnly),
        }, ...__VLS_functionalComponentArgsRest(__VLS_157));
        let __VLS_161;
        const __VLS_162 = {
            /** @type {typeof __VLS_161.click} */
            onClick: (remind),
        };
        void __VLS_162;
        var __VLS_159;
        var __VLS_160;
        const { default: __VLS_163 } = __VLS_nonNull(__VLS_159.slots);
        // @ts-ignore
        [invoice, viewOnly,];
    }
    else if (__VLS_ctx.invoice.status === 'Draft') {
        let __VLS_164;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_165 = __VLS_asFunctionalComponent1(__VLS_164, new __VLS_164({
            // @ts-ignore
            ...{ 'onClick': {} }, 'aria-disabled': (__VLS_ctx.viewOnly),
        }));
        const __VLS_166 = __VLS_165({
            ...{ 'onClick': {} },
            'aria-disabled': (__VLS_ctx.viewOnly),
        }, ...__VLS_functionalComponentArgsRest(__VLS_165));
        let __VLS_169;
        const __VLS_170 = {
            /** @type {typeof __VLS_169.click} */
            onClick: (markPaid),
        };
        void __VLS_170;
        var __VLS_167;
        var __VLS_168;
        const { default: __VLS_171 } = __VLS_nonNull(__VLS_167.slots);
        // @ts-ignore
        [invoice, viewOnly,];
    }
    let __VLS_172;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_173 = __VLS_asFunctionalComponent1(__VLS_172, new __VLS_172({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(refundOpen, {})),
    }));
    const __VLS_174 = __VLS_173({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(refundOpen, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_173));
    let __VLS_177;
    const __VLS_178 = {
        /** @type {typeof __VLS_177.'update:open'} */
        'onUpdate:open': (setRefundOpen),
    };
    void __VLS_178;
    var __VLS_175;
    var __VLS_176;
    const { default: __VLS_179 } = __VLS_nonNull(__VLS_175.slots);
    if (__VLS_ctx.invoice.status === 'Paid') {
        let __VLS_180;
        /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
        GhostDialogTrigger;
        // @ts-ignore
        const __VLS_181 = __VLS_asFunctionalComponent1(__VLS_180, new __VLS_180({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), tone: "danger", 'aria-disabled': (__VLS_ctx.viewOnly),
        }));
        const __VLS_182 = __VLS_181({
            as: (__VLS_unwrap(GhostButton, {})),
            tone: "danger",
            'aria-disabled': (__VLS_ctx.viewOnly),
        }, ...__VLS_functionalComponentArgsRest(__VLS_181));
        var __VLS_183;
        const { default: __VLS_185 } = __VLS_nonNull(__VLS_183.slots);
        // @ts-ignore
        [invoice, GhostButton, viewOnly, refundOpen,];
    }
    const __VLS_186 = InvoiceRefundDialogContent;
    // @ts-ignore
    const __VLS_187 = __VLS_asFunctionalComponent1(__VLS_186, new __VLS_186({
        // @ts-ignore
        ...{ 'onConfirm': {} }, reason: (__VLS_unwrap(reason, {})), invoice: (__VLS_ctx.invoice), returnFocus: (refundReturnFocus),
    }));
    const __VLS_188 = __VLS_187({
        ...{ 'onConfirm': {} },
        reason: (__VLS_unwrap(reason, {})),
        invoice: (__VLS_ctx.invoice),
        returnFocus: (refundReturnFocus),
    }, ...__VLS_functionalComponentArgsRest(__VLS_187));
    let __VLS_191;
    const __VLS_192 = {
        /** @type {typeof __VLS_191.confirm} */
        onConfirm: (refund),
    };
    void __VLS_192;
    var __VLS_189;
    var __VLS_190;
    // @ts-ignore
    [invoice, reason,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
