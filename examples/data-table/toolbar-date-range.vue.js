import { computed, ref, shallowRef, useTemplateRef } from 'vue';
import { CalendarDate, GhostButton, GhostDataTable, GhostDataTablePreset, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, GhostField, GhostFieldControl, GhostFieldLabel, defineDataTableColumns, } from '@ghostvue/themes';
// Filter values are `unknown` to the table, so the predicate checks the shape
// it was given instead of asserting it.
function isIssuedRange(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    if (!('from' in value) || !('to' in value))
        return false;
    const bound = (part) => part === null || typeof part === 'string';
    return bound(value.from) && bound(value.to);
}
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Invoice' }),
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('issued', {
        header: 'Issued',
        // Replaces the default text matcher for this column only. Both bounds are
        // inclusive, so a range that starts and ends on one day keeps that day.
        filterFn: (row, _columnId, value) => {
            if (!isIssuedRange(value))
                return true;
            return ((value.from === null || row.issued >= value.from) &&
                (value.to === null || row.issued <= value.to));
        },
    }),
    helper.accessorKey('amount', { header: 'Amount' }),
];
// The complete source rows. The table filters them locally; the app never
// slices or copies them to apply a range.
const invoices = [
    {
        id: 'INV-2058',
        customer: 'Juniper Health',
        issued: '2026-12-07',
        amount: 645.75,
    },
    {
        id: 'INV-2057',
        customer: 'Orbit Analytics',
        issued: '2026-12-01',
        amount: 4200,
    },
    {
        id: 'INV-2056',
        customer: 'Lumen Works',
        issued: '2026-11-24',
        amount: 1260,
    },
    {
        id: 'INV-2055',
        customer: 'Summit Supply',
        issued: '2026-11-20',
        amount: 2140,
    },
    {
        id: 'INV-2054',
        customer: 'Harbor & Co.',
        issued: '2026-11-14',
        amount: 980.5,
    },
    {
        id: 'INV-2053',
        customer: 'Canopy Digital',
        issued: '2026-11-14',
        amount: 1560,
    },
    {
        id: 'INV-2052',
        customer: 'Fieldwork Labs',
        issued: '2026-11-09',
        amount: 3725,
    },
    {
        id: 'INV-2051',
        customer: 'Northstar Studio',
        issued: '2026-11-03',
        amount: 2480,
    },
];
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
// Issue dates are calendar days, so format them in UTC to avoid a shift.
const issuedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
});
function formatDay(iso) {
    return issuedDate.format(new Date(iso));
}
// A fixed "today" keeps the calendar's opening month stable on server and
// client; pass the real date in an app.
const today = new CalendarDate(2026, 12, 8);
// Drafts belong to the controls. Editing them changes nothing until Apply.
const draftFrom = shallowRef(null);
const draftTo = shallowRef(null);
const columnFilters = ref([]);
const table = useTemplateRef('invoiceTable');
function isoDay(value) {
    return value instanceof CalendarDate ? value.toString() : null;
}
const draftRange = computed(() => ({
    from: isoDay(draftFrom.value),
    to: isoDay(draftTo.value),
}));
// An inverted range would silently match nothing, so Apply stays off and says why.
const rangeInverted = computed(() => {
    const { from, to } = draftRange.value;
    return from !== null && to !== null && from > to;
});
const appliedRange = computed(() => {
    const value = columnFilters.value.find((filter) => filter.id === 'issued')?.value;
    return isIssuedRange(value) ? value : undefined;
});
const appliedLabel = computed(() => {
    const range = appliedRange.value;
    if (!range)
        return 'all issue dates';
    const { from, to } = range;
    if (from !== null && to !== null) {
        return from === to
            ? `issued ${formatDay(from)}`
            : `issued ${formatDay(from)} to ${formatDay(to)}`;
    }
    if (from !== null)
        return `issued on or after ${formatDay(from)}`;
    return to === null
        ? 'all issue dates'
        : `issued on or before ${formatDay(to)}`;
});
function hasUnusableText(...pickers) {
    return pickers.some((picker) => picker.errors.length > 0);
}
function commitRange(range) {
    const { from, to } = range;
    // `undefined` removes the filter, so every original row comes back.
    // `setColumnFilter` writes `columnFilters`. It emits `stateChange` only
    // with `manualFiltering`, so this local example filters in the browser.
    table.value?.setColumnFilter('issued', from === null && to === null ? undefined : { from, to });
}
/** Committed state that Apply cannot use: rejected text or an inverted range. */
function applyBlocked(from, to) {
    return rangeInverted.value || hasUnusableText(from, to);
}
function applyRange(from, to) {
    // Leaving a field commits valid text or records an error, and Vue re-renders
    // before the click or Enter reaches Apply, so this reads the settled state.
    // Text still pending or rejected here is not what `v-model` holds.
    if (from.pending || to.pending || applyBlocked(from, to))
        return;
    commitRange(draftRange.value);
}
function clearRange(from, to) {
    // `clear()` also drops typed or rejected text. Setting the models to `null`
    // would not, because a model that is already `null` does not change.
    from.clear();
    to.clear();
    commitRange({ from: null, to: null });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(rangeInverted, {});
    __VLS_withDotValue(currency, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['issued-range__legend']} */ ;
    /** @type {__VLS_StyleScopedClasses['issued-range__error']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "invoiceTable", columnFilters: (__VLS_unwrap(columnFilters, {})), data: (__VLS_unwrap(invoices, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), size: "sm", variant: "card", 'aria-label': "Invoices by issue date",
    }));
    const __VLS_2 = __VLS_1({
        ref: "invoiceTable",
        columnFilters: (__VLS_unwrap(columnFilters, {})),
        data: (__VLS_unwrap(invoices, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        size: "sm",
        variant: "card",
        'aria-label': "Invoices by issue date",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})), layoutSlots: (['toolbarEnd', 'footer']), showGlobalFilter: (false), containHorizontal: true, scrollLabel: "Issued invoices", emptyTitle: "No invoices issued in this range", emptyHeadingLevel: (2),
    }));
    const __VLS_8 = __VLS_7({
        columns: (__VLS_unwrap(columns, {})),
        layoutSlots: (['toolbarEnd', 'footer']),
        showGlobalFilter: (false),
        containHorizontal: true,
        scrollLabel: "Issued invoices",
        emptyTitle: "No invoices issued in this range",
        emptyHeadingLevel: (2),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { toolbarEnd: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "issued-range" },
            role: "group",
            'aria-labelledby': "issued-range-legend",
        });
        /** @type {__VLS_StyleScopedClasses['issued-range']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: "issued-range-legend",
            ...{ class: "issued-range__legend" },
        });
        /** @type {__VLS_StyleScopedClasses['issued-range__legend']} */ ;
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
        GhostDatePicker;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            modelValue: (__VLS_unwrap(draftFrom, {})), today: (__VLS_unwrap(today, {})),
        }));
        const __VLS_15 = __VLS_14({
            modelValue: (__VLS_unwrap(draftFrom, {})),
            today: (__VLS_unwrap(today, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        {
            const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
            const [fromPicker] = __VLS_vSlot(__VLS_nonNull(__VLS_18));
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "issued-range__bound" },
            });
            /** @type {__VLS_StyleScopedClasses['issued-range__bound']} */ ;
            let __VLS_19;
            /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
            GhostField;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            }));
            const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
            var __VLS_22;
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            let __VLS_25;
            /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
            GhostFieldLabel;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            }));
            const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
            var __VLS_28;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
            // @ts-ignore
            [columnFilters, invoices, columns, columns, draftFrom, today,];
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
            GhostFieldControl;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            }));
            const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
            var __VLS_34;
            {
                const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
                const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_36));
                let __VLS_37;
                /** @ts-ignore @type { | typeof GhostDatePickerInput} */
                GhostDatePickerInput;
                // @ts-ignore
                const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
                    // @ts-ignore
                    ...(field),
                }));
                const __VLS_39 = __VLS_38({
                    ...(field),
                }, ...__VLS_functionalComponentArgsRest(__VLS_38));
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            let __VLS_42;
            /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
            GhostDatePickerTrigger;
            // @ts-ignore
            const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
                // @ts-ignore
                'aria-label': "Choose start date",
            }));
            const __VLS_44 = __VLS_43({
                'aria-label': "Choose start date",
            }, ...__VLS_functionalComponentArgsRest(__VLS_43));
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostDatePickerContent} */
            GhostDatePickerContent;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            }));
            const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
            let __VLS_52;
            /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
            GhostDatePicker;
            // @ts-ignore
            const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
                // @ts-ignore
                modelValue: (__VLS_unwrap(draftTo, {})), today: (__VLS_unwrap(today, {})),
            }));
            const __VLS_54 = __VLS_53({
                modelValue: (__VLS_unwrap(draftTo, {})),
                today: (__VLS_unwrap(today, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_53));
            var __VLS_55;
            {
                const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
                const [toPicker] = __VLS_vSlot(__VLS_nonNull(__VLS_57));
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "issued-range__bound" },
                });
                /** @type {__VLS_StyleScopedClasses['issued-range__bound']} */ ;
                let __VLS_58;
                /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
                GhostField;
                // @ts-ignore
                const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
                // @ts-ignore
                }));
                const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
                var __VLS_61;
                const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
                let __VLS_64;
                /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
                GhostFieldLabel;
                // @ts-ignore
                const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                // @ts-ignore
                }));
                const __VLS_66 = __VLS_65({}, ...__VLS_functionalComponentArgsRest(__VLS_65));
                var __VLS_67;
                const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
                // @ts-ignore
                [today, draftTo,];
                let __VLS_70;
                /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
                GhostFieldControl;
                // @ts-ignore
                const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
                // @ts-ignore
                }));
                const __VLS_72 = __VLS_71({}, ...__VLS_functionalComponentArgsRest(__VLS_71));
                var __VLS_73;
                {
                    const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
                    const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_75));
                    let __VLS_76;
                    /** @ts-ignore @type { | typeof GhostDatePickerInput} */
                    GhostDatePickerInput;
                    // @ts-ignore
                    const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
                        // @ts-ignore
                        ...(field),
                    }));
                    const __VLS_78 = __VLS_77({
                        ...(field),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_77));
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
                let __VLS_81;
                /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
                GhostDatePickerTrigger;
                // @ts-ignore
                const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
                    // @ts-ignore
                    'aria-label': "Choose end date",
                }));
                const __VLS_83 = __VLS_82({
                    'aria-label': "Choose end date",
                }, ...__VLS_functionalComponentArgsRest(__VLS_82));
                let __VLS_86;
                /** @ts-ignore @type { | typeof GhostDatePickerContent} */
                GhostDatePickerContent;
                // @ts-ignore
                const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
                // @ts-ignore
                }));
                const __VLS_88 = __VLS_87({}, ...__VLS_functionalComponentArgsRest(__VLS_87));
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "issued-range__actions" },
                });
                /** @type {__VLS_StyleScopedClasses['issued-range__actions']} */ ;
                let __VLS_91;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
                    // @ts-ignore
                    ...{ 'onClick': {} }, 'aria-disabled': (applyBlocked(fromPicker, toPicker) ? 'true' : undefined), 'aria-describedby': (applyBlocked(fromPicker, toPicker) ? 'issued-range-error' : undefined),
                }));
                const __VLS_93 = __VLS_92({
                    ...{ 'onClick': {} },
                    'aria-disabled': (applyBlocked(fromPicker, toPicker) ? 'true' : undefined),
                    'aria-describedby': (applyBlocked(fromPicker, toPicker)
                        ? 'issued-range-error'
                        : undefined),
                }, ...__VLS_functionalComponentArgsRest(__VLS_92));
                let __VLS_96;
                const __VLS_97 = {
                    /** @type {typeof __VLS_96.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        return (applyRange(fromPicker, toPicker));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_97;
                var __VLS_94;
                var __VLS_95;
                const { default: __VLS_98 } = __VLS_nonNull(__VLS_94.slots);
                // @ts-ignore
                [];
                let __VLS_99;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
                    // @ts-ignore
                    ...{ 'onClick': {} }, tone: "neutral", variant: "ghost",
                }));
                const __VLS_101 = __VLS_100({
                    ...{ 'onClick': {} },
                    tone: "neutral",
                    variant: "ghost",
                }, ...__VLS_functionalComponentArgsRest(__VLS_100));
                let __VLS_104;
                const __VLS_105 = {
                    /** @type {typeof __VLS_104.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        return (clearRange(fromPicker, toPicker));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_105;
                var __VLS_102;
                var __VLS_103;
                const { default: __VLS_106 } = __VLS_nonNull(__VLS_102.slots);
                // @ts-ignore
                [];
                if (hasUnusableText(fromPicker, toPicker)) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        id: "issued-range-error",
                        ...{ class: "issued-range__error" },
                    });
                    /** @type {__VLS_StyleScopedClasses['issued-range__error']} */ ;
                }
                else if (rangeInverted.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        id: "issued-range-error",
                        ...{ class: "issued-range__error" },
                    });
                    /** @type {__VLS_StyleScopedClasses['issued-range__error']} */ ;
                }
                // @ts-ignore
                [rangeInverted,];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    {
        const { issued: __VLS_107 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_107));
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
            datetime: (value),
        });
        (formatDay(value));
        // @ts-ignore
        [];
    }
    {
        const { amount: __VLS_108 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_108));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "invoice-amount" },
        });
        /** @type {__VLS_StyleScopedClasses['invoice-amount']} */ ;
        (currency.value.format(value));
        // @ts-ignore
        [currency,];
    }
    {
        const { footer: __VLS_109 } = __VLS_nonNull(__VLS_9.slots);
        const [{ rowCount }] = __VLS_vSlot(__VLS_nonNull(__VLS_109));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            role: "status",
        });
        (rowCount);
        (rowCount === 1 ? 'invoice' : 'invoices');
        (__VLS_unwrap(appliedLabel, {}));
        // @ts-ignore
        [appliedLabel,];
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
