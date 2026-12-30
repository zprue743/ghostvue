import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostProgress } from '@ghostvue/themes';
const BATCH_SIZE = 240;
// `null` until the server reports how many rows the export holds.
const totalRows = ref(null);
const exportedRows = ref(0);
const rows = new Intl.NumberFormat('en-US');
const isDone = computed(() => totalRows.value !== null && exportedRows.value >= totalRows.value);
// While the total is unknown, pass `value: null` and nothing else. Once it is
// known, `max` is the row total and `valueText` says what the number counts.
const progress = computed(() => totalRows.value === null
    ? { value: null }
    : {
        value: exportedRows.value,
        max: totalRows.value,
        valueText: `${rows.format(exportedRows.value)} of ${rows.format(totalRows.value)} rows`,
    });
const statusText = computed(() => {
    if (progress.value.valueText === undefined)
        return 'Counting rows…';
    if (isDone.value)
        return `Export ready: ${progress.value.valueText}`;
    return progress.value.valueText;
});
// Stand-ins for server progress events, so each step can be inspected.
function receiveUpdate() {
    if (totalRows.value === null) {
        totalRows.value = 960;
        return;
    }
    exportedRows.value = Math.min(totalRows.value, exportedRows.value + BATCH_SIZE);
}
function restart() {
    totalRows.value = null;
    exportedRows.value = 0;
}
const actionLabel = computed(() => {
    if (totalRows.value === null)
        return 'Finish counting';
    return isDone.value ? 'Start new export' : 'Export next batch';
});
function nextStep() {
    if (isDone.value)
        restart();
    else
        receiveUpdate();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "report-export" },
        'aria-labelledby': "report-export-title",
    });
    /** @type {__VLS_StyleScopedClasses['report-export']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "report-export__header" },
        });
        /** @type {__VLS_StyleScopedClasses['report-export__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "report-export-title",
            ...{ class: "report-export__title" },
        });
        /** @type {__VLS_StyleScopedClasses['report-export__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "report-export__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['report-export__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "report-export__item" },
    });
    /** @type {__VLS_StyleScopedClasses['report-export__item']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "report-export__row" },
    });
    /** @type {__VLS_StyleScopedClasses['report-export__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "report-export__file" },
    });
    /** @type {__VLS_StyleScopedClasses['report-export__file']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "report-export__value" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['report-export__value']} */ ;
    (__VLS_unwrap(statusText, {}));
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostProgress} */
    GhostProgress;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        label: "Exporting billing-2026-11.csv", ...(__VLS_unwrap(progress, {})),
    }));
    const __VLS_9 = __VLS_8({
        label: "Exporting billing-2026-11.csv",
        ...(__VLS_unwrap(progress, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    {
        const { footer: __VLS_12 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
        }));
        const __VLS_15 = __VLS_14({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        let __VLS_18;
        const __VLS_19 = {
            /** @type {typeof __VLS_18.click} */
            onClick: (nextStep),
        };
        void __VLS_19;
        var __VLS_16;
        var __VLS_17;
        const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
        (__VLS_unwrap(actionLabel, {}));
        // @ts-ignore
        [statusText, progress, actionLabel,];
        // @ts-ignore
        [];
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
