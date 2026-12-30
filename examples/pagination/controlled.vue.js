import { computed, ref } from 'vue';
import { GhostCard, GhostPagination, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
const pageSizes = ['10', '25', '50'];
function isPageSize(value) {
    return pageSizes.some((size) => size === value);
}
const totalEvents = 120;
const pageSize = ref('25');
const page = ref(2);
// The parent owns both numbers: the page count follows the chosen size.
const pageCount = computed(() => Math.max(1, Math.ceil(totalEvents / Number(pageSize.value))));
const rangeLabel = computed(() => {
    const size = Number(pageSize.value);
    const start = (page.value - 1) * size + 1;
    const end = Math.min(page.value * size, totalEvents);
    return `Events ${String(start)}–${String(end)} of ${String(totalEvents)} · page ${String(page.value)} of ${String(pageCount.value)}`;
});
/*
 * Changing the page size changes pageCount. Keep the first event the user
 * was looking at on screen by moving to the page that now contains it,
 * which also keeps the page inside the new bounds.
 */
function setPageSize(next) {
    if (!isPageSize(next))
        return;
    const firstEvent = (page.value - 1) * Number(pageSize.value);
    pageSize.value = next;
    page.value = Math.floor(firstEvent / Number(next)) + 1;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(page, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", ...{ class: "audit" }, 'aria-label': "Audit log",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        ...{ class: "audit" },
        'aria-label': "Audit log",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['audit']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "audit__controls" },
    });
    /** @type {__VLS_StyleScopedClasses['audit__controls']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(pageSize, {})), 'aria-label': "Events per page",
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(pageSize, {})),
        'aria-label': "Events per page",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.'update:modelValue'} */
        'onUpdate:modelValue': (setPageSize),
    };
    void __VLS_12;
    var __VLS_9;
    var __VLS_10;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
    const __VLS_14 = __VLS_tryAsConstant((__VLS_unwrap(pageSizes, {})));
    for (const [size] of __VLS_vFor(__VLS_nonNull(__VLS_14))) {
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            key: (size), value: (size),
        }));
        const __VLS_17 = __VLS_16({
            key: (size),
            value: (size),
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        var __VLS_18;
        const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
        (size);
        // @ts-ignore
        [pageSize, pageSizes,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostPagination} */
    GhostPagination;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (page.value), pageCount: (__VLS_unwrap(pageCount, {})), size: "sm", 'aria-label': "Audit log pages",
    }));
    const __VLS_23 = __VLS_22({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (page.value),
        pageCount: (__VLS_unwrap(pageCount, {})),
        size: "sm",
        'aria-label': "Audit log pages",
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    let __VLS_26;
    const __VLS_27 = {
        /** @type {typeof __VLS_26.'update:modelValue'} */
        'onUpdate:modelValue': (...[$event]) => {
            void $event;
            return (page.value = $event);
            // @ts-ignore
            [page, page, pageCount,];
        },
    };
    void __VLS_27;
    var __VLS_24;
    var __VLS_25;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "audit__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['audit__status']} */ ;
    (__VLS_unwrap(rangeLabel, {}));
    // @ts-ignore
    [rangeLabel,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
